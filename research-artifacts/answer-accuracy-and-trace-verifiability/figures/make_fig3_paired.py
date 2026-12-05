from paper_plot_style import *
d = data()
p = json.loads((HERE / 'presentation_r4.json').read_text())
f = Figure('fig3_paired', p['width_full_pt'], 219)
styles = [('fixed_example', 'o', 2.7), ('fixed_token', '^', -2.7)]
f.line(5, 215, 383, 215, p['plum'], 1.2)
for xp, label, marker in [(39, 'Fixed examples', 'o'), (215, 'Fixed training tokens', '^')]:
    f.marker(xp, 203, marker, p['plum'], 'white', 2.8)
    f.text(xp + 9, 200, label, 9.8, color=p['ink'])
for panel, (metric, lo, hi, ticks, title) in enumerate([('acc_final_diff', -30, 0, [-30, -20, -10, 0], 'Accuracy difference (pp)'), ('vf_final_diff', 0, 45, [0, 15, 30, 45], 'Acceptance difference (pp)')]):
    x, y, w, h = (37 + panel * 192, 63, 146, 108)
    X = lambda v: x + (v - lo) / (hi - lo) * w
    Y = lambda i: y + 8 + i * 15.4
    f.text(x + w / 2, 183, title, 10.2, color=p['ink'], font='PaperBold', anchor='middle')
    f.rect(x - 2, y + 1, w + 4, 15, p['plum_wash'])
    for tick in ticks:
        f.line(X(tick), y, X(tick), y + h, p['rule'], 0.4)
        f.text(X(tick), y - 13, str(tick), 9.2, color=p['ink'], anchor='middle')
    f.line(X(0), y, X(0), y + h, p['ink'], 0.9)
    f.line(x, y, x + w, y, p['ink'], 0.6)
    f.line(x, Y(0.55), x + w, Y(0.55), p['rule'], 0.6)
    if panel == 0:
        for i, label in enumerate(['Mean', 'F', 'E', 'D', 'C', 'B', 'A']):
            f.text(x - 7, Y(i) - 3, label, 9.8, color=p['ink'], font='PaperBold' if i == 0 else 'Paper', anchor='end')
    for index, pair in enumerate(d['pairs']):
        iy = 6 - index
        vals = [pair['paired_differences'][norm][metric] * 100 for norm, *_ in styles]
        f.line(X(vals[0]), Y(iy) + 2.7, X(vals[1]), Y(iy) - 2.7, p['muted'], 0.7)
        for value, (norm, marker, offset) in zip(vals, styles):
            f.marker(X(value), Y(iy) + offset, marker, p['plum'], 'white', 2.8)
    for norm, marker, offset in styles:
        val = d['paired_means'][norm][metric] * 100
        f.marker(X(val), Y(0) + offset, marker, p['plum'], 'white', 2.8)
    vals = [d['paired_means'][norm][metric] * 100 for norm, *_ in styles]
    f.text(x + w / 2, 33, f'Means: {vals[0]:+.1f} / {vals[1]:+.1f} pp', 9.8, color=p['plum'], font='PaperBold', anchor='middle')
f.text(194, 17, 'Trace interface minus free-form; the same six pairs under both matches', 9.4, color=p['ink'], anchor='middle')
f.text(194, 3, 'Free-form acceptance is zero at every measured checkpoint.', 9.2, color=p['muted'], anchor='middle')
f.finish(['pairs[].paired_differences.{fixed_example,fixed_token}.{acc_final_diff,vf_final_diff}', 'paired_means (supplied means; proportions displayed as percentage points)'], 'Paired differences in answer accuracy and checker acceptance, trace interface minus free-form. Free-form acceptance is always zero, so acceptance differences equal the trace-arm rates. All six pairs have lower accuracy under both exposure matches.', '0.98\\textwidth')
