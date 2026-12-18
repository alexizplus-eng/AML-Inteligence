"""The seven requested authorities (FOREX-COMPLIANCE Phase 2) plus OFAC, with their verified publication channels.

Identity and remit were checked on each authority's own website on 12 December 2026. Channel addresses marked
verified='site' were read from the authority's own navigation or feed; 'search' means found via search results pointing at
the official domain but not yet opened by the application. Every integrated channel shows "not yet verified" until the
application itself has read it successfully on this computer. Registers that need a person to search are listed as
manual channels — they are never presented as integrated.
"""

AUTHORITIES = {
    'ofac': dict(name='Office of Foreign Assets Control', short='OFAC', jurisdiction='United States', website='https://ofac.treasury.gov',
                 remit='U.S. Treasury office administering and enforcing U.S. economic and trade sanctions.', aliases=['ofac'],
                 manual=[]),
    'cysec': dict(name='Cyprus Securities and Exchange Commission', short='CySEC', jurisdiction='Cyprus', website='https://www.cysec.gov.cy',
                  remit='Supervisor of the investment services market and transactions in securities in Cyprus, including Cyprus Investment Firms.',
                  aliases=['cysec', 'cyprus securities and exchange commission'],
                  manual=[dict(name='Register of regulated entities', url='https://www.cysec.gov.cy/en-GB/entities/'),
                          dict(name='Announcements (robots.txt allows search engines only)', url='https://www.cysec.gov.cy/en-GB/public-info/announcements/'),
                          dict(name='Circulars', url='https://www.cysec.gov.cy/en-GB/legislation/')]),
    'bvi_fsc': dict(name='British Virgin Islands Financial Services Commission', short='BVI FSC', jurisdiction='British Virgin Islands',
                    website='https://www.bvifsc.vg',
                    remit='The territory’s single regulatory authority for financial services business — regulating, supervising and inspecting financial services in and from within the BVI.',
                    aliases=['bvi fsc', 'bvifsc', 'financial services commission (bvi)', 'british virgin islands financial services commission'],
                    manual=[dict(name='Regulated entities', url='https://www.bvifsc.vg/regulated-entities'),
                            dict(name='Public statements (browser check)', url='https://www.bvifsc.vg/public-statements-2')]),
    'fsc_belize': dict(name='Financial Services Commission of Belize', short='FSC Belize', jurisdiction='Belize', website='https://www.belizefsc.org.bz',
                       remit='Statutory body under the Financial Services Commission Act, Act No. 8 of 2023, licensing and supervising financial services in Belize.',
                       aliases=['fsc belize', 'belize fsc', 'financial services commission of belize', 'ifsc belize'],
                       manual=[dict(name='Licensees and registers', url='https://www.belizefsc.org.bz/')]),
    'fsc_mauritius': dict(name='Financial Services Commission, Mauritius', short='FSC Mauritius', jurisdiction='Mauritius',
                          website='https://www.fscmauritius.org',
                          remit='Integrated regulator for the non-bank financial services sector and global business in Mauritius.',
                          aliases=['fsc mauritius', 'financial services commission mauritius', 'financial services commission, mauritius'],
                          manual=[dict(name='Online public register (OPR)', url='https://opr.fscmauritius.org/ords/opr/r/fsc-opr/fsc-online-public-register-opr'),
                                  dict(name='Communiqués', url='https://www.fscmauritius.org/media-corner/communiques-press-releases/'),
                                  dict(name='Circular letters', url='https://www.fscmauritius.org/regulatory-framework/circulars/'),
                                  dict(name='Enforcement actions', url='https://www.fscmauritius.org/enforcement/enforcement-actions/')]),
    'fsa_seychelles': dict(name='Financial Services Authority of Seychelles', short='FSA Seychelles', jurisdiction='Seychelles',
                           website='https://fsaseychelles.sc',
                           remit='Regulator of non-bank financial services in Seychelles (“Protecting the interest of the general public and market participants”).',
                           aliases=['fsa seychelles', 'financial services authority seychelles', 'financial services authority of seychelles', 'seychelles fsa'],
                           manual=[dict(name='Regulated entities', url='https://fsaseychelles.sc/regulated-entities')]),
    'cma_kenya': dict(name='Capital Markets Authority (Kenya)', short='CMA Kenya', jurisdiction='Kenya', website='https://www.cma.or.ke',
                      remit='Regulator of Kenya’s capital markets, including online foreign exchange brokers — protecting investors and market integrity.',
                      aliases=['cma kenya', 'capital markets authority', 'cma (kenya)'],
                      manual=[dict(name='List of licensees', url='https://licensees.cma.or.ke/')]),
    'fsca': dict(name='Financial Sector Conduct Authority', short='FSCA', jurisdiction='South Africa', website='https://www.fsca.co.za',
                 remit='Regulates and supervises the market conduct of financial institutions in South Africa.',
                 aliases=['fsca', 'financial sector conduct authority'],
                 manual=[dict(name='FSP / entity search', url='https://www.fsca.co.za/Entity-Persons-Search/?iframe_target=financial-services-providers'),
                         dict(name='Enforcement actions (list loads with JavaScript)', url='https://www.fsca.co.za/Enforcement-Actions'),
                         dict(name='Supervisory information — notices, conduct standards, guidance', url='https://www.fsca.co.za/Supervisory-Information')]),
    # First batch of further regulators with an official feed (2.0; each feed opened and read on 14 Dec 2026).
    'fca': dict(name='Financial Conduct Authority', short='FCA', jurisdiction='United Kingdom', website='https://www.fca.org.uk',
                remit='Conduct regulator for financial services firms and financial markets in the United Kingdom.', aliases=['fca', 'financial conduct authority'],
                manual=[dict(name='Warning list of unauthorised firms', url='https://www.fca.org.uk/consumers/warning-list-unauthorised-firms')]),
    'sec': dict(name='U.S. Securities and Exchange Commission', short='SEC', jurisdiction='United States', website='https://www.sec.gov',
                remit='U.S. federal regulator of securities markets, investment advisers and broker-dealers.', aliases=['sec', 'securities and exchange commission'],
                manual=[]),
    'ofsi': dict(name='Office of Financial Sanctions Implementation (HM Treasury)', short='OFSI', jurisdiction='United Kingdom',
                 website='https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation',
                 remit='Implements and enforces UK financial sanctions: general licences, guidance and monetary penalties.', aliases=['ofsi', 'office of financial sanctions implementation'],
                 manual=[]),
    'finma': dict(name='Swiss Financial Market Supervisory Authority', short='FINMA', jurisdiction='Switzerland', website='https://www.finma.ch',
                  remit='Independent supervisor of the Swiss financial market; also publishes Swiss sanctions notices for supervised institutions.',
                  aliases=['finma', 'swiss financial market supervisory authority'], manual=[]),
    # Sanctions authorities whose official consolidated lists are compared between downloads (2.0).
    'fatf': dict(name='Financial Action Task Force', short='FATF', jurisdiction='International', website='https://www.fatf-gafi.org',
                 remit='Intergovernmental standard-setter for anti-money laundering, counter-terrorist financing and counter-proliferation '
                       'financing; publishes the FATF Recommendations, guidance, and the lists of high-risk and monitored jurisdictions.',
                 aliases=['fatf', 'financial action task force', 'gafi'],
                 manual=[dict(name='FATF news', url='https://www.fatf-gafi.org/en/news.html')]),
    'un': dict(name='United Nations Security Council', short='UN', jurisdiction='International', website='https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list',
               remit='Security Council sanctions committees; the Consolidated List covers every UN sanctions regime.', aliases=['un', 'united nations', 'un security council'],
               manual=[dict(name='Security Council press releases (list amendments)', url='https://press.un.org/en/content/security-council')]),
    'eu': dict(name='European Union (Council of the EU / European Commission)', short='EU', jurisdiction='European Union',
               website='https://data.europa.eu/data/datasets/consolidated-list-of-persons-groups-and-entities-subject-to-eu-financial-sanctions?locale=en',
               remit='EU restrictive measures adopted by the Council; the European Commission publishes the consolidated financial sanctions list.',
               aliases=['eu', 'european union', 'council of the eu'], manual=[dict(name='EU Sanctions Map', url='https://www.sanctionsmap.eu/')]),
    'uk_fcdo': dict(name='UK Foreign, Commonwealth & Development Office (UK Sanctions List)', short='UK FCDO', jurisdiction='United Kingdom',
                    website='https://www.gov.uk/government/publications/the-uk-sanctions-list',
                    remit='Publishes the UK Sanctions List of designations under UK sanctions regulations.', aliases=['fcdo', 'uk sanctions list', 'ofsi'],
                    manual=[]),
}

DOC_TYPES = ['Final rule', 'Circular', 'Consultation', 'Guidance', 'Enforcement', 'Warning', 'Licence change', 'Sanctions list update',
             'General licence', 'Announcement']
BINDING = {
    'Final rule': 'Binding — final rule or legal instrument',
    'Circular': 'Supervisory communication — check whether it sets requirements',
    'Consultation': 'Proposal — not binding',
    'Guidance': 'Guidance — not binding unless it says so',
    'General licence': 'Authorisation — binding conditions',
    'Sanctions list update': 'Legal effect — list change',
    'Enforcement': 'Informational — not a rule',
    'Warning': 'Informational — not a rule',
    'Licence change': 'Informational — not a rule',
    'Announcement': 'Informational — not a rule',
}


def _html(id_, authority, name, url, hosts, doc_type, link, verified, interval=360, covers=None, note=''):
    return dict(id=id_, authority=authority, name=name, url=url, allowed_hosts=hosts, kind='html_list', section_doc_type=doc_type,
                link_pattern=link, verified=verified, default_interval=interval, covers=covers or [doc_type], coverage_note=note)


def _rss(id_, authority, name, url, hosts, verified, category_map, covers, interval=360, note=''):
    return dict(id=id_, authority=authority, name=name, url=url, allowed_hosts=hosts, kind='rss', category_map=category_map,
                verified=verified, default_interval=interval, covers=covers, coverage_note=note)


CY = ['www.cysec.gov.cy']
BVI = ['www.bvifsc.vg']
BZ = ['www.belizefsc.org.bz']
MU = ['www.fscmauritius.org']
SC = ['fsaseychelles.sc']
KE = ['www.cma.or.ke']
ZA = ['www.fsca.co.za']

# link_pattern: regular expression an item link must match (PDF documents or detail pages within the section).
REGULATOR_SOURCES = [
    _html('cysec_announcements', 'cysec', 'CySEC — Announcements', 'https://www.cysec.gov.cy/en-GB/public-info/announcements/', CY,
          'Announcement', r'(/en-GB/public-info/announcements/.+|GetFile\.aspx|\.pdf$)', 'search',
          covers=['Announcement', 'Enforcement', 'Licence change', 'Circular', 'Consultation'],
          note='Board decisions (fines, settlements), licence withdrawals and circular notices are published as announcements.'),
    _html('cysec_warnings', 'cysec', 'CySEC — Warnings', 'https://www.cysec.gov.cy/en-GB/investor-protection/warnings/cysec/', CY,
          'Warning', r'(/warnings/cysec/.+|GetFile\.aspx|\.pdf$)', 'search'),
    # BVI FSC (Drupal 7). Live-checked 12 Dec 2026 from the user's PC: /news/press-releases, /news/consultative-documents,
    # /news/industry-updates and /public-statements-2 answer with a Cloudflare browser check (not bypassed); /news/latest-news
    # lists press releases, industry circulars, consultative documents and legislation together and is readable.
    dict(_html('bvi_latest', 'bvi_fsc', 'BVI FSC — Latest news (press releases, industry circulars, consultations, legislation)',
               'https://www.bvifsc.vg/news/latest-news', BVI, 'Announcement',
               r'^/(?:news/(?:press-releases|industry-updates|consultative-documents)|library/(?:legislation|publications|guidance|alerts))/[^?#]+$',
               'pc', covers=['Announcement', 'Circular', 'Consultation', 'Final rule', 'Guidance']),
         scope=(r'class="view view-news-list-page', r'id="footer"|region-footer'),
         path_types=[(r'/news/industry-updates/', 'Circular'), (r'/news/consultative-documents/', 'Consultation'),
                     (r'/library/legislation/', 'Final rule'), (r'/library/guidance/', 'Guidance')]),
    dict(_html('bvi_enforcement', 'bvi_fsc', 'BVI FSC — Enforcement actions', 'https://www.bvifsc.vg/library/alerts/enforcement-actions', BVI,
               'Enforcement', r'^/node/\d+$', 'pc', covers=['Enforcement', 'Licence change']),
         scope=(r'class="views-table', r'</table>'), title_with_row=True),
    dict(_html('bvi_guidance', 'bvi_fsc', 'BVI FSC — Guidance', 'https://www.bvifsc.vg/library/guidance', BVI, 'Guidance',
               r'/sites/default/files/[^?#]+\.pdf$', 'pc', interval=1440),
         scope=(r'class="view view-library-publications', r'id="footer"|region-footer')),
    _html('bvi_statements', 'bvi_fsc', 'BVI FSC — Public statements (warnings)', 'https://www.bvifsc.vg/public-statements-2', BVI,
          'Warning', r'(/public-statement.+|/library/.+|\.pdf$)', 'site',
          note='This page answered with a Cloudflare browser check during the live check; it is shown as unavailable when that happens.'),
    _rss('belize_feed', 'fsc_belize', 'FSC Belize — Publications feed', 'https://www.belizefsc.org.bz/feed/', BZ, 'site',
         {'Warning Notice': 'Warning', 'Public Notice': 'Announcement', 'Guidelines': 'Guidance', 'Guidance': 'Guidance',
          'Consultation': 'Consultation', 'Consultation Paper': 'Consultation', 'Regulations': 'Final rule', 'Speech': 'Announcement',
          'Public Reports': 'Announcement', 'Press Release': 'Announcement', 'Enforcement': 'Enforcement'},
         ['Warning', 'Announcement', 'Guidance', 'Consultation', 'Licence change', 'Enforcement'],
         note='Official RSS 2.0 feed; each post carries the FSC’s own category (Warning Notice, Public Notice, Speech, Public Reports…).'),
    # FSC Mauritius. Live-checked 12 Dec 2026 from the user's PC: every page answered with an Imperva/Incapsula anti-bot block
    # ("Request unsuccessful. Incapsula incident ID") — shown as unavailable; manual links are listed for the authority.
    _html('mu_communiques', 'fsc_mauritius', 'FSC Mauritius — Communiqués', 'https://www.fscmauritius.org/media-corner/communiques-press-releases', MU,
          'Announcement', r'(/media-corner/communiques-press-releases/.+|/media/.+\.pdf$|\.pdf$)', 'site'),
    _html('mu_circulars', 'fsc_mauritius', 'FSC Mauritius — Circular letters', 'https://www.fscmauritius.org/regulatory-framework/circulars', MU,
          'Circular', r'(/regulatory-framework/circulars/.+|\.pdf$)', 'site'),
    _html('mu_consultation', 'fsc_mauritius', 'FSC Mauritius — Consultation papers', 'https://www.fscmauritius.org/media-corner/consultation', MU,
          'Consultation', r'(/media-corner/consultation/.+|\.pdf$)', 'site'),
    _html('mu_enforcement', 'fsc_mauritius', 'FSC Mauritius — Enforcement actions', 'https://www.fscmauritius.org/enforcement/enforcement-actions', MU,
          'Enforcement', r'(/enforcement/enforcement-actions/.+|\.pdf$)', 'site'),
    _html('mu_alerts', 'fsc_mauritius', 'FSC Mauritius — Investor alerts', 'https://www.fscmauritius.org/enforcement/investor-alerts', MU,
          'Warning', r'(/enforcement/investor-alerts/.+|\.pdf$)', 'site'),
    _html('mu_revoked', 'fsc_mauritius', 'FSC Mauritius — Revoked / suspended licences', 'https://www.fscmauritius.org/licensing-supervision/revokedsuspended-licences', MU,
          'Licence change', r'(/licensing-supervision/revokedsuspended-licences/.+|\.pdf$)', 'site'),
    # FSA Seychelles (Joomla). Live-checked 12 Dec 2026 from the user's PC; robots.txt allows reading.
    _html('sc_regulatory_updates', 'fsa_seychelles', 'FSA Seychelles — Regulatory updates', 'https://fsaseychelles.sc/media-corner/regulatory-updates', SC,
          'Announcement', r'(/media-corner/regulatory-updates/.+|/images/.+\.pdf$|\.pdf$)', 'pc', covers=['Announcement', 'Warning', 'Licence change', 'Enforcement'],
          note='Public notices, warnings, licence terminations and enforcement notices.'),
    dict(_html('sc_press', 'fsa_seychelles', 'FSA Seychelles — Press releases', 'https://fsaseychelles.sc/media-corner/press-releases', SC,
               'Announcement', r'^/news/press-releases/[^?#]+$', 'pc', covers=['Announcement', 'Enforcement']),
         scope=(r'id="sp-main-body"', r'id="sp-footer"|<footer')),
    dict(_html('sc_consultation', 'fsa_seychelles', 'FSA Seychelles — Industry consultation', 'https://fsaseychelles.sc/media-corner/white-papers-and-industry-comments/industry-consultation', SC,
               'Consultation', r'(/industry-consultation/.+|\.pdf$)', 'pc'), scope=(r'id="sp-main-body"', r'id="sp-footer"|<footer')),
    dict(_html('sc_circulars', 'fsa_seychelles', 'FSA Seychelles — Circulars and communiqués', 'https://fsaseychelles.sc/legal-framework/circulars', SC,
               'Circular', r'^/component/edocman/[^?#]+/download', 'pc', interval=1440,
               note='Document library grouped by year, oldest first; documents carry no individual date (shown as “not stated”).'),
         scope=(r'id="sp-main-body"', r'id="sp-footer"|<footer'), take='last', max_items=60),
    dict(_html('sc_guidelines', 'fsa_seychelles', 'FSA Seychelles — Guidelines', 'https://fsaseychelles.sc/legal-framework/guidelines', SC,
               'Guidance', r'^/component/edocman/[^?#]+/download', 'pc', interval=1440,
               note='Document library; documents carry no individual date (shown as “not stated”).'),
         scope=(r'id="sp-main-body"', r'id="sp-footer"|<footer'), take='last', max_items=60),
    _rss('ke_feed', 'cma_kenya', 'CMA Kenya — Press releases feed', 'https://www.cma.or.ke/feed/', KE, 'site',
         {'Press Release': 'Announcement', 'Public Notice': 'Announcement', 'Investor Alert': 'Warning', 'Enforcement': 'Enforcement'},
         ['Announcement', 'Licence change', 'Consultation', 'Enforcement'],
         note='Official RSS 2.0 feed of CMA news and press releases (licensing approvals appear here).'),
    # CMA Kenya (WordPress + WP File Download). Live-checked 12 Dec 2026; dates on file lists are day-month-year ("16-11-2026", "Date modified").
    dict(_html('ke_notices', 'cma_kenya', 'CMA Kenya — Public notices', 'https://www.cma.or.ke/public-notice/', KE, 'Announcement',
               r'^/download/\d+/[^?#]+', 'pc', covers=['Announcement', 'Warning', 'Licence change', 'Consultation'],
               note='File list; the date shown is the file date on the CMA page (“Date modified”).'),
         scope=(r'class="wpfd-container', r'</table>'), date_order='dmy'),
    dict(_html('ke_drafts', 'cma_kenya', 'CMA Kenya — Draft regulations and guidelines (consultation)', 'https://www.cma.or.ke/draft-regulations/', KE, 'Consultation',
               r'^/download/\d+/[^?#]+', 'pc', interval=1440, note='File list; the date shown is the file date on the CMA page.'),
         scope=(r'class="wpfd-container', r'</table>'), date_order='dmy'),
    # FSCA Power Pages loads its lists from public JSON when a section opens. Keep the page URLs for
    # manual checks and the old click-handler patterns for saved HTML from before the change.
    dict(_html('za_news', 'fsca', 'FSCA — Press releases (media releases, warnings, enforcement)', 'https://www.fsca.co.za/Latest-News/', ZA,
               'Announcement', '', 'pc', covers=['Announcement', 'Warning', 'Enforcement', 'Licence change'], interval=180,
               note='Latest media releases, warnings and alerts from the FSCA document list.'),
         fsca_entity='cr3ad_newses', fsca_id='cr3ad_newsid',
         item_regex=r'<tr data-Name="(?P<title>[^"]+)">\s*<tr onclick="window\.open\(\'(?P<href>/_api/cr3ad_newses\([0-9a-f-]+\)/cr3ad_document/\$value)\'',
         max_items=60),
    dict(_html('za_consultation', 'fsca', 'FSCA — Documents for consultation', 'https://www.fsca.co.za/Document-For-Consultation', ZA, 'Consultation',
               '', 'pc', interval=720, note='Grouped by year. The FSCA list does not give individual publication dates.'),
         fsca_entity='cr3ad_documentsofconsultationses', fsca_id='cr3ad_documentsofconsultationsid',
         item_regex=r'<tr data-Name="(?P<title>[^"]+)">\s*<tr onclick="window\.open\(\'(?P<href>/_api/cr3ad_documentsofconsultationses\([0-9a-f-]+\)/cr3ad_document/\$value)\'',
         max_items=150),
]

# ------------------------------------------------------------------ official aggregated sources (1.6.0)
# Where a regulator's own website refuses automated reading, the same publications are partly available from bodies the
# regulator reports to. These channels list every regulator they cover in `authorities`; each item carries its own regulator.
IO = ['www.iosco.org']
ES = ['registers.esma.europa.eu']
REGULATOR_SOURCES += [
    dict(id='iscan_warnings', authority='iscan', authorities=['cysec', 'bvi_fsc', 'fsc_belize', 'fsc_mauritius', 'fsa_seychelles', 'cma_kenya', 'fsca'],
         publisher='International Organization of Securities Commissions (IOSCO)', short='IOSCO I-SCAN', jurisdiction='International',
         name='IOSCO I-SCAN — warnings issued by our regulators', url='https://www.iosco.org/i-scan/sitemap.cfm', page_url='https://www.iosco.org/i-scan/', allowed_hosts=IO, kind='iscan',
         section_doc_type='Warning', verified='robots', default_interval=720, covers=['Warning'],
         coverage_note='Warnings that the seven regulators submit to IOSCO. Contribution is voluntary, so this is not a complete list. '
                       'Read from the I-SCAN sitemap and the individual warning pages, which iosco.org’s robots.txt allows; the filtered '
                       'listing and CSV export are disallowed there and are not used.'),
    dict(id='esma_sanctions_cy', authority='cysec', publisher='European Securities and Markets Authority (ESMA)', short='ESMA',
         name='ESMA sanctions register — sanctions published by CySEC', url='https://registers.esma.europa.eu/solr/esma_registers_sanctions/select', page_url='https://registers.esma.europa.eu/publication/searchSanction',
         allowed_hosts=ES, kind='esma_solr', core='sanctions', section_doc_type='Enforcement', verified='doc', default_interval=1440,
         covers=['Enforcement'], coverage_note='Administrative sanctions that CySEC reported to ESMA, read through ESMA’s documented machine-to-machine interface.'),
    dict(id='esma_withdrawals_cy', authority='cysec', publisher='European Securities and Markets Authority (ESMA)', short='ESMA',
         name='ESMA investment firms register — Cyprus authorisations withdrawn', url='https://registers.esma.europa.eu/solr/esma_registers_upreg/select', page_url='https://registers.esma.europa.eu/',
         allowed_hosts=ES, kind='esma_solr', core='upreg', section_doc_type='Licence change', verified='doc', default_interval=1440,
         covers=['Licence change'], coverage_note='Cyprus-authorised firms whose authorisation the register shows as withdrawn.'),
]
# A manual channel per regulator: files a person saved from the website (or received by email) and imported.
REGULATOR_SOURCES += [
    dict(id=f'manual_{k}', authority=k, name=f'{AUTHORITIES[k]["short"]} — Manual import (saved page, PDF or email)', url=AUTHORITIES[k]['website'],
         allowed_hosts=[], kind='manual', section_doc_type=None, verified='manual', default_interval=7 * 24 * 60,
         covers=['Announcement', 'Circular', 'Consultation', 'Guidance', 'Enforcement', 'Warning', 'Licence change'],
         coverage_note='Publications a person opened in their own browser and imported. Nothing is fetched automatically.')
    for k in ('cysec', 'bvi_fsc', 'fsc_belize', 'fsc_mauritius', 'fsa_seychelles', 'cma_kenya', 'fsca')
]


DOC_SUGGESTIONS = {
    'Final rule': ('A binding rule or legal instrument may change obligations for licensed entities.',
                   'Confirm applicability for each entity, map the changed obligations to procedures and owners, and record the effective date shown.'),
    'Circular': ('Circulars set out the supervisor’s expectations and often ask for action or confirmation.',
                 'Read the requested actions and any stated dates, confirm applicability, and assign an owner.'),
    'Consultation': ('Proposed rules may change future obligations; the consultation is the chance to comment.',
                     'Assess the likely impact, decide whether to respond before the closing date, and watch for the final rule.'),
    'Guidance': ('Guidance shows how the regulator reads its rules.', 'Compare with current procedures and record any gap.'),
    'Enforcement': ('Enforcement shows which control failures the regulator penalises.',
                    'Check whether our controls would have prevented the same failure; note any counterparties involved.'),
    'Warning': ('Unauthorised firms or clones can involve our brand, clients or counterparties.',
                'Check whether the named firm is a client, counterparty or affiliate, or uses our brand; tell marketing / fraud teams if so.'),
    'Licence change': ('A licence granted, suspended or withdrawn can affect counterparties, introducers or partners.',
                       'Check whether the firm is a counterparty, introducer or partner and update records.'),
    'Announcement': ('General update from the authority.', 'Read and close if no action is needed.'),
}


# ------------------------------------------------------------------ sanctions list changes (2.0)
# Worked out by comparing each official download of the consolidated list with the previous one (exact, by reference number).
def _listdiff(id_, authority, list_key, name, page):
    return dict(id=id_, authority=authority, name=name, url=page, page_url=page, allowed_hosts=[], kind='list_diff', list_key=list_key,
                section_doc_type='Sanctions list update', verified='list', default_interval=720, covers=['Sanctions list update'],
                coverage_note='Additions, removals and amendments, worked out by comparing each official download of the consolidated list '
                              'with the previous one (by reference number). The first download only sets the starting point.')


REGULATOR_SOURCES += [
    _listdiff('un_list_changes', 'un', 'UN', 'UN Security Council Consolidated List — additions, amendments, removals',
              'https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list'),
    _listdiff('eu_list_changes', 'eu', 'EU', 'EU consolidated financial sanctions list — additions, amendments, removals',
              'https://data.europa.eu/data/datasets/consolidated-list-of-persons-groups-and-entities-subject-to-eu-financial-sanctions?locale=en'),
    _listdiff('uk_list_changes', 'uk_fcdo', 'UK', 'UK Sanctions List — additions, amendments, removals',
              'https://www.gov.uk/government/publications/the-uk-sanctions-list'),
    _listdiff('ofac_sdn_changes', 'ofac', 'OFAC', 'OFAC SDN list — additions, amendments, removals (by entry)',
              'https://ofac.treasury.gov/sanctions-list-service'),
]


# First batch of further regulators: official RSS / Atom feeds (2.0). Each feed was opened and read on 14 December 2026;
# the application still shows "not yet verified" until it has read the feed itself on this computer (and obeys robots.txt).
REGULATOR_SOURCES += [
    _rss('fca_news', 'fca', 'FCA — News (press releases, statements, enforcement)', 'https://www.fca.org.uk/news/rss.xml', ['www.fca.org.uk'], 'site',
         {}, ['Announcement', 'Enforcement', 'Warning', 'Guidance', 'Consultation'], note='All FCA news items; the type is read from each title.'),
    _rss('sec_press', 'sec', 'SEC — Press releases', 'https://www.sec.gov/news/pressreleases.rss', ['www.sec.gov'], 'site',
         {}, ['Announcement', 'Enforcement', 'Final rule', 'Consultation'], note='SEC press releases, including enforcement actions and rule proposals.'),
    _rss('ofsi_activity', 'ofsi', 'OFSI — Activity on GOV.UK (notices, guidance, general licences, penalties)',
         'https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation.atom', ['www.gov.uk'], 'site',
         {}, ['Guidance', 'General licence', 'Enforcement', 'Announcement'], note='GOV.UK Atom feed of OFSI publications; titles start with the document type (Notice, Guidance…).'),
    _rss('finma_news', 'finma', 'FINMA — News', 'https://www.finma.ch/en/rss/news/', ['www.finma.ch'], 'site',
         {'Press release': 'Announcement', 'Financial sanction': 'Sanctions list update'}, ['Announcement', 'Guidance', 'Enforcement']),
    _rss('finma_sanctions', 'finma', 'FINMA — Sanctions notices', 'https://www.finma.ch/en/rss/sanktionen/', ['www.finma.ch'], 'site',
         {'Financial sanction': 'Sanctions list update', 'Press release': 'Announcement'}, ['Sanctions list update'],
         note='Swiss sanctions notices for supervised institutions; some notices are published in German.'),
]


# FATF (2.1). Both pages were opened on 14 December 2026: the lists are in the page HTML (no JavaScript needed) and
# robots.txt allows /en/ pages. The grey and black lists themselves are read by aml_intel.fatf (FATF Monitoring); these
# channels bring FATF guidance, reports and statements into Updates like any other authority.
FATF = ['www.fatf-gafi.org']
REGULATOR_SOURCES += [
    _html('fatf_publications', 'fatf', 'FATF — Publications (guidance, reports, mutual evaluations, standards)',
          'https://www.fatf-gafi.org/en/publications.html', FATF, 'Guidance',
          r'/en/publications/[A-Za-z0-9_-]+/[^?#]+\.html$', 'site', interval=1440,
          covers=['Guidance', 'Consultation', 'Announcement'],
          note='New FATF guidance, reports, mutual evaluation reports, consultations and changes to the FATF Recommendations. '
               'Checked once a day. The publication date shown is FATF’s; the date first seen is the date of the check.'),
    _html('fatf_jurisdictions', 'fatf', 'FATF — High-risk and other monitored jurisdictions (statements)',
          'https://www.fatf-gafi.org/en/topics/high-risk-and-other-monitored-jurisdictions.html', FATF, 'Announcement',
          r'/en/publications/High-risk-and-other-monitored-jurisdictions/[^?#]+\.html$', 'site', interval=1440,
          covers=['Announcement'], note='Grey-list (increased monitoring) and black-list (call for action) statements after each FATF plenary.'),
    dict(id='manual_fatf', authority='fatf', name='FATF — Manual import (saved page or PDF)', url='https://www.fatf-gafi.org/en/publications.html',
         allowed_hosts=[], kind='manual', section_doc_type=None, verified='manual', default_interval=7 * 24 * 60,
         covers=['Guidance', 'Consultation', 'Announcement'],
         coverage_note='FATF pages a person opened in their own browser and saved — used when fatf-gafi.org answers automated checks with a '
                       'browser check. Nothing is fetched automatically.'),
]
