from paper_plot_style import *
d = data()
p = json.loads((HERE / 'presentation_r4.json').read_text())
f = Figure('fig4_trajectories', p['width_full_pt'], 520)
styles = [('te', None), ('ff', [3, 2])]
f.line(5, 516, 383, 516, p['plum'], 1.2)
for x, label, dash in [(75, 'Trace interface', None), (221, 'Free-form', [3, 2])]:
    f.line(x, 503, x + 21, 503, p['plum'], 1, dash)
    f.text(x + 27, 500, label, 9.8, color=p['ink'])
for index, pair in enumerate(d['pairs']):
    col, row = (index % 2, index // 2)
    x, w = (30 + col * 192, 146)
    bottom = 354 - row * 160
    f.text(x + w / 2, bottom + 126, 'Seed ' + pair['label'], 10.4, color=p['ink'], font='PaperBold', anchor='middle')
    for metric, y, h, lo, hi, ticks, title in [('heldout_acc', bottom + 72, 43, 40, 80, [40, 60, 80], 'Accuracy (%)'), ('linter_pass_rate', bottom + 8, 43, 0, 40, [0, 20, 40], 'Acceptance (%)')]:
        X = lambda v: x + (v - 100) / 1400 * w
        Y = lambda v: y + (v - lo) / (hi - lo) * h
        f.text(x, y + h + 5, title, 9.2, color=p['ink'])
        for tick in ticks:
            f.line(x, Y(tick), x + w, Y(tick), p['rule'], 0.4)
            f.text(x - 4, Y(tick) - 2.8, str(tick), 9.2, color=p['ink'], anchor='end')
        f.line(x, y, x, y + h, p['ink'], 0.6)
        f.line(x, y, x + w, y, p['rule'], 0.6)
        for arm, dash in styles:
            rows = pair['both_arm_trajectories']['trajectory']
            assert len(rows) == 15
            assert [v['step'] for v in rows] == list(range(100, 1501, 100))
            assert all((lo <= v[arm][metric] * 100 <= hi for v in rows))
            points = [(X(v['step']), Y(v[arm][metric] * 100)) for v in rows]
            f.polyline(points, p['plum'], 1, dash)
            for px, py in points:
                f.marker(px, py, 'o', p['plum'], 'white', 1.35)
        for step, label in [(100, '100'), (800, '800'), (1500, '1,500')]:
            xp = X(step)
            f.line(xp, y, xp, y - 2.4, p['ink'], 0.55)
            if metric == 'linter_pass_rate':
                f.text(xp, y - 12, label, 9.2, color=p['ink'], anchor='middle')
f.text(194, 19, 'Saved training step (100-1,500); first measurement is step 100', 9.4, color=p['ink'], anchor='middle')
f.text(194, 5, 'All 15 checkpoints shown; free-form acceptance lies at zero.', 9.2, color=p['muted'], anchor='middle')
f.finish(['pairs[].both_arm_trajectories.trajectory[].step', 'pairs[].both_arm_trajectories.trajectory[].{te,ff}.{heldout_acc,linter_pass_rate}'], 'How do between-interface gaps and within-run changes coexist? Both interface differences appear at the first measured checkpoint; trace-arm accuracy ends higher in every run, while its acceptance changes have mixed directions.', '0.98\\textwidth')
