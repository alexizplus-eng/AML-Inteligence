"""FSCA's public Power Pages document lists. No page scripts or supplied links are executed."""
import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import quote, urlencode, urljoin

from .enrich import parse_date


_GUID = re.compile(r'[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}', re.I)
_SAST = timezone(timedelta(hours=2))


def listing_url(src):
    """Request only metadata. Downloads still use the normal per-refresh document budget."""
    id_field = src['fsca_id']
    if src['id'] == 'za_news':
        query = {
            '$select': f'cr3ad_name,{id_field},cr3ad_publisheddate,cr3ad_category',
            '$orderby': 'cr3ad_publisheddate desc',
            '$filter': "cr3ad_category eq 'Media Releases' or cr3ad_category eq 'Warnings and Alerts'",
        }
    else:
        query = {
            '$select': f'{id_field},cr3ad_name,cr3ad_year,cr3ad_documentno',
            '$orderby': 'cr3ad_year desc,cr3ad_documentno desc',
        }
    query['$top'] = src['max_items']
    return urljoin(src['url'], '/_api/' + src['fsca_entity']) + '?' + urlencode(query, safe='$,', quote_via=quote)


def _published(stamp, title):
    if isinstance(stamp, str):
        try:
            dt = datetime.fromisoformat(stamp.replace('Z', '+00:00'))
            return (dt.astimezone(_SAST) if dt.tzinfo else dt).date().isoformat()
        except ValueError:
            pass
    return parse_date(title)


def parse_documents(text, src):
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ValueError('FSCA did not return a JSON document list.') from exc
    if not isinstance(payload, dict) or not isinstance(payload.get('value'), list):
        raise ValueError('Unexpected FSCA document list format.')

    items, seen = [], set()
    for row in payload['value']:
        if not isinstance(row, dict):
            continue
        guid, name = row.get(src['fsca_id']), row.get('cr3ad_name')
        if not isinstance(guid, str) or not _GUID.fullmatch(guid) or not isinstance(name, str):
            continue
        title = ' '.join(name.split())
        # Match the previous HTML reader's external ID so existing reviews survive the switch.
        path = f"/_api/{src['fsca_entity']}({guid.lower()})/cr3ad_document/$value"
        if not title or path in seen:
            continue
        seen.add(path)
        published = _published(row.get('cr3ad_publisheddate'), title) if src['id'] == 'za_news' else None
        items.append(dict(external_id=path, url=urljoin(src['url'], path), title=title[:300],
                          published=published, categories=[], summary=''))
        if len(items) >= src['max_items']:
            break
    if not items:
        raise ValueError('FSCA returned no valid documents. Check the official listing.')
    return items
