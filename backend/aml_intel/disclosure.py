"""Disclosure before every external request that concerns a case.

The analyst first asks for a preview: the server works out exactly which values would leave the application and to which
hosts, and returns that list with a single-use disclosure ID (valid 10 minutes, bound to the user, the action and the exact
parameters). The search endpoint then runs only with that ID. Accepting is written to the audit trail with the destinations,
the field names and a SHA-256 of the values sent (the values themselves stay in the case, not in the audit log).
"""
import hashlib
import json
import secrets
import threading
import time
from urllib.parse import urlsplit

from .services import Invalid
from .storage.db import analyst

TTL = 600

RESEARCH_HOSTS = {
    'GDELT News': ['api.gdeltproject.org'], 'GDELT Adverse': ['api.gdeltproject.org'], 'GDELT Greek adverse': ['api.gdeltproject.org'],
    'Wikidata': ['www.wikidata.org'], 'Wikipedia EN': ['en.wikipedia.org'], 'Wikipedia EL': ['el.wikipedia.org'], 'GLEIF': ['api.gleif.org'],
    'US Federal Register': ['www.federalregister.gov'], 'GOV.UK Search': ['www.gov.uk'], 'US DOJ Press Releases': ['www.justice.gov'],
    'UK Parliament Members': ['members-api.parliament.uk'], 'Wikidata public roles': ['www.wikidata.org'],
    'Wikidata linked public roles': ['www.wikidata.org'], 'GNews (optional key)': ['gnews.io'], 'NewsData.io (optional key)': ['newsdata.io'],
    'OpenSanctions (optional key)': ['api.opensanctions.org'], 'Google via Serper (optional key)': ['google.serper.dev'],
}
# Feeds downloaded whole and filtered on this server: no name is sent.
DOWNLOAD_ONLY = {'EU Council press RSS': ['www.consilium.europa.eu'], 'UN News RSS': ['news.un.org']}


def _key(action, case_id, params):
    return hashlib.sha256(json.dumps([action, case_id, params], sort_keys=True, default=str).encode()).hexdigest()


def _digest(values):
    return hashlib.sha256(json.dumps(values, sort_keys=True, default=str).encode()).hexdigest()[:16]


def _list_hosts():
    from .screening.lists import international, ofac
    hosts = {'OFAC': [urlsplit(ofac.DATA_URL).hostname], 'OFAC_CONS': [urlsplit(ofac.CONS_URL).hostname]}
    for k, v in international.CONFIG.items():
        hosts[k] = [urlsplit(v[0]).hostname]
    return hosts


class Disclosures:
    def __init__(self):
        self._items, self._lock = {}, threading.Lock()

    def _store(self, action, case_id, params, preview):
        did = secrets.token_urlsafe(16)
        with self._lock:
            t = time.time()
            for k in [k for k, v in self._items.items() if v['expires'] < t]:
                del self._items[k]
            self._items[did] = dict(user=analyst(), action=action, key=_key(action, case_id, params), expires=t + TTL, preview=preview)
        return dict(preview, id=did, expires_in_seconds=TTL)

    def consume(self, did, action, case_id, params, db, *, conn=None):
        with self._lock:
            d = self._items.pop(did or '', None)
        if not d or d['expires'] < time.time():
            raise Invalid('Review what will be sent and confirm first (the confirmation is missing or expired).')
        if d['action'] != action or d['key'] != _key(action, case_id, params) or d['user'] != analyst():
            raise Invalid('The request differs from what you confirmed — review the disclosure again.')
        p = d['preview']
        db.audit('disclosure.accepted', case_id, {'action': action, 'destinations': [x['destination'] for x in p['items']],
                                                  'hosts': sorted({h for x in p['items'] for h in x['hosts']}),
                                                  'fields_sent': sorted({f['field'] for x in p['items'] for f in x['data']}),
                                                  'values_sha256': p['values_sha256']}, conn=conn)
        return p

    # ------------------------------------------------------------------ previews
    def preview(self, action, svc, case_id, params, settings):
        from .research.proactive import preview
        from .research.report import preview as report_preview
        build = {'report_research': report_preview, 'customer_research': preview, 'research': self._research, 'source_ages': self._source_ages, 'ai_review': self._ai_review,
                 'assistant': self._assistant,
                 'sanctions': self._sanctions, 'criteria': self._criteria, 'bulk': self._bulk,
                 'ubo_find': self._ubo_find, 'ubo_registry': self._ubo_registry, 'ubo_sanctions': self._ubo_sanctions, 'ubo_research': self._ubo_research}.get(action)
        if not build:
            raise Invalid('Unknown action.')
        items, note = build(svc, case_id, params, settings)
        values = [f['value'] for x in items for f in x['data']]
        preview = dict(action=action, case_id=case_id, items=items, note=note, values_sha256=_digest(values),
                       nothing_personal_sent=not any(x['personal'] for x in items))
        return self._store(action, case_id, params, preview)

    @staticmethod
    def _assistant(svc, cid, params, st):
        from .ai.assistant import question
        text = question(params.get('question'))
        return [dict(destination='OpenAI', hosts=['api.openai.com'], personal=True,
                     data=[dict(field='question', value=text)])], 'Only the text below is included with the general assistant instructions.'

    @staticmethod
    def _research(svc, cid, params, st):
        from .research import engine as research
        case = svc.get_case(cid)
        targets = [k for k in case['candidates'] if k['id'] in (params.get('candidate_ids') or [])]
        if not targets:
            raise Invalid('Select at least one candidate.')
        sources = [s for s in (params.get('sources') or st['research_sources']) if s in research.CATALOGUE]
        names = []
        for k in targets:
            from .research.proactive import candidate_terms
            names += candidate_terms(case,k)
        names = list(dict.fromkeys(names))
        items = []
        for s in sources:
            if s in DOWNLOAD_ONLY:
                items.append(dict(destination=s, hosts=DOWNLOAD_ONLY[s], personal=False, purpose='Public feed downloaded and filtered on this server',
                                  data=[]))
            else:
                items.append(dict(destination=s, hosts=RESEARCH_HOSTS.get(s, ['(host not listed)']), personal=True,
                                  purpose=research.CATALOGUE[s][1], data=[dict(field='search name', value=n) for n in names]))
        return items, 'Only the names below are sent (with the source’s own topic keywords). No date of birth, nationality, ID number or report text is sent.'

    @staticmethod
    def _source_ages(svc, cid, params, st):
        k = svc.get_candidate(cid, params.get('candidate_id'))
        urls = [v['value'].strip() for v in k['attributes'].get('urls', []) if v['value'].strip().startswith('http')][:6]
        if not urls:
            raise Invalid('This record lists no source articles to check.')
        return [dict(destination='Source articles listed in the report', hosts=sorted({urlsplit(u).hostname or '?' for u in urls}), personal=False,
                     purpose='Open each article (plain page request) and look for an age next to the name',
                     data=[dict(field='page requested', value=u) for u in urls])], 'Only these web pages are requested; no customer data is sent.'

    @staticmethod
    def _ai_review(svc, cid, params, st):
        from .ai import orchestrator
        case = svc.get_case(cid)
        k = svc.get_candidate(cid, params.get('candidate_id'))
        cfg = orchestrator.settings_view(svc.db)
        prompt, _ = orchestrator.build_pack(case['profile'], k, svc.list_findings(cid, params.get('candidate_id')), cfg['send_customer_dob'])
        return [dict(destination=f'OpenAI ({cfg["model"]})', hosts=['api.openai.com'], personal=True, purpose='AI evidence review (draft only, never a decision)',
                     data=[dict(field='evidence pack (full text sent)', value=prompt)])], 'The complete text above is sent, plus the fixed instructions. ' + \
            ('Date of birth / incorporation date are included (Settings → AI).' if cfg['send_customer_dob'] else 'Dates of birth are not included.')

    @staticmethod
    def _sanctions(svc, cid, params, st):
        from .screening import sanctions
        hosts = _list_hosts()
        srcs = [s for s in (params.get('sources') or list(sanctions.LISTS)) if s in sanctions.LISTS]
        items = [dict(destination=sanctions.LISTS[s]['label'], hosts=hosts.get(s, []), personal=False,
                      purpose='Download of the public list file only (if not already stored or when “refresh” is ticked)', data=[]) for s in srcs]
        return items, 'Nothing about the person or company leaves the server: names are compared with the downloaded official lists locally.'

    @staticmethod
    def _criteria(svc, cid, params, st):
        urls = [u.strip() for u in (params.get('urls') or []) if u and u.strip()][:15]
        if params.get('include_findings'):
            urls += [f['url'] for f in svc.get_case(cid)['findings'] if f.get('url') and not f.get('is_simulated')][:10]
        urls = list(dict.fromkeys(urls))
        items = []
        if urls:
            items.append(dict(destination='Web pages you listed', hosts=sorted({urlsplit(u).hostname or '?' for u in urls}), personal=False,
                              purpose='Plain page requests to read the pages', data=[dict(field='page requested', value=u) for u in urls]))
        if params.get('use_ai'):
            from .ai import orchestrator
            cfg = orchestrator.settings_view(svc.db)
            crit = [l.strip() for l in (params.get('criteria') or '').splitlines() if l.strip()]
            items.append(dict(destination=f'OpenAI ({cfg["model"]})', hosts=['api.openai.com'], personal=True,
                              purpose='Judge each criterion against the extracted evidence passages',
                              data=[dict(field='criterion', value=c) for c in crit] +
                                   [dict(field='evidence passages', value='Short passages extracted from the selected documents and pages (only those that mention a criterion)')]))
        return items, 'Nothing is sent if you neither list pages nor use AI — the documents are read on this server.'

    # UBO Check (not bound to a case: the check id is part of the confirmed parameters)
    @staticmethod
    def _ubo_find(svc, cid, params, st):
        name = ' '.join(str(params.get('name') or '').split())[:160]
        if len(name) < 2:
            raise Invalid('Type at least 2 characters of the company name.')
        items = []
        if svc.db.get_secret('Companies House (free key)'):
            items.append(dict(destination='Companies House — company search (UK)', hosts=['api.company-information.service.gov.uk'], personal=False,
                              purpose='Find UK companies with this name', data=[dict(field='company name', value=name)]))
        items.append(dict(destination='GLEIF — LEI index (worldwide, companies with an LEI)', hosts=['api.gleif.org'], personal=False,
                          purpose='Find companies with this name, their country, registration number and LEI', data=[dict(field='company name', value=name)]))
        return items, 'Only the company name is sent. Nothing about owners or people is sent.'

    @staticmethod
    def _ubo_registry(svc, cid, params, st):
        plan = svc.ubo.registry_plan(int(params.get('check_id') or 0))
        if not plan:
            raise Invalid('Nothing is sent for this company: no register with an official API applies (use the manual registry link).')
        return [dict(destination=p['source'], hosts=p['hosts'], personal=False, purpose='Read the current owners recorded on the public register',
                     data=p['data']) for p in plan], 'Only the company identifier is sent. No owner’s name, date of birth or nationality is sent.'

    @staticmethod
    def _ubo_sanctions(svc, cid, params, st):
        from .screening import sanctions
        svc.ubo.get(int(params.get('check_id') or 0))
        hosts = _list_hosts()
        return [dict(destination=v['label'], hosts=hosts.get(k, []), personal=False, purpose='Download of the public list file only, if not already stored',
                     data=[]) for k, v in sanctions.LISTS.items()], 'Nothing about the owners leaves the server: every owner is compared with the official lists locally.'

    @staticmethod
    def _ubo_research(svc, cid, params, st):
        from .research import engine as research
        _, targets = svc.ubo.screening_targets(int(params.get('check_id') or 0), people_only=True)
        if not targets:
            raise Invalid('No people to research yet.')
        names = list(dict.fromkeys(n for _, p in targets for n in research.query_names(p['full_name'], [], True)))
        sources = [s for s in (params.get('sources') or st['research_sources']) if s in research.CATALOGUE]
        items = []
        for s in sources:
            if s in DOWNLOAD_ONLY:
                items.append(dict(destination=s, hosts=DOWNLOAD_ONLY[s], personal=False, purpose='Public feed downloaded and filtered on this server', data=[]))
            else:
                items.append(dict(destination=s, hosts=RESEARCH_HOSTS.get(s, ['(host not listed)']), personal=True, purpose=research.CATALOGUE[s][1],
                                  data=[dict(field='owner name', value=n) for n in names]))
        return items, 'Only the owners’ names are sent (people only, not companies). No date of birth, nationality, share or company detail is sent.'

    @staticmethod
    def _bulk(svc, cid, params, st):
        from .screening import sanctions
        hosts = _list_hosts()
        return [dict(destination=v['label'], hosts=hosts.get(k, []), personal=False, purpose='Download of the public list file only, if not already stored',
                     data=[]) for k, v in sanctions.LISTS.items()], 'The names in your file are compared locally; none is sent.'
