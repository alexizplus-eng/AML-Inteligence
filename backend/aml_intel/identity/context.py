"""Transparent evidence grades and candidate-specific chronology. Never infer identity from a role."""
import re
from datetime import date
from . import dates, names, countries
from .normalize import normalize_name, canonical_token, name_tokens
from difflib import SequenceMatcher
from ..triage import _own_lines

VERSION='identity-2.5.1-context-2'
TITLES={
 'auto':'Automatically Cleared – False Positive', 'likely':'Likely False Positive',
 'inconclusive':'Inconclusive – Manual Review Required', 'potential':'Potential Positive Match',
 'positive':'Confirmed Positive Match', 'excluded':'False Positive – analyst decision'}
CUES={
 'father_name':('Father',r"father(?:[’']?s)?(?: full)? name|name of father|father|والد کا نام|पिता का नाम"),
 'mother_name':('Mother',r"mother(?:[’']?s)?(?: full)? name|name of mother|mother|والدہ کا نام|माता का नाम"),
 'birth_country':('Birth country',r'country of birth|birth country'),
 'address':('Residential address',r'address|residential address|home address'),
 'employment_history':('Employment history',r'previous occupation|employment history|professional history'),
 'position':('Position',r'position held|political position|position|office held|occupation'),
 'associations':('Associations',r'associations?|related companies|related persons?|linked entities|affiliations'),
 'incident':('Incident',r'incident|event|offence|offense'),
 'event_date':('Event date',r'incident date|appointment date|date of incident|date appointed|date of appointment|event date|took office|appointed|(?:offen[cs]e|conviction|arrest) date|date of (?:the )?(?:offen[cs]e|conviction|arrest)'),
 'event_role':('Role at event',r'role at event|role at incident|incident role|position at appointment'),
 'age':('Reported age',r'age|age at incident'),
}
PATTERNS=[(k,re.compile(r'^(?:'+p+r')\s*[:：]\s*(.{1,450})$',re.I)) for k,(_,p) in CUES.items()]
HIGH=re.compile(r'\b(?:pep|politically exposed|sanctions?|sdn|terror\w*|proliferation|wanted|interpol|ofac|extremis\w*|asset freeze|watchlist|designation|designated|enforcement|adverse media)\b',re.I)
SENIOR=re.compile(r'\b(?:minister|governor|senator|president|judge|general|admiral|parliament|ambassador|mayor|commissioner|director|cabinet|secretary of state)\b',re.I)
RELATIVE=re.compile(r'\b(?:father|mother|brother|sister|daughter|son|spouse|wife|husband|relative|associate|child|family member)\s+(?:of|to)\b',re.I)
DATE=r'(?:\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}|(?:18|19|20)\d{2})'
OFFICE = re.compile(r'\b(?:members?\s+of\s+(?:the\s+)?parliament|MP|minister|senator|judge|governor|ambassador|mayor|president|military general|director)\b', re.I)
ROLE_DATE = re.compile(r'\b(?:in|since|from|on|during|appointed|elected)\s+(' + DATE + r')\b|(?:^|[(,:])\s*(' + DATE + r')(?=[)\s,:\u2013\u2014-]|$)', re.I)


RELATED = re.compile(r'\b(?:relative|family member|associate|parent|father|mother|spouse|daughter|son|child|victim|witness|brother|sister|wife|husband)\b',re.I)
PUBLICATION = re.compile(r'\b(?:published|updated|accessed|retrieved|reported (?:in|on)|(?:report|publication|source|entity|listing|article) date|date of (?:publication|birth)|dob|born)\b',re.I)
DATED_EVENT = re.compile(
    r'\b(?:appointed|elected|served as|took office|(?:incident|offen[cs]e)(?: occurred| committed)?|'
    r'committed|convicted|arrested|sentenced|charged)\b[^.;\n]{0,80}?'
    r'(?:\b(?:in|on|since|from|during)\s+|:\s*)('+DATE+r')\b',re.I)


def extra_name(profile, k):
    """Compare complete words, retaining multiplicity. A longer name is a clue only."""
    if profile.get('subject_type') == 'corporate':
        return None
    legal = [canonical_token(t) for t in name_tokens(profile.get('full_name') or '')[0]]
    listed = name_tokens(k.get('name') or '')[0]
    if len(legal) < 2 or len(listed) <= len(legal) or any(len(t)<2 for t in legal):
        return None
    remaining = list(legal)
    extra = []
    for token in listed:
        word = canonical_token(token)
        if word in remaining:
            remaining.remove(word)
        else:
            extra.append(token)
    if remaining or not extra or any(not t.isalpha() for t in extra):
        return None
    # A shorter listed alias or a longer customer alias can bridge the two names.
    alias = bool(k['triage'].get('full_name'))
    return dict(words=extra,alias=alias,
                reason='Additional name in the report: '+' '.join(extra)+'. '+
                ('A full name or alias also agrees. Check both versions.' if alias else
                 'Check the full legal name, aliases and independent identifiers.'))


def _same_parent_spelling(customer, listed):
    a = [canonical_token(t) for t in name_tokens(customer)[0]]
    b = [canonical_token(t) for t in name_tokens(listed)[0]]
    return len(a) >= 2 and sorted(a) == sorted(b)


def _different_parent_names(customer, listed):
    """A shared common first name can conceal a different family name."""
    def parts(value):
        return [canonical_token(t) for t in name_tokens(value)[0] if t not in ('al', 'el', 'bin', 'ibn')]

    def different(a, b):
        if min(len(a), len(b)) < 2 or min(len(a[-1]), len(b[-1])) < 3:
            return False
        if sorted(a) == sorted(b) or a[-1] in b or b[-1] in a:
            return False
        if names.compare_names([' '.join(a)], [' '.join(b)])['key'] == 'contradictory':
            return True
        return a[0] == b[0] and SequenceMatcher(None, a[-1], b[-1]).ratio() < .5

    return all(different(parts(a), parts(b)) for a in customer for b in listed)


def bounds(dob,event):
    """Return possible integer ages using both edges of incomplete years and ambiguous dates."""
    import calendar
    def span(raw):
        d=dates.parse(raw)
        if not d.year or d.approximate:
            return None
        intervals=[]
        for y,m,day in d.readings():
            try:
                intervals.extend([date(y,m or 1,day or 1),date(y,m or 12,day or calendar.monthrange(y,m or 12)[1])])
            except (TypeError,ValueError):
                return None
        return min(intervals),max(intervals)
    b,e=span(dob),span(event)
    if not b or not e:
        return None
    def years(x,y):
        return y.year-x.year-int((y.month,y.day)<(x.month,x.day))
    return years(b[1],e[0]),years(b[0],e[1])


def clues(k):
    out={}
    def add(key,val,page=None,src='Report',quote=''):
        v=str(val or '').strip()
        if not v or v.lower() in ('unknown','not reported','n/a','-','none'):
            return
        if key=='event_date' and not re.fullmatch(DATE,v):
            return
        if any(x['value']==v for x in out.get(key,[])) or len(out.get(key,[]))>=5:
            return
        out.setdefault(key,[]).append(dict(value=v[:450],page=page,source=src,quote=quote[:500]))
    for key in CUES:
        for x in k.get('attributes',{}).get(key,[]):
            if key=='event_date' and (RELATED.search(x.get('evidence') or '') or PUBLICATION.search(x.get('evidence') or '')):
                continue
            add(key,x['value'],x.get('page'),x.get('source','Report'),x.get('evidence') or '')
    lines=_own_lines(k) if (k.get('provider_claims') or {}).get('provider')=='Bridger Insight XG' else k.get('lines',[])
    for line in lines:
        t=line.get('text','').strip()
        if 'http' in t.lower() or not t or len(t)>1000:
            continue
        page=line.get('page')
        for key,pat in PATTERNS:
            m=pat.match(t)
            if m:
                if key=='event_date' and (RELATED.search(t) or PUBLICATION.search(t)):
                    break
                add(key,m[1],page,'Report',t)
                break
        # A relationship line can be a lead. Do not assign arbitrary mentions in narrative to the subject.
        relation=re.sub(r'^(?:relationship|parentage|occupation|comments?|notes?|description)\s*:\s*','',t,flags=re.I)
        subject,sep,desc=relation.partition(',')
        if sep and k.get('name') and normalize_name(subject)==normalize_name(k['name']):
            relation=desc.strip()
        m=re.fullmatch(r'(?:son|daughter|child)\s+of\s+([^,;:|.]{3,110})[.]?',relation,re.I)
        if m and not OFFICE.search(m[1]) and not re.search(r'\d|\b(?:spouse|relative|associate|parent)\b',m[1],re.I):
            add('parent_unspecified',m[1],page,'Relationship clue',t)
        if RELATED.search(t) or PUBLICATION.search(t):
            continue
        role = OFFICE.search(t)
        if role and not RELATIVE.search(t) and not re.search(r'\b(?:relative|family member|associate|parent|father|mother|spouse)\b', t, re.I):
            # Keep the actual sentence and page. Do not treat a publication date as an appointment.
            if not re.match(r'^(?:published|source date|entity date|updated|report date|date of birth)\b',t,re.I):
                dates_in_line = list(ROLE_DATE.finditer(t))
                if not dates_in_line:
                    dates_in_line=list(ROLE_DATE.finditer(t[role.end():].strip()))
                if len(dates_in_line) == 1 and not re.search(r'\b(?:born|dob|published|updated)\b',t,re.I):
                    hit = dates_in_line[0]
                    add('office_date',hit[1] or hit[2],page,'Dated office in report',t)
        m=DATED_EVENT.search(t)
        if m and not RELATIVE.search(t) and len(re.findall(r'\b'+DATE+r'\b',t))==1:
            add('event_date',m[1],page,'Narrative date',t)
    return out


def country_view(profile,k,x):
    lines=_own_lines(k) if (k.get('provider_claims') or {}).get('provider')=='Bridger Insight XG' else k.get('lines',[])
    return countries.country_view(profile,k,x,lines)


def describe(profile,k,policy):
    a=k['assessment']
    rows={r['key']:r for r in a['attributes']}
    status=lambda f:rows.get(f,{}).get('status_key','missing')
    facts=clues(k)
    compared=[]
    for key in ('father_name','mother_name','parent_unspecified','birth_country','address','employment_history'):
        label=CUES[key][0] if key in CUES else 'Parent relationship'
        if key=='parent_unspecified':
            if not facts.get(key):
                continue
            customer=[profile[x] for x in ('father_name','mother_name') if profile.get(x)]
        else:
            customer=[profile[key]] if profile.get(key) else []
        if not customer and not facts.get(key):
            continue
        vals=[x['value'] for x in facts.get(key,[])]
        distinct=False
        code='missing'
        why='No comparable detail on both sides.'
        if customer and vals:
            if key in ('father_name','mother_name','parent_unspecified'):
                n=names.compare_names(customer,vals)
                code=n['key']
                why=n['note']
                distinct = _different_parent_names(customer,vals)
                if key=='parent_unspecified':
                    code='verify'
                    why=('The listed parent differs from the recorded parent name(s). ' if distinct else '') + 'The relationship does not say which parent. Check the original.'
                elif distinct and code in ('variation','partial'):
                    code='verify'
                    why='The first names overlap but the family names differ. Check the full names and spelling.'
                elif code=='contradictory':
                    why='Parent names differ after comparison. Verify aliases, the relationship and source language.'
                elif code=='variation' and all(_same_parent_spelling(customer[0],v) for v in vals):
                    why='Recognised spelling variant of the parent name. Check the original spelling.'
                elif code in ('variation','partial','verify'):
                    why='Possible spelling or transliteration difference. '+why
            elif key=='birth_country':
                code='exact' if countries.canonical(customer[0]) in [countries.canonical(x) for x in vals] else 'verify'
                why='Check historical borders and country labels.'
            else:
                code='exact' if normalize_name(customer[0]) in [normalize_name(x) for x in vals] else 'verify'
                why='Compare dates and original wording. Addresses and roles change.'
        compared.append(dict(key=key,label=label,customer=' / '.join(customer),listed=' / '.join(vals),
                         status=code,why=why,evidence=facts.get(key,[]),
                         parent_difference=distinct))
    texts=[str(x.get('value') or '') for key in ('reason_listed','risk_category','occupation','notes','associations')
           for x in k['attributes'].get(key,[])]
    texts.extend(x['value'] for key in ('position','incident','event_role','associations') for x in facts.get(key,[]))
    text=' '.join(texts)
    senior=any(SENIOR.search(t) and not RELATIVE.search(t) for t in texts)
    flag=bool(k['triage']['sensitive'] or HIGH.search(text) or senior or facts.get('office_date'))
    timeline=[]
    age_concern=False
    def age_line(e,undated=False,office=False):
        nonlocal age_concern
        ages=bounds(profile.get('dob'),e['value'])
        if ages is None:
            return
        lo,hi=ages
        age='Before birth' if hi<0 else str(lo) if lo==hi else f'{lo}–{hi}'
        if hi<0:
            message='Event predates birth. Check the original date and whether this person was the subject.'
            age_concern=True
        elif lo<0:
            message='Birth and event ranges overlap. Check full dates.'
        elif hi<18 and (office or (senior and (undated or facts.get('event_role') or re.search(r'appoint|elected|took office',e.get('quote',''),re.I)))):
            message='Unusually young for a senior position. Verify appointment, role and family relationships.'
            age_concern=True
        elif hi<18:
            message='A child at the time. Verify whether the person was a participant, relative or victim.'
            age_concern=True
        else:
            message='Check the role and dates against the original.'
        timeline.append(dict(date=e['value'],age=age,description=message,page=e.get('page'),quote=e.get('quote',''),
                             concern=not undated and hi<18,
                             basis='Current age, no appointment date recorded' if undated else e['source']))
    for e in facts.get('office_date',[]):
        age_line(e,office=True)
    for e in facts.get('event_date',[]):
        if not any(t['date']==e['value'] and t['page']==e.get('page') for t in timeline):
            age_line(e)
    if senior and not timeline:
        age_line(dict(value=date.today().isoformat()),True)
        if timeline and bounds(profile.get('dob'),date.today().isoformat())[1]<=21:
            timeline[-1]['description']='Check whether the position belongs to the customer or a relative. The appointment date is unknown.'
            age_concern=True
    if len(facts.get('age',[]))==1 and len(facts.get('event_date',[]))==1 and len(timeline)==1 and timeline[0]['date']==facts['event_date'][0]['value']:
        reported=facts['age'][0]
        if re.fullmatch(r'\d{1,3}',reported['value']):
            timeline[0]['description']+=' Reported age '+reported['value']+'. Verify that it is measured on the same date.'
    ids=('dob','id_number','registration_number','incorporation_date','lei')
    strong=[rows[x]['label'] for x in ids if status(x)=='exact']
    conflicts=[rows[x]['label'] for x in ids if status(x)=='contradictory']
    possible=[rows[x]['label'] for x in ids if status(x) in ('partial','variation')]
    family=[v['label'] for v in compared if v['status']=='contradictory']
    support=[r['label'] for r in a['attributes'] if r['key'] in ('place_of_birth','nationality','occupation','residence') and r['status_key']=='exact']
    support.extend(v['label'] for v in compared if v['status']=='exact')
    support.extend(v['label']+' (spelling variant)' for v in compared
                   if v['key'] in ('father_name','mother_name') and v['status']=='variation'
                   and all(_same_parent_spelling(v['customer'],e['value']) for e in v['evidence']))
    name=status('name') in ('exact','variation','partial') or bool(k['triage'].get('full_name'))
    grade=4 if len(strong)>1 else 3 if strong else 2 if name and (support or possible) else 1 if name else 0
    why=['Two or more strong fields agree.','A strong identifier agrees.','Additional or partial evidence supports the name.','A name agrees without a corroborating identifier.','No reliable identity agreement established.'][4-grade]
    if strong or possible or support:
        why+=' Supporting detail · '+', '.join(strong+possible+support)+'.'
    if conflicts or family:
        why+=' Differences · '+', '.join(conflicts+family)+'.'
    if age_concern:
        why+=' Verify the timeline.'
    if conflicts and strong:
        why+=' Matching and conflicting identifiers require individual review.'
    decision=k.get('decision') or {}
    if k['review']['complete']:
        code='positive' if k['review']['group']=='matches' else 'auto' if decision.get('automatic') else 'excluded'
    elif decision.get('decision')=='Possible Match':
        code='potential'
    elif strong or (name and grade>=policy['match_grade'] and not conflicts):
        code='potential'
    elif conflicts and not possible and not support:
        code='likely'
    else:
        code='inconclusive'
    if decision.get('review_status') in ('Awaiting supervisor approval','Returned to analyst'):
        why+=' '+decision['review_status']+'.'
    return dict(code=code,label=TITLES[code],grade=grade,explanation=why,version=VERSION,
                extra_name=extra_name(profile,k),senior=senior,
                strong=strong,conflicts=conflicts,partials=possible,family=family,additional=support,
                comparisons=compared,timeline=timeline,flags=flag,context=facts,age_concern=age_concern,
                next=k['review']['next'])

