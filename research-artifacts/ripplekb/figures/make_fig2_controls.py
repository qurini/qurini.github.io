from paper_plot_style import Figure, data, BLUE, ORANGE, INK, GRAY, LIGHT
d = data()
f = Figure('figure_2_controls', 388.08, 326)
left1, left2, width = (174, 289, 93)
X1 = lambda v: left1 + v / 0.65 * width
X2 = lambda v: left2 + (v - 0.5) / 0.45 * width
f.text(5, 311, 'Can simple structure identify the affected units?', 10.5, font='PaperBold')
f.text(5, 296, 'Construction checks against the constructed dependency closure', 9.3, color=GRAY)
f.text(5, 282, 'Lexical selection: complete ' + d['existing_display_strings']['lexical_selection_complete'] + '; recall ' + d['existing_display_strings']['lexical_selection_recall'] + '.', 9.1)
f.text(left1, 267, 'Complete-closure@2G', 9.3, color=BLUE, font='PaperBold')
f.text(left2, 267, 'Recall@2G', 9.3, color=ORANGE, font='PaperBold')
f.text(5, 267, 'Ranking family / split', 9.3, font='PaperBold')
top, bottom = (259, 72)
for value, label in [(0, '0'), (0.2, '0.2'), (0.4, '0.4'), (0.6, '0.6')]:
    xp = X1(value)
    f.line(xp, bottom, xp, top, LIGHT, 0.4)
    f.text(xp, bottom - 13, label, 9.1, anchor='middle')
for value, label in [(0.5, '0.5'), (0.6, '0.6'), (0.7, '0.7'), (0.8, '0.8'), (0.9, '0.9')]:
    xp = X2(value)
    f.line(xp, bottom, xp, top, LIGHT, 0.4)
    f.text(xp, bottom - 13, label, 9.1, anchor='middle')
for left in [left1, left2]:
    f.line(left, bottom, left + width, bottom, INK, 0.6)
for X, value in [(X1, d['random_floor']['complete_closure_at_2g_proportion']), (X2, d['random_floor']['macro_impact_recall_at_2g'])]:
    f.line(X(value), bottom, X(value), top, GRAY, 0.85, [2, 2])
y = 248
for j, block in enumerate(d['series']):
    if j:
        f.line(5, y + 9, 383, y + 9, LIGHT, 0.55)
    for i, row in enumerate(block['values']):
        if i == 0:
            label = block['label'] + ('*' if block['key'] in ['visible_id', 'lexical_bridge'] else '')
            f.text(5, y - 3, label, 9.3, font='PaperBold')
        f.text(164, y - 3, row['label'].capitalize(), 9.2, anchor='end')
        for X, value, threshold, color, marker in [(X1, row['complete'], block['thresholds']['complete_at_2g'], BLUE, 'o'), (X2, row['recall'], block['thresholds']['ir_at_2g'], ORANGE, 'D')]:
            f.marker(X(value), y, marker, color, 'white', r=2.4)
            f.line(X(threshold), y - 4, X(threshold), y + 4, INK, 1.0)
        y -= 11.5
    y -= 7
f.marker(8, 46, 'o', BLUE, 'white', 2.3)
f.marker(19, 46, 'D', ORANGE, 'white', 2.3)
f.text(27, 43, 'Observed', 9.1)
f.line(84, 42, 84, 50, INK, 1)
f.text(91, 43, 'Registered limit', 9.1)
f.line(166, 46, 182, 46, GRAY, 0.85, [2, 2])
f.text(189, 43, 'Construction random (pooled)', 9.1)
f.text(5, 29, '* Per-metric maxima can come from different strategies.', 9.2)
f.line(5, 23, 383, 23, LIGHT, 0.7)
f.text(5, 10, 'Composition:', 9.3, font='PaperBold')
f.text(64, 10, 'max. shape ' + d['existing_display_strings']['shape_share'] + '; affected-position pattern ' + d['existing_display_strings']['position_share'] + ' (not retrieval rates).', 9.2)
caption = ''
fields = [field for block in d['series'] for row in block['values'] for field in row['source_fields']]
fields += ['controls.*.thresholds', 'random_floor', 'composition.maximum_topology_share', 'composition.maximum_affected_position_pattern_share']
f.finish(fields, 'Can the specified shortcuts recover the whole closure? Ranking controls pair complete recovery with recall; the separate composition checks measure concentration of dependency shapes and affected positions.', '0.98\\linewidth')
