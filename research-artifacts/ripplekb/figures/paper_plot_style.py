import os
import html
import io
import json
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader, PdfWriter
HERE = Path(__file__).resolve().parent
BLUE, ORANGE, INK, GRAY, LIGHT = ('#75507B', '#B65D20', '#242424', '#666666', '#DCD8DC')
FONTS = Path(os.environ.get('PAPER_FONT_DIR', str(Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts')))
for name, file in [('Paper', 'times.ttf'), ('PaperBold', 'timesbd.ttf'), ('Mono', 'consola.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(FONTS / file)))

def data():
    return json.loads((HERE / 'figure_data.json').read_text(encoding='utf-8'))

class Figure:

    def __init__(self, name, width, height):
        self.name, self.w, self.h = (name, width, height)
        self.buffer = io.BytesIO()
        self.c = canvas.Canvas(self.buffer, pagesize=(width, height), invariant=1, pageCompression=1, initialFontName='Paper', initialFontSize=8)
        self.c.setTitle(name)
        self.c.setAuthor('Anonymous')
        self.svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width / 72:.4f}in" height="{height / 72:.4f}in" viewBox="0 0 {width} {height}">', '<rect width="100%" height="100%" fill="white"/>']
        self.fonts = []
        self.bounds = []

    def color(self, color, fill=False):
        color = {'white': '#FFFFFF', 'black': '#000000'}.get(color, color)
        rgb = tuple((int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)))
        (self.c.setFillColorRGB if fill else self.c.setStrokeColorRGB)(*rgb)

    def text(self, x, y, text, size=8.5, color=INK, font='Paper', anchor='start'):
        assert size >= 8.0
        text = str(text)
        width = pdfmetrics.stringWidth(text, font, size)
        start = x - (width if anchor == 'end' else width / 2 if anchor == 'middle' else 0)
        assert start >= -0.01 and start + width <= self.w + 0.01, (self.name, text, start, width, self.w)
        assert y >= 0 and y + size <= self.h + 0.01, (self.name, text, y)
        self.fonts.append(size)
        self.bounds.append([text, round(start, 3), round(y, 3), round(width, 3), size])
        self.c.setFont(font, size)
        self.color(color, fill=True)
        self.c.drawString(start, y, text)
        family = 'Consolas, monospace' if font == 'Mono' else 'Times New Roman, serif'
        weight = 'bold' if font == 'PaperBold' else 'normal'
        self.svg.append(f'<text x="{x:.3f}" y="{self.h - y:.3f}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{html.escape(text)}</text>')

    def line(self, x1, y1, x2, y2, color=INK, width=0.6, dash=None):
        self.color(color)
        self.c.setLineWidth(width)
        self.c.setDash(dash or [])
        self.c.line(x1, y1, x2, y2)
        dashattr = f''' stroke-dasharray="{','.join(map(str, dash))}"''' if dash else ''
        self.svg.append(f'<line x1="{x1:.3f}" y1="{self.h - y1:.3f}" x2="{x2:.3f}" y2="{self.h - y2:.3f}" stroke="{color}" stroke-width="{width}"{dashattr}/>')
        self.c.setDash([])

    def polyline(self, points, color=INK, width=0.6, dash=None):
        self.color(color)
        self.c.setLineWidth(width)
        self.c.setDash(dash or [])
        path = self.c.beginPath()
        path.moveTo(*points[0])
        for point in points[1:]:
            path.lineTo(*point)
        self.c.drawPath(path, stroke=1, fill=0)
        dashattr = f''' stroke-dasharray="{','.join(map(str, dash))}"''' if dash else ''
        coords = ' '.join((f'{x:.3f},{self.h - y:.3f}' for x, y in points))
        self.svg.append(f'<polyline points="{coords}" fill="none" stroke="{color}" stroke-width="{width}"{dashattr}/>')
        self.c.setDash([])

    def rect(self, x, y, w, h, fill='white', stroke=None, width=0.6):
        self.color(fill, True)
        if stroke:
            self.color(stroke)
        self.c.setLineWidth(width)
        self.c.rect(x, y, w, h, stroke=bool(stroke), fill=1)
        self.svg.append(f'''<rect x="{x:.3f}" y="{self.h - y - h:.3f}" width="{w:.3f}" height="{h:.3f}" fill="{fill}" stroke="{stroke or 'none'}" stroke-width="{width}"/>''')

    def polygon(self, pts, fill, stroke=None, width=0.8):
        self.color(fill, True)
        if stroke:
            self.color(stroke)
        self.c.setLineWidth(width)
        path = self.c.beginPath()
        path.moveTo(*pts[0])
        for p in pts[1:]:
            path.lineTo(*p)
        path.close()
        self.c.drawPath(path, stroke=bool(stroke), fill=1)
        text = ' '.join((f'{x:.3f},{self.h - y:.3f}' for x, y in pts))
        self.svg.append(f'''<polygon points="{text}" fill="{fill}" stroke="{stroke or 'none'}" stroke-width="{width}"/>''')

    def marker(self, x, y, kind='o', color=BLUE, fill='white', r=2.6):
        if kind == 'o':
            self.color(color)
            self.color(fill, True)
            self.c.setLineWidth(0.95)
            self.c.circle(x, y, r, stroke=1, fill=1)
            self.svg.append(f'<circle cx="{x:.3f}" cy="{self.h - y:.3f}" r="{r}" fill="{fill}" stroke="{color}" stroke-width=".95"/>')
        elif kind == '^':
            self.polygon([(x, y + r * 1.1), (x - r, y - r * 0.8), (x + r, y - r * 0.8)], fill, color, 0.95)
        elif kind == 'D':
            self.polygon([(x, y + r * 1.25), (x + r * 1.15, y), (x, y - r * 1.25), (x - r * 1.15, y)], fill, color, 0.8)
        elif kind == 's':
            self.rect(x - r, y - r, 2 * r, 2 * r, fill, color, 0.85)
        elif kind == '+':
            self.line(x - r, y, x + r, y, color, 0.6)
            self.line(x, y - r, x, y + r, color, 0.6)
        elif kind == 'x':
            self.line(x - r, y - r, x + r, y + r, color, 0.6)
            self.line(x - r, y + r, x + r, y - r, color, 0.6)

    def finish(self, source_fields, caption, include_width):
        self.c.save()
        writer = PdfWriter()
        writer.append_pages_from_reader(PdfReader(io.BytesIO(self.buffer.getvalue())))
        writer.add_metadata({'/Title': self.name, '/Author': 'Anonymous', '/Creator': 'Reproducible vector figure renderer'})
        with (HERE / (self.name + '.pdf')).open('wb') as f:
            writer.write(f)
        (HERE / (self.name + '.svg')).write_text('\n'.join(self.svg + ['</svg>']) + '\n', encoding='utf-8')
        entry = {'name': self.name, 'width_inches': self.w / 72, 'height_inches': self.h / 72, 'suggested_include_width': include_width, 'minimum_font_pt': min(self.fonts), 'maximum_font_pt': max(self.fonts), 'source_fields': source_fields, 'caption': caption, 'caption_words': len(caption.split()), 'text_bounds_checked': True, 'text_bounds': self.bounds, 'metadata_dates_removed': True}
        (HERE / (self.name + '.manifest.json')).write_text(json.dumps(entry, indent=2) + '\n', encoding='utf-8')

def axis(fig, x, y, w, h, xlo, xhi, ylo, yhi, xticks, yticks, xlabel=None, ylabel=None):
    X = lambda v: x + (v - xlo) / (xhi - xlo) * w
    Y = lambda v: y + (v - ylo) / (yhi - ylo) * h
    for value, label in yticks:
        yp = Y(value)
        fig.line(x, yp, x + w, yp, LIGHT, 0.4)
        fig.text(x - 5, yp - 2.6, label, size=8.1, anchor='end')
    fig.line(x, y, x + w, y, INK, 0.6)
    fig.line(x, y, x, y + h, INK, 0.6)
    for value, label in xticks:
        xp = X(value)
        fig.line(xp, y, xp, y - 3, INK, 0.6)
        fig.text(xp, y - 13, label, size=8.1, anchor='middle')
    if xlabel:
        fig.text(x + w / 2, y - 27, xlabel, size=8.5, anchor='middle')
    if ylabel:
        fig.text(x, y + h + 10, ylabel, size=8.8, font='PaperBold')
    return (X, Y)
