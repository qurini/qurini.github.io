"""Six aligned budget curves: position is the only varying visual encoding."""
from paper_plot_style import *

NAME = 'figure_2_closure_vs_byte_budget'
CAPTION = "How much closure agreement fits each byte budget? Shared axes show each system's four saved measurements, including JSON's initial decline and the low 160M trace scores."
f = Figure(NAME, 356.4, 257)
rows = data()['figure_2']['series']
assert len(rows) == 6 and sum(len(r['mean_fidelity']) for r in rows) == 24
f.text(29, 242, 'Mean closure agreement', 10.5, font='PaperBold')

for i, row in enumerate(rows):
    col, ri = i % 3, i // 3
    x, y, w, h = 29 + col * 114, 146 - ri * 110, 89, 70
    X = lambda v: x+(v-.30)/.50*w
    Y = lambda v: y+v/1.025*h
    f.text(x, y+h+8, row['label'].replace('TE, ', 'Trace, '), 9.7, font='PaperBold')
    for value in [0, .5, 1]:
        yp = Y(value)
        f.line(x, yp, x+w, yp, LIGHT, .45)
        if col == 0:
            f.text(x-7, yp-3, f'{value:.1f}', 9.2, anchor='end')
    f.line(x, y, x, y+h, INK, .6)
    f.line(x, y, x+w, y, INK, .6)
    for value in [.30, .45, .60, .80]:
        xp = X(value)
        f.line(xp, y, xp, y-3, INK, .6)
        f.text(xp, y-14, f'{value:.2f}', 9.2, anchor='middle')
    points = [(X(a), Y(b)) for a, b in zip(row['rate_points'], row['mean_fidelity'])]
    assert len(points) == 4
    f.polyline(points, BLUE, 1.2)
    for px, py in points:
        f.marker(px, py, 'o', BLUE, 'white', 2.2)

f.text(187, 5, 'Nominal byte budget / nonredundant source size', 9.8, anchor='middle')
f.finish(['figure_data.json:figure_2.series[*]', 'SOURCE_MANIFEST.json'], CAPTION, '0.90\\linewidth')
