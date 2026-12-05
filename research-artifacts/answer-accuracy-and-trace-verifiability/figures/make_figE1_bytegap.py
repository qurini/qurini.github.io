from paper_plot_style import *
d = data()['byte_comparison']
f = Figure('figE1_bytegap', 388.08, 214)
X, Y = axis(f, 29, 49, 146, 133, 0, 5800, 0, 42, [(0, '0'), (2000, '2,000'), (4000, '4,000')], [(x, str(x)) for x in [0, 10, 20, 30, 40]], 'Mean output size (bytes)', 'Accuracy (%)')
for key, color, mark in [('ours_points_bytes_acc', BLUE, 'o'), ('comp_points_bytes_acc', ORANGE, '^')]:
    points = d[key]
    for a, b in zip(points, points[1:]):
        f.line(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), color, 0.85)
    for a, b in points:
        f.marker(X(a), Y(b), mark, color, color, 2.3)
X, Y = axis(f, 226, 49, 151, 133, 400, 2550, -1.5, 4.0, [(500, '500'), (1500, '1,500'), (2500, '2,500')], [(x, str(x)) for x in [-1, 0, 1, 2, 3, 4]], 'Equal output size (bytes)', 'Accuracy gap (pp)')
f.line(X(400), Y(0), X(2550), Y(0), GRAY, 0.8)
for row in d['grid_results']:
    xp = X(row['bytes_x'])
    f.line(xp, Y(row['ci95'][0]), xp, Y(row['ci95'][1]), GRAY, 0.65)
    f.marker(xp, Y(row['gap_ours_minus_comp']), 'o', INK, INK, 1.65)
f.marker(56, 15, 'o', BLUE, BLUE, 2.4)
f.text(64, 12.3, 'Trace checkpoint', 8.5)
f.marker(162, 15, '^', ORANGE, ORANGE, 2.4)
f.text(170, 12.3, 'Comparator', 8.5)
f.text(291, 15, 'Trace minus comparator', 8.4, anchor='middle')
f.finish(['byte_comparison.ours_points_bytes_acc', 'byte_comparison.comp_points_bytes_acc', 'byte_comparison.grid_results[].{bytes_x,gap_ours_minus_comp,ci95}'], 'Where does the trace checkpoint lead at equal output size? Saved accuracy curves and the equal-byte gap show a mid-range advantage, with the point estimate reversing near the upper end.', '0.98\\textwidth')
