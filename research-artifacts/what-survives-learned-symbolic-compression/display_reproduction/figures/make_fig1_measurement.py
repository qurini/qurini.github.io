"""Constructed source versus internally consistent mistranslation, unchanged fixture data."""
from paper_plot_style import *

NAME = 'figure_1_measurement'
CAPTION = "Can valid code change its source? This constructed fixture changes x+3 to x+4 and passes its code-only checker, but closure agreement falls from the exact-code fixture's 1.000 to 0.167."
exact, wrong = data()['figure_1']['panels']
assert exact['full_linter_valid'] and wrong['full_linter_valid']
assert exact['reference_equations'] == wrong['reference_equations']
ref, code = set(wrong['reference_closure']), set(wrong['code_closure'])
assert len(ref & code) / len(ref | code) == wrong['jaccard']
f = Figure(NAME, 388.08, 276)
f.text(7, 260, 'Constructed source', 10.2, font='PaperBold')
f.text(7, 245, 'x is 2; y is x plus 3; z is 2 times y.', 10)
f.line(7, 237, 380, 237, LIGHT, .65)
f.text(7, 221, 'Reference projection', 10.2, color=BLUE, font='PaperBold')
f.text(206, 221, 'Self-consistent mistranslation', 10.2, color=TEAL, font='PaperBold')
f.rect(4, 193, 174, 14, '#E8F2F7')
for i, eq in enumerate(wrong['reference_equations']):
    f.text(8, 207-i*12, eq, 9.3, font='Mono')
f.rect(203, 168, 180, 14, '#E7F4EF')
for i, line in enumerate(wrong['code_text'].splitlines()):
    f.text(207, 207-i*12, line, 9.0, font='Mono',
           color=TEAL if line.startswith('EQ[e1]') else INK)
f.text(207, 120, 'Code-only checker: accepts', 9.5, font='PaperBold')
f.text(8, 120, 'Apply fixed consequence rules', 9.3)
f.text(207, 104, 'Decode; apply the same rules', 9.3)
f.line(14, 112, 14, 102, BLUE, .75)
f.polygon([(14,98),(11,103),(17,103)], BLUE)
f.text(8, 87, 'Reference closure', 9.8, font='PaperBold')
f.text(207, 87, 'Decoded-code closure', 9.8, font='PaperBold')
for x, entries in [(8, wrong['reference_closure']), (207, wrong['code_closure'])]:
    for i, chunk in enumerate([entries[:2], entries[2:4], entries[4:]]):
        f.text(x, 73-i*12, '; '.join(chunk), 9.0, font='Mono')
f.rect(4, 22, 379, 21, '#E7F4EF')
f.text(194, 28, f'Source agreement: {len(ref & code)}/{len(ref | code)} = {wrong["jaccard"]:.3f}',
       12, color=TEAL, font='PaperBold', anchor='middle')
f.text(194, 6, f'Exact-code fixture: checker accepts; closure agreement {exact["jaccard"]:.3f}',
       9.4, anchor='middle')
f.finish(['figure_data.json:figure_1.panels[*]', 'SOURCE_MANIFEST.json'], CAPTION, '0.98\\linewidth')
