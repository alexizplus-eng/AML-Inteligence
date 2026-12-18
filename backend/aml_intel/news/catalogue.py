"""Source catalogue, category taxonomy, priority rules and review suggestions for regulatory news.

Every source here was verified against the publisher's own site on 12 December 2026 (see docs/PHASE0_ASSESSMENT.md).
Categories a source *covers* are documented per source; an item's categories are derived only from the publisher's own
category label and title/section wording — never guessed from outside knowledge.
"""
import re

# The brief's OFAC categories (Phase 1). Keys are stable identifiers stored with each item.
CATEGORIES = {
    'additions': 'Sanctions additions',
    'removals': 'Sanctions removals',
    'amendments': 'Sanctions amendments',
    'policy': 'Policy changes / regulations',
    'general_licences': 'General licences',
    'guidance': 'Guidance',
    'faqs': 'FAQs',
    'advisories': 'Advisories / alerts',
    'enforcement': 'Enforcement',
    'other': 'Other / miscellaneous',
}

SOURCES = {
    'ofac_recent_actions': dict(
        id='ofac_recent_actions', publisher='U.S. Treasury — Office of Foreign Assets Control (OFAC)',
        name='OFAC Recent Actions', url='https://ofac.treasury.gov/recent-actions', jurisdiction='United States',
        access='Public web page (HTML). OFAC retired its RSS feed on 31 January 2025, so the official listing page is read.',
        allowed_hosts=['ofac.treasury.gov'], default_interval=60, verified='2026-12-12',
        official_categories=['Sanctions List Updates', 'General Licenses', 'Regulations and Guidance', 'Enforcement Actions', 'Miscellaneous'],
        covers=['additions', 'removals', 'amendments', 'policy', 'general_licences', 'guidance', 'faqs', 'advisories', 'enforcement', 'other'],
        coverage_note='Every OFAC recent-actions notice. Each notice carries one official category; finer categories '
                      '(additions, removals, FAQs…) are read from the notice title and section headings.',
        kind='ofac_html', authority='ofac'),
    'federal_register_ofac': dict(
        id='federal_register_ofac', publisher='Office of the Federal Register (U.S. National Archives) — documents of OFAC',
        name='Federal Register — OFAC documents',
        url='https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=foreign-assets-control-office',
        jurisdiction='United States', access='Official documented JSON API (no key).',
        allowed_hosts=['www.federalregister.gov'], default_interval=360, verified='2026-12-12',
        official_categories=['Rule', 'Proposed Rule', 'Notice', 'Presidential Document'],
        covers=['policy', 'general_licences', 'additions', 'removals', 'amendments', 'other'],
        coverage_note='Legal publication of OFAC rules, regulations, general licences issued as rules and sanctions-action '
                      'notices. Usually appears after the OFAC website. Effective dates are shown only when the document states them.',
        kind='fedreg_api', authority='ofac'),
}

def _regulator_sources():
    from .authorities import AUTHORITIES, REGULATOR_SOURCES
    out = {}
    for r in REGULATOR_SOURCES:
        a = AUTHORITIES.get(r['authority']) or dict(name=r.get('publisher'), jurisdiction=r.get('jurisdiction'))
        access = {'rss': 'Official RSS feed (publisher’s own categories).',
                  'iscan': 'IOSCO I-SCAN sitemap and individual warning pages (both allowed by iosco.org’s robots.txt); new warnings only.',
                  'esma_solr': 'ESMA Registers machine-to-machine interface (documented Solr queries, JSON).',
                  'manual': 'Manual import — files a person saved from the official website or received by email.',
                  'list_diff': 'Official consolidated list file (the same download used for screening), compared with the previous download.',
                  'feed': 'Official RSS / Atom feed added in Settings.'}.get(
            r['kind'], 'Public web page (HTML listing) read for links and dates; documents opened for dates when needed.')
        out[r['id']] = dict(r, publisher=r.get('publisher') or a['name'], jurisdiction=r.get('jurisdiction') or a['jurisdiction'], access=access,
                            official_categories=list(r.get('category_map', {})) or [r.get('section_doc_type')],
                            verified_how={'site': 'authority’s own website', 'pc': 'live page captured on this PC (12 Dec 2026)',
                                          'robots': 'iosco.org robots.txt and I-SCAN pages checked (12 Dec 2026)',
                                          'doc': 'ESMA’s published interface documentation (helpApp)',
                                          'manual': 'files you import', 'list': 'the official list file itself',
                                          'admin': 'added and tested by an administrator on this computer'}.get(r['verified'], 'search results pointing at the official domain'),
                            verified='2026-12-12')
        if r.get('fsca_entity'):
            out[r['id']].update(access='Public FSCA document list (JSON). Documents are opened for details when needed.',
                                verified_how='FSCA public document list checked in a browser', verified='2026-12-16')
    return out


SOURCES.update(_regulator_sources())

PRIORITIES = ['Critical', 'High', 'Medium', 'Informational']
PRIORITY_MEANING = {
    'Critical': 'Immediate review',
    'High': 'Material action potentially required',
    'Medium': 'Assessment or monitoring',
    'Informational': 'General awareness',
}

_TITLE_RULES = [
    ('removals', r'\b(removal|removals|delisting|deletion|deletions)\b'),
    ('amendments', r'\b(designations? updates?|update|updates|amended|amendment|correction|revised)\b'),
    ('additions', r'\b(designation|designations|identification|identifications)\b'),
    ('general_licences', r'\bgeneral licen[cs]es?\b'),
    ('faqs', r'\b(frequently asked questions?|faqs?)\b'),
    ('advisories', r'\b(advisory|advisories|alert|alerts|tri-seal|notice to)\b'),
    ('guidance', r'\b(guidance|guide|interpretive)\b'),
    ('policy', r'\b(regulations?|rule|final rule|interim final rule|executive order|determination|directive|policy)\b'),
    ('enforcement', r'\b(settlement|civil (monetary )?penalt|finding of violation|enforcement|penalty)\b'),
]
_OFFICIAL = {
    'Sanctions List Updates': [], 'General Licenses': ['general_licences'], 'Regulations and Guidance': [],
    'Enforcement Actions': ['enforcement'], 'Miscellaneous': [],
}


def classify(title, official_category='', section_headings=()):
    """Return a sorted list of category keys from the publisher's category, the title and section headings only."""
    text = ' '.join([title or '', *section_headings]).lower()
    cats = set(_OFFICIAL.get(official_category or '', []))
    for key, pat in _TITLE_RULES:
        if re.search(pat, text):
            cats.add(key)
    if 'removals' in cats or 'amendments' in cats:
        # "Designation Removals" / "Designations Updates" alone are not additions.
        if not re.search(r'\b(designations?|identifications?)\b(?! (removals?|updates?))', (title or '').lower()) and \
                not any('added' in h.lower() for h in section_headings):
            cats.discard('additions')
    if any(re.search(r'added to|placed on', h.lower()) for h in section_headings):
        cats.add('additions')
    if any(re.search(r'delet|removed', h.lower()) for h in section_headings):
        cats.add('removals')
    if any(re.search(r'updated|changes? to', h.lower()) and 'none' not in h.lower() for h in section_headings):
        cats.add('amendments')
    if official_category == 'Regulations and Guidance' and not cats & {'policy', 'guidance', 'faqs', 'advisories'}:
        cats.add('guidance')
    if not cats:
        cats.add('other')
    order = list(CATEGORIES)
    return sorted(cats, key=order.index)


# Priority rules — visible, editable later (Phase 2). The first matching rule wins.
PRIORITY_RULES = [
    ('High', 'additions', 'New names on a sanctions list: customers or counterparties could now match.'),
    ('High', 'policy', 'A regulation, rule, executive order or determination may change what is permitted.'),
    ('High', 'removals', 'Names removed from a sanctions list: existing restrictions may need to be lifted or reviewed.'),
    ('High', 'amendments', 'Existing sanctions entries changed: names, identifiers or programmes may differ from your records.'),
    ('Medium', 'general_licences', 'A general licence authorises or changes permitted activity — check whether it affects open restrictions.'),
    ('Medium', 'advisories', 'An advisory or alert describes risks or typologies to assess.'),
    ('Medium', 'enforcement', 'An enforcement action shows how OFAC applies the rules — useful for control testing.'),
    ('Medium', 'guidance', 'Guidance clarifies expectations — assess whether procedures need updating.'),
    ('Medium', 'faqs', 'New or amended FAQs clarify how rules apply.'),
    ('Informational', 'other', 'General update with no category that normally requires action.'),
]


def priority_for(categories):
    for prio, cat, why in PRIORITY_RULES:
        if cat in categories:
            return prio, f'Rule “{CATEGORIES[cat]}” → {prio} ({PRIORITY_MEANING[prio]}). {why}'
    return 'Informational', 'No priority rule matched → Informational.'


_WHY = {
    'additions': 'New entries can create true matches among customers, directors, shareholders or payment counterparties.',
    'removals': 'Removed entries can release previously blocked relationships; existing alerts may become false.',
    'amendments': 'Changed names, aliases or identifiers can create new matches or clear old ones.',
    'policy': 'A rule change can alter prohibited activities, reporting duties or licensing conditions.',
    'general_licences': 'A general licence can permit activity that would otherwise be prohibited — usually with conditions and an expiry.',
    'guidance': 'Guidance sets out OFAC’s expectations for compliance programmes.',
    'faqs': 'FAQs explain how OFAC interprets its rules in practice.',
    'advisories': 'Advisories describe evasion typologies and red flags relevant to monitoring.',
    'enforcement': 'Enforcement cases show control failures OFAC penalises — compare them with our controls.',
    'other': 'May be relevant for awareness only.',
}
_ACTION = {
    'additions': 'Confirm the sanctions lists in Sanctions Screening were refreshed after this notice, then run the monitoring rescreen. Record the outcome here. (This news item does not change any screening result by itself.)',
    'removals': 'Check open alerts and restrictions linked to the removed entries; close or update them through the normal screening workflow.',
    'amendments': 'Refresh the lists and rescreen; review alerts for the amended entries.',
    'policy': 'Assess applicability to each licensed entity and update procedures if needed. Owner to propose an assessment for review.',
    'general_licences': 'Check conditions and expiry date; note any customers or transactions relying on it.',
    'guidance': 'Compare with current procedures and record any gap.',
    'faqs': 'Read the FAQ changes and update internal guidance if they affect our interpretation.',
    'advisories': 'Share with the monitoring team; assess whether red flags or scenarios need updating.',
    'enforcement': 'Summarise the control failure and check whether our controls would have prevented it.',
    'other': 'Read and close if no action is needed.',
}


def suggestions(categories):
    return dict(
        label='Application suggestion — not an approved assessment. The reviewer owns applicability and sign-off.',
        why=[_WHY[c] for c in categories if c in _WHY],
        actions=[_ACTION[c] for c in categories if c in _ACTION],
    )
