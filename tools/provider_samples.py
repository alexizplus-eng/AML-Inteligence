"""Fictional replicas of the Bridger Insight XG, World-Check and WorldCompliance report layouts.

Same structure and column positions as real exports, but every name, number, date, event and link is invented
(example.com / example.org). Used by the tests and as demonstration samples — real reports must never be
committed to the project.
"""
import io

PERSON = dict(name='Farid Hakim Bin Example Rahman', listed='Farid Hakim Example Rahman', dob_dmy='14-06-1991', dob_text='14 Jun 1991',
              dob_us='6/14/1991', nric='T9100000Z', account='900000001', alert='10000000001', entity='99000001', wc_uid='e_tr_wci_9900001')


def _canvas():
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    return buf, canvas.Canvas(buf, pagesize=letter)


def _page(c, items, footer=None):
    for x, y, text, size in items:
        c.setFont('Helvetica-Bold' if size > 11 else 'Helvetica', size)
        c.drawString(x, y, text)
    if footer:
        c.setFont('Helvetica', 7)
        c.drawString(200, 20, footer)
    c.showPage()


def bridger(p=PERSON):
    buf, c = _canvas()
    head = [(24, 765, 'Result Summary Report', 12), (24, 711, 'XM', 12), (420, 711, 'Created By: Example Analyst', 8), (430, 730, 'Wednesday, December 9, 2026', 8),
            (178, 762, 'Bridger Insight® XG', 10)]
    _page(c, head + [
        (27, 680, f"{p['name']} Alert ID: {p['alert']}", 10), (27, 665, 'Current Status None', 8), (27, 653, 'Assigned to Compliance Officer', 8),
        (27, 641, f"Account ID {p['account']} Alert State Open", 8), (27, 629, 'Current Address Singapore SSN', 8),
        (27, 617, f"Division XMBZ DOB {p['dob_dmy']}", 8), (27, 590, 'Screening List', 10), (27, 578, 'Summary', 10),
        (27, 560, 'Score Disp Entity Name Best Match File Source Date', 8), (27, 545, f"100 {p['listed']} WorldCompliance - Full 1/15/2026", 8)],
        'Copyright © 2026 Fictional sample of a LexisNexis Bridger layout. Page 1 of 3')
    _page(c, head + [
        (27, 680, f"Name: {p['name']} Alert ID: {p['alert']}", 10), (27, 660, 'Identification', 9), (27, 648, 'Type Number', 8),
        (27, 636, f"Account {p['account']}", 8), (27, 624, f"National {p['nric']}", 8), (27, 600, 'Additional Information', 9),
        (27, 588, f"DOB {p['dob_dmy']}", 8)], 'Copyright © 2026 Fictional sample. Page 2 of 3')
    _page(c, [(394, 765, 'Screening List Report', 12), (515, 744, '1 Record', 9), (178, 762, 'Bridger Insight® XG', 10),
              (27, 678, 'Name:', 8), (91, 675, p['name'], 8), (27, 633, f"DOB: {p['dob_dmy']}", 8), (27, 600, f"Account ID: {p['account']}", 8),
              (27, 585, 'Address: Singapore', 8),
              (27, 570, 'Comments Source: Website || Offense: Convicted of cheating (fictional) - May 02, 2025. || Category: Adverse Media |', 7),
              (27, 561, 'Subcategory: Fraud || Last updated: 2026-01-15 || Profile Notes: According to example.com; May 02, 2025: a fictional', 7),
              (27, 552, 'courier named in this sample was convicted of cheating. This text is invented for software testing.', 7),
              (29, 540, f"1. {p['listed']} Score: 100 - WorldCompliance® - Full", 9),
              (389, 516, 'Match Summary', 9), (26, 501, 'Source Date: 1/15/2026', 8), (342, 501, 'Input Information', 8), (461, 501, 'Source Information', 8),
              (27, 486, 'Entity Type: Individual', 8), (297, 486, 'Name', 8), (342, 486, ' '.join(p['name'].split()[:3]), 8), (461, 486, ' '.join(p['listed'].split()[:2]), 8),
              (342, 476, ' '.join(p['name'].split()[3:]), 8), (461, 476, ' '.join(p['listed'].split()[2:]), 8),
              (27, 474, 'Gender: Male', 8), (297, 460, 'DOB', 8), (342, 460, p['dob_us'], 8), (461, 460, '1991', 8),
              (27, 440, 'Reason Listed: Adverse Media:Fraud', 8), (27, 428, f"Number: {p['entity']}", 8), (27, 416, 'Entity Date: 6/3/2025', 8),
              (27, 400, 'IDs', 9), (27, 388, f"Proprietary UID: {p['entity']}", 8), (27, 372, 'Addresses', 9), (27, 360, 'Country: Singapore', 8),
              (27, 344, 'Additional Information', 9), (27, 332, 'Date of Birth: 1991/00/00', 8), (27, 320, 'Date of Birth: 1992/00/00', 8),
              (27, 304, 'https://www.example.com/fictional-news/courier-convicted-of-cheating', 7)],
          'Copyright © 2026 Fictional sample. Page 3 of 3')
    c.save()
    return buf.getvalue()


def worldcheck(p=PERSON):
    buf, c = _canvas()
    _page(c, [(510, 732, 'Confidential', 9), (50, 714, 'WORLD-CHECK MATCH DETAILS REPORT', 14), (50, 669, f"WORLD-CHECK RECORD UID: {p['wc_uid']}", 10),
              (53, 642, 'Name', 9), (181, 642, p['listed'], 9), (53, 624, 'Group', 9), (180, 624, 'XM Global Limited', 9),
              (51, 540, 'CASE AND COMPARISON DATA', 11), (181, 513, 'Client/Submitted Data', 9), (372, 513, 'World-Check Data', 9),
              (53, 495, 'Name', 9), (180, 495, '✓', 9), (199, 495, p['name'], 8), (373, 495, p['listed'], 8),
              (53, 480, 'Gender', 9), (180, 480, '✓', 9), (200, 480, 'Male', 9), (373, 480, 'Male', 9),
              (53, 465, 'Date of Birth', 9), (180, 465, '✓', 9), (199, 465, p['dob_text'], 9), (372, 465, '1992', 9),
              (53, 447, 'Citizenship', 9), (180, 447, '✓', 9), (199, 447, 'Singapore', 9), (372, 447, 'Singapore', 9),
              (53, 432, 'Country Location', 9), (180, 432, '✓', 9), (199, 432, 'Singapore', 9), (372, 432, 'Singapore', 9),
              (53, 399, 'Identification Number(s)', 9), (181, 399, '×', 9), (199, 399, f"{p['nric']}, SG-NRIC, SGP", 9),
              (51, 360, 'KEY DATA', 11), (53, 330, 'Dataset SIC OB', 9), (53, 316, 'Category POST_CONVICTION', 9), (53, 302, f"Name {p['listed']}", 9),
              (53, 288, 'Special Interest Categories Fraud', 9), (53, 274, 'Gender Male', 9), (53, 260, 'Date of Birth 1991(Inferred)', 9), (53, 248, '1992(Inferred)', 9),
              (53, 234, 'Citizenship Singapore', 9), (53, 220, 'Country Location(s) Singapore (SGP)', 9), (53, 206, 'Entered Date 05-May-2025', 9),
              (53, 192, 'Updated Date 10-May-2025', 9), (53, 178, 'Age 34', 9), (53, 164, 'Age As of Date 21-Nov-2026', 9)])
    _page(c, [(50, 740, f"WORLD-CHECK UID: {p['wc_uid']}", 9), (50, 720, 'BIOGRAPHY', 10), (50, 706, 'Details', 9), (50, 692, 'BIOGRAPHY', 9),
              (50, 678, 'Courier.', 9), (50, 660, 'REPORTS', 10), (50, 646, 'May 2025:', 9), (50, 632, 'Convicted of cheating (fictional sample record).', 9),
              (50, 610, 'CONNECTIONS / RELATIONSHIPS', 10), (50, 590, 'SOURCES', 10),
              (50, 576, '02-May-2025 https://www.example.org/fictional-court/courier-cheating-case', 8),
              (50, 540, 'Legal Notice', 9), (50, 526, 'The contents of this record are private and confidential (fictional sample).', 7)])
    c.save()
    return buf.getvalue()


def worldcompliance(p=PERSON):
    buf, c = _canvas()
    first, last = ' '.join(p['listed'].split()[:2]), ' '.join(p['listed'].split()[2:])
    rows = ['Search Term', 'Entity Type:', 'Single Search', 'Select Entity Associations | Remarks [1] | Links [1] | Documents [0]', 'Print',
            'Title Not Available', f'First Name {first}', f'Last Name {last}', 'Aliases Not Available', 'Gender Male', 'Category Adverse Media',
            'Sub Category Fraud', 'Level N/A', 'Data Source Website', 'Date(s) of Birth 1992; 1991', 'Place of Birth Not Available', 'Primary',
            'Country/Region Singapore', 'Position Convicted of cheating (fictional) - May 02,', '2025.', 'National ID Not Available', 'Passport # Not Available',
            'Last Updated 15-January-2026', f"Entity ID {p['entity']}", 'Additional Information',
            'According to example.com; May 02, 2025: a fictional courier was convicted of cheating. Invented for testing.', 'Hide',
            'Reported Addresses', 'Not Available', 'Relationships', 'WorldCompliance™', 'ALL (1)', 'Family', 'No relationships available',
            'Associated Individuals', 'No relationships available', 'Source Link(s)', 'https://www.example.com/fictional-news/courier-convicted-of-cheating',
            'Legal Notice', 'Fictional sample of a WorldCompliance profile layout.',
            f"https://members.worldcompliance.com/metawatch2.aspx?id=00000000-0000-0000-0000-{p['entity']:0>12}"]
    y = 760
    for r in rows:
        if y < 40:
            c.showPage()
            y = 760
        c.setFont('Helvetica', 8)
        c.drawString(40, y, r)
        y -= 15
    c.showPage()
    c.save()
    return buf.getvalue()


if __name__ == '__main__':
    from pathlib import Path
    out = Path(__file__).resolve().parents[1] / 'samples'
    (out / 'Fictional_Bridger_Report.pdf').write_bytes(bridger())
    (out / 'Fictional_World-Check_Report.pdf').write_bytes(worldcheck())
    (out / 'Fictional_WorldCompliance_Profile.pdf').write_bytes(worldcompliance())
    print('written')
