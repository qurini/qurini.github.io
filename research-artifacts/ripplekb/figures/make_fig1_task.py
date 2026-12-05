import json
from paper_plot_style import Figure, HERE, BLUE, ORANGE, INK, GRAY, LIGHT
s = json.loads((HERE / 'specs/figure_1_task.json').read_text(encoding='utf-8'))
f = Figure('figure_1_task', s['canvas']['width'], s['canvas']['height'])
f.text(5, 255, 'An edit propagates through linked statements', 10.5, font='PaperBold')
f.text(5, 240, 'Edit record: ' + s['edit'], 9.5, color=BLUE, font='PaperBold')
f.text(143, 240, s['constants'], 9.3)
f.text(5, 226, 'Assume ' + s['condition'] + ' so the comparison changes.', 9.3)
cards = [(5, 'Source unit A', ['North stores n crates.'], 'After: n + δ'), (135, 'Derived total B', ['Combined stock is', 'n + m crates.'], 'After: n + δ + m'), (265, 'Comparison C', ['Combined stock is', 'below q crates.'], 'After: not below q')]
for x, title, lines, after in cards:
    f.rect(x, 151, 118, 64, '#F5F1F5')
    f.line(x, 215, x + 118, 215, BLUE, 1.5)
    f.text(x + 5, 201, title, 9.6, font='PaperBold')
    for i, line in enumerate(lines):
        f.text(x + 5, 186 - i * 11, line, 9.3)
    f.text(x + 5, 159, after, 9.4, color=ORANGE, font='PaperBold')
for left, right in [(123, 134), (253, 264)]:
    f.line(left, 185, right - 3, 185, BLUE, 0.9)
    f.polygon([(right, 185), (right - 4, 188), (right - 4, 182)], BLUE)
f.text(5, 138, 'Rules: total = North + South; comparison = (total < q).', 9.3)
f.text(5, 125, 'Unchanged: D  South stores m crates.    E  North opens at dawn.', 9.2, color=GRAY)
f.line(5, 118, 383, 118, LIGHT, 0.7)
f.text(5, 104, 'Illustrative ranking', 9.7, font='PaperBold')
f.text(236, 104, 'Coverage and copying differ', 9.7, font='PaperBold')
canonical = {u['id']: u['text'] for u in s['units']}
for row, y in zip(s['ranking'], [90, 78, 66, 51, 35]):
    if 'id' in row:
        assert row['text'] == canonical[row['id']]
        f.text(5, y, row['id'] + '  ' + row['text'], 9.1)
    elif row['kind'] == 'ellipsis':
        f.text(5, y, row['text'], 9.1, color=GRAY)
    else:
        f.line(5, y + 5, 220, y + 5, GRAY, 0.65, [3, 2])
        f.text(110, y - 4, row['text'], 9.0, color=GRAY, anchor='middle')
f.text(236, 90, 'A and B are copied exactly.', 9.2)
f.text(236, 75, 'C falls below the cutoff.', 9.2, color=ORANGE)
f.text(236, 57, 'Full coverage needs A, B, C;', 9.2)
f.text(236, 44, 'returned words stay unchanged.', 9.2)
f.line(5, 28, 383, 28, LIGHT, 0.7)
f.text(5, 15, 'G = {A, B, C}; K = min(|U|, 2|G|). The edit record is excluded.', 9.2)
f.text(5, 2, 'Conceptual example; lists are abbreviated and the ranking is illustrative.', 9.1, color=GRAY)
f.finish(['specs/figure_1_task.json (conceptual, not experimental evidence)'], s['caption'], '0.98\\linewidth')
