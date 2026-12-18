"""Separate, encrypted ID and photograph evidence. No external image uploads."""
from datetime import datetime,timezone,timedelta
from urllib.parse import urlsplit
import hashlib
import io
from PIL import Image

from .. import resolution
from ..security import crypto
from ..storage.db import now, analyst
from ..services import Invalid
from .document_read import analyse, FIELDS


def _link(url):
    try:
        u=urlsplit(str(url or '').strip())
        if u.scheme!='https' or not u.hostname or u.username or len(url)>1500:
            raise ValueError()
        return u.geturl()
    except ValueError:
        raise Invalid('Cite the original HTTPS source of the comparison photograph.')


def _photo_key(raw):
    # Local near-duplicate image retrieval only. No facial recognition.
    with Image.open(io.BytesIO(raw)) as im:
        pix=list(im.convert('L').resize((9,8)).tobytes())
        return ''.join('1' if pix[i]>pix[i+1] else '0' for i in range(72) if i%9<8)


def add(svc,cid,raw,kind,language,source='',kid=None):
    svc._require_open(cid)
    if kind=='Source photo':
        source=_link(source)
        if not kid or svc._cand_row(cid,kid)['state']!='active':
            raise Invalid('Select the listed individual for this public photograph.')
    else:
        kid=None
        source=''
    sha=hashlib.sha256(raw).hexdigest()
    data,meta=analyse(raw,kind,language,resolution.policy(svc.db)['local_model'])
    meta.update(source=source,uploaded_by=analyst(),sha256=sha)
    if kind.endswith('photo'):
        meta['image_key']=_photo_key(data)
    with svc.db.tx() as c:
        svc._require_open(cid)
        aid=c.execute('INSERT INTO identity_assets(case_id,candidate_id,created_at,meta,body) VALUES(?,?,?,?,?)',
           (cid,kid,now(),crypto.encrypt_json(meta),crypto.encrypt(data))).lastrowid
        resolution.invalidate(svc,c,cid,'New customer or photograph evidence requires review.',kid)
        svc.touch(c,cid)
        svc.db.audit('identity.asset_added',cid,dict(asset_id=aid,candidate_id=kid,sha256=sha),conn=c)
    return dict(id=aid,**{k:v for k,v in meta.items() if k!='image_key'})


def show(svc,cid):
    svc._case_row(cid)
    rows=[]
    for r in svc.db.query('SELECT id,candidate_id,created_at,meta FROM identity_assets WHERE case_id=? ORDER BY id DESC',(cid,)):
        rows.append(dict(id=r['id'],candidate_id=r['candidate_id'],at=r['created_at'],**crypto.decrypt_json(r['meta'])))
    ref=next((x for x in rows if x['kind']=='Customer photo'),None)
    for row in rows:
        if ref and row['kind']=='Source photo':
            row['near_copy']=sum(a!=b for a,b in zip(row['image_key'],ref['image_key']))<=4
    for row in rows:
        row.pop('image_key',None)
    svc.db.audit('identity.assets_viewed',cid,dict(count=len(rows)))
    return rows


def file(svc,cid,aid):
    r=svc.db.one('SELECT * FROM identity_assets WHERE id=? AND case_id=?',(aid,cid))
    if not r:
        raise Invalid('This identity file is unavailable.')
    svc.db.audit('identity.file_viewed',cid,dict(asset_id=aid))
    return crypto.decrypt(r['body']),crypto.decrypt_json(r['meta'])['mime']


def apply(svc,cid,data):
    from ..services import clean_profile
    from . import engine
    assets=data.get('assets')
    changes=data.get('values')
    if not assets or not isinstance(assets,list) or not isinstance(changes,dict) or not changes or data.get('confirm') is not True:
        raise Invalid('Select a document and verify the details before using them.')
    if any(key not in FIELDS or key in ('given','surname') or not isinstance(v,str) or not v.strip() or len(v)>220 for key,v in changes.items()):
        raise Invalid('Review the selected identity fields.')
    with svc.db.tx() as c:
        svc._require_open(cid)
        p=svc._profile(cid)
        if p['subject_type']!='individual' or resolution.fingerprint(p)!=data.get('profile_key'):
            raise Invalid('The customer profile changed. Reopen the identity check.')
        sources=[]
        for aid in assets:
            row=c.execute('SELECT meta FROM identity_assets WHERE case_id=? AND id=?',(cid,aid)).fetchone()
            if not row:
                raise Invalid('A selected identity document is no longer available.')
            m=crypto.decrypt_json(row['meta'])
            if m['kind'].endswith('photo'):
                raise Invalid('Photographs cannot supply identity fields.')
            sources.append(dict(id=aid,kind=m['kind'],sha256=m['sha256']))
        update={k:v.strip() for k,v in changes.items()}
        if 'number' in update:
            kind=data.get('number_type')
            if kind not in ('National ID','Passport','Residence permit','Other'):
                raise Invalid('Confirm the document type.')
            pair=dict(type=kind,number=update.pop('number'))
            update['id_numbers']=list(p.get('id_numbers',[]))
            if not any(x.get('number')==pair['number'] and x.get('type')==kind for x in update['id_numbers']):
                update['id_numbers'].append(pair)
        new=clean_profile({**p,**update})
        if new!=p:
            for r in c.execute("SELECT id,data FROM candidates WHERE case_id=? AND state='active'",(cid,)).fetchall():
                svc._require_new_review(c,cid,r['id'],'Verified document fields changed. Review the new comparison.')
                current=crypto.decrypt_json(r['data'])
                current['assessment']=engine.assess(new,current)
                c.execute('UPDATE candidates SET data=?,updated_at=? WHERE id=?',(crypto.encrypt_json(current),now(),r['id']))
            c.execute('UPDATE cases SET data=?,updated_at=? WHERE id=?',(crypto.encrypt_json(new),now(),cid))
        resolution.event(svc,c,cid,'document_applied',dict(sources=sources,verified=update,previous={k:p.get(k) for k in update}))
    return resolution.run(svc,cid,'Verified identity document',allow=False)


def purge(svc,confirm=False):
    """Only expired copies from closed cases. Audited evidence and decisions have separate retention."""
    days=resolution.policy(svc.db)['retention_days']
    if not days:
        return dict(count=0,days=0)
    cutoff=(datetime.now(timezone.utc)-timedelta(days=days)).isoformat()
    with svc.db.tx() as c:
        rows=c.execute("""SELECT a.id,a.case_id FROM identity_assets a JOIN cases k ON a.case_id=k.id
                WHERE k.status='Closed' AND k.updated_at<? AND a.created_at<?""",(cutoff,cutoff)).fetchall()
        if confirm:
            for r in rows:
                c.execute('DELETE FROM identity_assets WHERE id=? AND case_id=?',(r['id'],r['case_id']))
                svc.db.audit('identity.asset_expired',r['case_id'],dict(asset_id=r['id'],days=days),conn=c)
    return dict(count=len(rows),days=days)

