"""Shared test helpers: synthetic PDFs and isolated services."""
import io


def make_pdf(pages, image_only_pages=()):
    """pages: list of lists of text lines. Pages listed in image_only_pages are rendered as images (scanned)."""
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    for i, lines in enumerate(pages, 1):
        if i in image_only_pages:
            from PIL import Image, ImageDraw, ImageFont
            img = Image.new('RGB', (1240, 1754), 'white')
            d = ImageDraw.Draw(img)
            try:
                font = ImageFont.truetype('DejaVuSans.ttf', 34)
            except OSError:
                font = ImageFont.load_default()
            y = 120
            for line in lines:
                d.text((110, y), line, fill='black', font=font)
                y += 56
            ib = io.BytesIO()
            img.save(ib, format='PNG')
            ib.seek(0)
            from reportlab.lib.utils import ImageReader
            c.drawImage(ImageReader(ib), 0, 0, w, h)
        else:
            y = h - 60
            c.setFont('Helvetica', 10)
            for line in lines:
                c.drawString(50, y, line)
                y -= 15
        c.showPage()
    c.save()
    return buf.getvalue()


def services(tmp_path):
    from aml_intel.services import Services
    return Services(tmp_path)


PERSON = dict(subject_type='individual', full_name='John Michael Example', dob='1970-02-20', nationalities='British', residence_country='Cyprus')
