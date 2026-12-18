"""Limited discovery of explicitly reported links to public office holders, not RCA determination."""
import re

def query(name,fetch,lead):
    base='https://www.wikidata.org/w/api.php'
    def vals(ent,p):return [c.get('mainsnak',{}).get('datavalue',{}).get('value') for c in ent.get('claims',{}).get(p,[]) if c.get('rank')!='deprecated']
    def ids(ent,p):return [v['id'] for v in vals(ent,p) if isinstance(v,dict) and re.fullmatch(r'Q\d+',str(v.get('id','')))]
    def lookup(keys):
        if not keys:return {}
        d=fetch(base,dict(action='wbgetentities',ids='|'.join(keys),props='labels|claims',languages='en',format='json')).get('entities')
        if not isinstance(d,dict) or any(k not in d for k in keys):raise ValueError('Incomplete linked profile response')
        return d
    def label(e,key):return e.get('labels',{}).get('en',{}).get('value') or key
    raw=fetch(base,dict(action='wbsearchentities',search=name,language='en',format='json',limit=8,type='item')).get('search')
    if not isinstance(raw,list):raise ValueError('Unexpected public profile response')
    keys=list(dict.fromkeys(x['id'] for x in raw if isinstance(x,dict) and re.fullmatch(r'Q\d+',str(x.get('id','')))))
    entities=lookup(keys); links=[]
    for key,e in entities.items():
        if 'Q5' not in ids(e,'P31'):continue
        if ' '.join(label(e,key).casefold().split())!=' '.join(name.casefold().split()):continue
        for prop,rel in [('P26','spouse'),('P22','father'),('P25','mother'),('P40','child'),('P3373','sibling')]:
            links.extend((key,other,prop,rel) for other in ids(e,prop) if other!=key)
    # Limit fanout; no private data search or inference of business associates.
    links=links[:30]; related=lookup(list(dict.fromkeys(x[1] for x in links)));out=[]
    for key,other,prop,rel in links:
        e=related[other];roles=ids(e,'P39')
        if 'Q5' not in ids(e,'P31') or not roles:continue
        out.append(lead('Wikidata linked public roles',label(entities[key],key)+' — reported '+rel+' link to '+label(e,other),f'https://www.wikidata.org/wiki/{key}#{prop}',name,detail='Publicly reported relationship claim; verify identity, dates, source references and applicable RCA definition. Related public-role record: https://www.wikidata.org/wiki/'+other+'#P39. Not a confirmed RCA.'))
    return out
