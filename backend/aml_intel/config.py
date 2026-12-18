"""Application paths and constants."""
import os
import sys
from pathlib import Path

VERSION = '2.5.1'
APP_NAME = 'AML Intelligence'
SUBTITLE = 'Screening and case review'
ORGANISATION = 'XM — Anti-Money Laundering'
SIGNATURE = 'made by AML (Alexander W. Boyiadji)'

MAX_PDF_BYTES = 40 * 1024 * 1024
MAX_PDF_PAGES = 500
MAX_OCR_PAGES = 40
PDF_TIMEOUT_SECONDS = 180


def data_dir() -> Path:
    override = os.environ.get('AML_DATA_DIR')
    if override:
        p = Path(override)
    elif sys.platform == 'win32':
        p = Path(os.environ.get('LOCALAPPDATA', Path.home() / 'AppData' / 'Local')) / 'AML_Intelligence'
    else:
        p = Path.home() / '.aml_intelligence'
    p.mkdir(parents=True, exist_ok=True)
    for sub in ('documents', 'lists', 'backups', 'exports', 'logs'):
        (p / sub).mkdir(exist_ok=True)
    return p


def resource_dir() -> Path:
    """Folder that holds bundled resources (web UI, samples) — works for source and PyInstaller builds."""
    base = getattr(sys, '_MEIPASS', None)
    return Path(base) / 'aml_intel' if base else Path(__file__).resolve().parent
