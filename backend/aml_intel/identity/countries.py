"""Country normalisation: ISO codes, common names and demonyms -> ISO 3166-1 alpha-2.

Unknown values are returned folded and unchanged so they can still be compared textually.
"""
import re
from .normalize import normalize_name

_DATA = """AF|AFG|Afghanistan|afghan
AL|ALB|Albania|albanian
DZ|DZA|Algeria|algerian
AD|AND|Andorra|andorran
AO|AGO|Angola|angolan
AG|ATG|Antigua and Barbuda|antiguan
AR|ARG|Argentina|argentine,argentinian
AM|ARM|Armenia|armenian
AU|AUS|Australia|australian
AT|AUT|Austria|austrian
AZ|AZE|Azerbaijan|azerbaijani,azeri
BS|BHS|Bahamas|bahamian,the bahamas
BH|BHR|Bahrain|bahraini
BD|BGD|Bangladesh|bangladeshi
BB|BRB|Barbados|barbadian
BY|BLR|Belarus|belarusian,byelorussia
BE|BEL|Belgium|belgian
BZ|BLZ|Belize|belizean
BJ|BEN|Benin|beninese
BT|BTN|Bhutan|bhutanese
BO|BOL|Bolivia|bolivian
BA|BIH|Bosnia and Herzegovina|bosnian,bosnia
BW|BWA|Botswana|motswana,batswana
BR|BRA|Brazil|brazilian
BN|BRN|Brunei|bruneian,brunei darussalam
BG|BGR|Bulgaria|bulgarian
BF|BFA|Burkina Faso|burkinabe
BI|BDI|Burundi|burundian
KH|KHM|Cambodia|cambodian
CM|CMR|Cameroon|cameroonian
CA|CAN|Canada|canadian
CV|CPV|Cabo Verde|cape verde,cape verdean
CF|CAF|Central African Republic|central african
TD|TCD|Chad|chadian
CL|CHL|Chile|chilean
CN|CHN|China|chinese,peoples republic of china,prc
CO|COL|Colombia|colombian
KM|COM|Comoros|comoran,comorian
CG|COG|Congo|congolese,republic of the congo
CD|COD|Democratic Republic of the Congo|drc,congo kinshasa,dr congo
CR|CRI|Costa Rica|costa rican
CI|CIV|Cote d'Ivoire|ivorian,ivory coast,cote divoire
HR|HRV|Croatia|croatian
CU|CUB|Cuba|cuban
CY|CYP|Cyprus|cypriot
CZ|CZE|Czechia|czech,czech republic
DK|DNK|Denmark|danish
DJ|DJI|Djibouti|djiboutian
DM|DMA|Dominica|dominican (dominica)
DO|DOM|Dominican Republic|dominican
EC|ECU|Ecuador|ecuadorian
EG|EGY|Egypt|egyptian
SV|SLV|El Salvador|salvadoran
GQ|GNQ|Equatorial Guinea|equatoguinean
ER|ERI|Eritrea|eritrean
EE|EST|Estonia|estonian
SZ|SWZ|Eswatini|swazi,swaziland
ET|ETH|Ethiopia|ethiopian
FJ|FJI|Fiji|fijian
FI|FIN|Finland|finnish
FR|FRA|France|french
GA|GAB|Gabon|gabonese
GM|GMB|Gambia|gambian,the gambia
GE|GEO|Georgia|georgian
DE|DEU|Germany|german
GH|GHA|Ghana|ghanaian
GR|GRC|Greece|greek,hellenic,hellas,ellada
GD|GRD|Grenada|grenadian
GT|GTM|Guatemala|guatemalan
GN|GIN|Guinea|guinean
GW|GNB|Guinea-Bissau|bissau-guinean
GY|GUY|Guyana|guyanese
HT|HTI|Haiti|haitian
HN|HND|Honduras|honduran
HK|HKG|Hong Kong|hong konger
HU|HUN|Hungary|hungarian
IS|ISL|Iceland|icelandic
IN|IND|India|indian
ID|IDN|Indonesia|indonesian
IR|IRN|Iran|iranian,islamic republic of iran,persia
IQ|IRQ|Iraq|iraqi
IE|IRL|Ireland|irish
IL|ISR|Israel|israeli
IT|ITA|Italy|italian
JM|JAM|Jamaica|jamaican
JP|JPN|Japan|japanese
JO|JOR|Jordan|jordanian
KZ|KAZ|Kazakhstan|kazakh,kazakhstani
KE|KEN|Kenya|kenyan
KI|KIR|Kiribati|i-kiribati
KP|PRK|North Korea|north korean,democratic peoples republic of korea,dprk
KR|KOR|South Korea|south korean,republic of korea,korea
XK|XKX|Kosovo|kosovar
KW|KWT|Kuwait|kuwaiti
KG|KGZ|Kyrgyzstan|kyrgyz
LA|LAO|Laos|lao,laotian
LV|LVA|Latvia|latvian
LB|LBN|Lebanon|lebanese
LS|LSO|Lesotho|basotho
LR|LBR|Liberia|liberian
LY|LBY|Libya|libyan
LI|LIE|Liechtenstein|liechtensteiner
LT|LTU|Lithuania|lithuanian
LU|LUX|Luxembourg|luxembourgish,luxembourger
MO|MAC|Macao|macanese,macau
MG|MDG|Madagascar|malagasy
MW|MWI|Malawi|malawian
MY|MYS|Malaysia|malaysian
MV|MDV|Maldives|maldivian
ML|MLI|Mali|malian
MT|MLT|Malta|maltese
MH|MHL|Marshall Islands|marshallese
MR|MRT|Mauritania|mauritanian
MU|MUS|Mauritius|mauritian
MX|MEX|Mexico|mexican
FM|FSM|Micronesia|micronesian
MD|MDA|Moldova|moldovan
MC|MCO|Monaco|monegasque
MN|MNG|Mongolia|mongolian
ME|MNE|Montenegro|montenegrin
MA|MAR|Morocco|moroccan
MZ|MOZ|Mozambique|mozambican
MM|MMR|Myanmar|burmese,burma
NA|NAM|Namibia|namibian
NR|NRU|Nauru|nauruan
NP|NPL|Nepal|nepalese,nepali
NL|NLD|Netherlands|dutch,holland,the netherlands
NZ|NZL|New Zealand|new zealander,kiwi
NI|NIC|Nicaragua|nicaraguan
NE|NER|Niger|nigerien
NG|NGA|Nigeria|nigerian
MK|MKD|North Macedonia|macedonian,macedonia
NO|NOR|Norway|norwegian
OM|OMN|Oman|omani
PK|PAK|Pakistan|pakistani
PW|PLW|Palau|palauan
PS|PSE|Palestine|palestinian
PA|PAN|Panama|panamanian
PG|PNG|Papua New Guinea|papua new guinean
PY|PRY|Paraguay|paraguayan
PE|PER|Peru|peruvian
PH|PHL|Philippines|filipino,philippine
PL|POL|Poland|polish
PT|PRT|Portugal|portuguese
QA|QAT|Qatar|qatari
RO|ROU|Romania|romanian
RU|RUS|Russia|russian,russian federation
RW|RWA|Rwanda|rwandan
KN|KNA|Saint Kitts and Nevis|kittitian
LC|LCA|Saint Lucia|saint lucian
VC|VCT|Saint Vincent and the Grenadines|vincentian
WS|WSM|Samoa|samoan
SM|SMR|San Marino|sammarinese
ST|STP|Sao Tome and Principe|santomean
SA|SAU|Saudi Arabia|saudi,saudi arabian
SN|SEN|Senegal|senegalese
RS|SRB|Serbia|serbian
SC|SYC|Seychelles|seychellois
SL|SLE|Sierra Leone|sierra leonean
SG|SGP|Singapore|singaporean
SK|SVK|Slovakia|slovak
SI|SVN|Slovenia|slovenian,slovene
SB|SLB|Solomon Islands|solomon islander
SO|SOM|Somalia|somali
ZA|ZAF|South Africa|south african
SS|SSD|South Sudan|south sudanese
ES|ESP|Spain|spanish
LK|LKA|Sri Lanka|sri lankan
SD|SDN|Sudan|sudanese
SR|SUR|Suriname|surinamese
SE|SWE|Sweden|swedish
CH|CHE|Switzerland|swiss
SY|SYR|Syria|syrian,syrian arab republic
TW|TWN|Taiwan|taiwanese
TJ|TJK|Tajikistan|tajik
TZ|TZA|Tanzania|tanzanian
TH|THA|Thailand|thai
TL|TLS|Timor-Leste|timorese,east timor
TG|TGO|Togo|togolese
TO|TON|Tonga|tongan
TT|TTO|Trinidad and Tobago|trinidadian,tobagonian
TN|TUN|Tunisia|tunisian
TR|TUR|Turkey|turkish,turkiye
TM|TKM|Turkmenistan|turkmen
TV|TUV|Tuvalu|tuvaluan
UG|UGA|Uganda|ugandan
UA|UKR|Ukraine|ukrainian
AE|ARE|United Arab Emirates|emirati,uae
GB|GBR|United Kingdom|british,uk,great britain,england,scotland,wales,northern ireland,english,scottish,welsh
US|USA|United States|american,us,united states of america,u s a
UY|URY|Uruguay|uruguayan
UZ|UZB|Uzbekistan|uzbek
VU|VUT|Vanuatu|ni-vanuatu
VA|VAT|Holy See|vatican
VE|VEN|Venezuela|venezuelan
VN|VNM|Vietnam|vietnamese,viet nam
YE|YEM|Yemen|yemeni
ZM|ZMB|Zambia|zambian
ZW|ZWE|Zimbabwe|zimbabwean
VG|VGB|British Virgin Islands|bvi
KY|CYM|Cayman Islands|caymanian
GI|GIB|Gibraltar|gibraltarian
JE|JEY|Jersey|
GG|GGY|Guernsey|
IM|IMN|Isle of Man|manx"""

LOOKUP = {}
NAMES = {}
for _line in _DATA.splitlines():
    _iso2, _iso3, _name, _aliases = (_line.split('|') + [''])[:4]
    NAMES[_iso2] = _name
    for _key in [_iso2, _iso3, _name, *_aliases.split(',')]:
        _k = normalize_name(_key)
        if _k:
            LOOKUP.setdefault(_k, _iso2)


def to_code(value):
    """Return ISO alpha-2 code or None if not recognised."""
    k = normalize_name(value)
    if not k:
        return None
    if k in LOOKUP:
        return LOOKUP[k]
    # Common prefixes such as "republic of cyprus"
    for prefix in ('republic of ', 'kingdom of ', 'state of ', 'the '):
        if k.startswith(prefix) and k[len(prefix):] in LOOKUP:
            return LOOKUP[k[len(prefix):]]
    return None


def canonical(value):
    """Return ISO code when known, otherwise the normalised text."""
    return to_code(value) or normalize_name(value)


def display(value):
    code = to_code(value)
    return f'{NAMES[code]} ({code})' if code else str(value)


_EVENT = re.compile(
    r'^(?:(?:incident|offen[cs]e|event|crime)\s+(?:country|location)|'
    r'country of (?:the )?(?:incident|offen[cs]e|event|crime))\s*:\s*(.{1,120})$', re.I)
_KEEP = re.compile(
    r'\b(?:peps?|politically exposed|senior political|public official|money laundering|'
    r'bribery|corruption|trafficking|organi[sz]ed crime|extremis\w*|designation|designated|'
    r'κυρωσ\w*|τρομοκρα\w*)\b',re.I)


def _parts(value):
    """Keep unknown components. A partly decoded list must never look disjoint."""
    for v in (value if isinstance(value,(list,tuple)) else [value]):
        v=str(v or '').strip()
        if not v:
            continue
        parts=[v] if to_code(v) else re.split(r'[;|,\n/]+',v)
        for item in parts:
            item=item.strip()
            if not item:
                continue
            # Providers may give both the country and its ISO code in brackets.
            m=re.fullmatch(r'(.+?)\s*\(([A-Za-z]{2,3})\)',item)
            if m and to_code(m[1]) and to_code(m[1])==to_code(m[2]):
                item=m[1]
            yield None if item.casefold() in ('na','n/a','n.a.','unknown','none') else to_code(item)


def _country_list(codes):
    return ', '.join(sorted(NAMES[c] for c in codes if c))


def country_view(profile,k,x,lines):
    """A display order, deliberately independent of scoring, decisions and approval."""
    customer=set()
    person=profile.get('subject_type')!='corporate'
    keys=('nationalities','residence_country') if person else ('jurisdiction','residence_country')
    for key in keys:
        customer.update(_parts(profile.get(key)))
    primary=customer-{None}
    if not primary:
        return dict(route='off',status='unknown',customer='',summary='',sources=[])

    # Birth and incident countries are supplemental connections. Never infer
    # citizenship or residence from a city, a surname or an article's publisher.
    links=primary.copy()
    if person:
        for key in ('birth_country','place_of_birth'):
            links.update(c for c in _parts(profile.get(key)) if c)
    codes=set()
    sources=[]
    def add(label,value,page,supplement=False):
        found=set(_parts(value))
        if supplement and not found-{None}:
            return
        codes.update(found)
        if found:
            source=dict(label=label,value=str(value)[:180],page=page)
            if source not in sources:
                sources.append(source)
    attrs=k.get('attributes',{})
    for key,label in (('nationality','Citizenship'),('residence','Country / location'),
                      ('address_country','Address country'),('jurisdiction','Jurisdiction'),
                      ('birth_country','Birth country'),('place_of_birth','Birthplace'),
                      ('incident_country','Incident country'),('event_country','Event country')):
        for v in attrs.get(key,[]):
            add(label,v['value'],v.get('page'),key in ('birth_country','place_of_birth'))
    for line in lines:
        m=_EVENT.fullmatch(line.get('text','').strip())
        if m:
            add('Event location',m[1],line.get('page'))

    known=codes-{None}
    shared=links & known
    primary_source=any(s['label'] not in ('Birth country','Birthplace') for s in sources)
    status=('same' if shared else 'unknown' if None in customer or None in codes or not known or not primary_source else 'different')
    customer_text=_country_list(links)
    if shared:
        summary='Shared country · '+_country_list(shared)
    elif status=='unknown':
        summary='Country unclear · '+(_country_list(known) or 'No reliable country in the record')
        if None in customer:
            summary+=' · Check the customer country fields'
    else:
        summary='Different countries · Customer '+customer_text+' / Report '+_country_list(known)
    risk=' '.join([str(k.get('provider_classification') or ''),*(line.get('text','') for line in lines),
                   *(str(v['value']) for field in ('risk_category','reason_listed','occupation','notes','associations')
                     for v in attrs.get(field,[]))])
    if x['focus']['priority']:
        keep='Priority alert in any country'
    elif x['strong'] or x['partials'] or x['additional'] or x['code'] in ('potential','positive'):
        keep='Supporting identity evidence'
    elif (x['age_concern'] or _KEEP.search(risk) or x.get('senior') or
          x.get('context',{}).get('office_date')):
        keep='Role, date or risk alert'
    elif (k.get('warnings') or k.get('decision') or k.get('draft') or k.get('finding_count') or
          k.get('links') or k['triage'].get('check_boundary') or k.get('history') or k.get('parent_ids')):
        keep='Review in progress or evidence needs verification'
    else:
        keep=''
    if keep and status!='same':
        summary+=' · '+keep
    return dict(status=status,route='main' if keep or shared else 'other' if status=='different' else 'unclear',
                customer=customer_text,summary=summary,sources=sources)
