from paper_plot_style import *
from decimal import Decimal, ROUND_HALF_UP
p = json.loads((HERE / 'presentation_r4.json').read_text())
d = data()['joint']
f = Figure('fig2_grid', p['width_grid_pt'], 196)
f.line(5, 192, 272.2, 192, p['plum'], 1.2)
f.text(138.6, 178, 'Answer accuracy', 10.4, font='PaperBold', color=p['ink'], anchor='middle')
round3 = lambda x: str(Decimal(str(x)).quantize(Decimal('0.001'), rounding=ROUND_HALF_UP))
f.text(69.3, 164, 'All outputs', 9.5, color=p['ink'], anchor='middle')
f.text(207.9, 164, 'v1 accepts', 9.5, color=p['plum'], anchor='middle')
f.text(69.3, 140, str(d['p_a']), 20, font='PaperBold', color=p['ink'], anchor='middle')
f.text(207.9, 140, round3(d['p_a_given_v']), 20, font='PaperBold', color=p['plum'], anchor='middle')
x0, y0, w, h = (86, 43, 90, 35)
f.text(x0 + w / 2, 119, 'v1 accepts', 9.8, color=p['plum'], font='PaperBold', anchor='middle')
f.text(x0 + 1.5 * w, 119, 'Not accepted', 9.8, color=p['ink'], font='PaperBold', anchor='middle')
for row, key1, key2, label in [(1, 'AV', 'AnV', 'Correct answer'), (0, 'nAV', 'nAnV', 'Incorrect answer')]:
    f.text(x0 - 6, y0 + row * h + 15, label, 9.4, color=p['ink'], anchor='end')
    for col, key in enumerate([key1, key2]):
        color = p['plum_wash'] if col == 0 else p['paper_wash']
        x, y = (x0 + col * w, y0 + row * h)
        f.rect(x, y, w, h, color, 'white', 1.2)
        f.text(x + w / 2, y + 19, f"{d['counts'][key]:,}", 12.6, color=p['ink'], font='PaperBold', anchor='middle')
        f.text(x + w / 2, y + 6, f"p = {d['probabilities'][key]:.3f}", 9.4, color=p['muted'], anchor='middle')
f.text(138.6, 26, 'P(v1 accepts | correct answer) = ' + round3(d['p_v_given_a']), 9.4, color=p['ink'], anchor='middle')
f.text(138.6, 9, '17,025 outputs; equal-area cells give counts and probabilities', 9.2, color=p['muted'], anchor='middle')
f.finish(['joint.counts', 'joint.probabilities (rounded to 3 decimal places)', 'joint.p_a', 'joint.p_a_given_v', 'joint.p_v_given_a'], 'How does acceptance select answers? Overall and accepted-output accuracy accompany the joint counts and probabilities for 17,025 pooled checkpoint–problem outputs at 2,048 tokens, using v1 acceptance.', '0.70\\textwidth')
