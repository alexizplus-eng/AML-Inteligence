"""In-memory adapter for the same provider readers and identity engine used by the server."""
import json
from collections import Counter
from aml_intel import idfields, rules, tables, triage
from aml_intel.ingestion import parser, providers
from aml_intel.identity import engine, dates, names, context
from aml_intel.identity.normalize import normalize_name

reports = {}


class TextPage:
    def __init__(self, api):
        self.api = api

    def search(self, needle, **kwargs):
        self.occ = self.api.find(needle)
        return self

    def get_next(self):
        return self.occ.to_py() if self.occ else None

    def close(self):
        pass

    def count_chars(self):
        return self.api.count

    def get_charbox(self, index):
        return self.api.box(index).to_py()

    def get_text_range(self, index, length):
        return chr(self.api.char(index) or 32)

    def get_text_bounded(self, left, bottom, right, top):
        return self.api.cell(left, top, right, bottom)


def columns(api):
    return json.dumps(tables._tables(TextPage(api)))


def scan_id(text):
    fields, short = idfields.extract(text[:80000])
    return json.dumps(dict(fields=fields, short=short))


def parse(doc, raw):
    pages = json.loads(raw)
    result = parser.parse(pages)
    reports[doc] = result
    warnings = result['warnings'][:]
    if not result.get('provider_hint') or not providers.detect(pages):
        warnings.insert(0, 'General layout. Verify that every person and field was identified correctly.')
    if any(p.get('method') == 'OCR' for p in pages):
        warnings.append('Verify OCR against each scanned page. Scans may not preserve comparison columns.')
    for p in pages:
        if p.get('issue'):
            warnings.append(f"Page {p['page']}. {p['issue']}")
    return json.dumps(dict(provider=result['provider_hint'] or 'General report',
                           count=len(result['candidates']), declared=result['declared_counts'],
                           customer=providers.customer_profile(result.get('customer',{})), warnings=warnings,
                           pages=len(pages), flagged=bool(result['injection'])))


def compare(raw):
    profile=json.loads(raw)
    refs=Counter(str(v['value']).strip().casefold() for report in reports.values()
                 for item in report['candidates'] for v in item['attributes'].get('reference_id',[]))
    result=[]
    alerts=[]
    for doc, report in reports.items():
        client=providers.customer_profile(report.get('customer',{}))
        if client.get('full_name') and names.compare_names([profile['full_name']],[client['full_name']])['key']!='exact':
            alerts.append([doc,'The submitted name differs. Check the report belongs to this customer.'])
        if client.get('dob') and profile.get('dob'):
            a,b=dates.parse(profile['dob']), dates.parse(client['dob'])
            if a.year and b.year and not set(a.readings()).intersection(b.readings()):
                alerts.append([doc,'The submitted birth date differs or has another format. Check the original.'])
        for item in report['candidates']:
            # The browser parser holds in-memory pages. Bind evidence to its document as
            # the case importer does, without modifying the original parse.
            attributes={key:[dict(v,document=doc) for v in values] for key,values in item['attributes'].items()}
            k=dict(item, document_id=doc, decision=None, draft=None)
            k['assessment']=engine.assess(profile,k)
            triage.apply(profile,k)
            rules.annotate(profile,[k],{'match_grade':2})
            x=k['resolution']
            t=k['triage']
            a=k['assessment']
            attrs=k['attributes']
            listing=[v['value'] for key in ('reason_listed','risk_category') for v in attrs.get(key,[])]
            focus=x['focus']
            references=[v['value'] for v in attrs.get('reference_id',[])]
            reviewable=bool(profile.get('subject_type')=='individual' and not k['warnings'] and not attrs.get('aliases')
                and not report['warnings'] and not report['injection'] and not t.get('check_boundary')
                and len(references)==1 and str(references[0]).strip() and refs[str(references[0]).strip().casefold()]==1
                and rules.conflicting_identifiers(profile,dict(k,attributes=attributes),dict(year_gap=2,min_conflicts=2)))
            result.append(dict(doc=doc, seq=k['seq'], name=k['name'], pages=k['pages'],
                reviewable=reviewable,rule=context.VERSION,uncertain_age=x['age_concern'],
                status=x['code'], grade=x['grade'], focus=focus, reason=x['explanation'],
                suggested=x['next'], timeline=x['timeline'], family=x['comparisons'],
                fields=a['attributes'], provider_check=a.get('provider_check'), warnings=k['warnings'],
                references=references, listing=listing,
                details={key:attrs[key] for key in ('urls','source_dates','associations','notes','occupation','aliases') if key in attrs},
                score=k.get('provider_score'), triage=t['code'], key=normalize_name(k['name'])))
    return json.dumps(dict(rows=result,alerts=alerts))


def remove(doc):
    reports.pop(doc,None)
