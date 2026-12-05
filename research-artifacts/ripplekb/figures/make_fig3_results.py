import hashlib
import json
from paper_plot_style import Figure, HERE, BLUE, ORANGE, INK, GRAY, LIGHT
source = HERE / 'results_numbers.json'
d = json.loads(source.read_text(encoding='utf-8'))
rows = d['table3_pooled']
assert len(rows) == 14
f = Figure('figure_3_results', 388.08, 310)
f.text(5, 295, 'Recovering many units can still leave the closure incomplete', 10.5, font='PaperBold')
f.text(5, 281, 'All 150 candidates; primary parser; source-cluster intervals', 9.3, color=GRAY)
left1, left2, width = (162, 279, 99)
X1 = lambda v: left1 + v * width
X2 = lambda v: left2 + v * width
f.text(5, 265, 'System', 9.3, font='PaperBold')
f.text(left1, 265, 'Complete-closure@2G', 9.3, color=BLUE, font='PaperBold')
f.text(left2, 265, 'Recall@2G', 9.3, color=ORANGE, font='PaperBold')
for X in [X1, X2]:
    for v in [0, 0.5, 1]:
        for low, high in [(120, 254), (29, 82)]:
            f.line(X(v), low, X(v), high, LIGHT, 0.45)
    f.line(X(0), 27, X(1), 27, INK, 0.6)
for v, label in [(0, '0'), (0.5, '50'), (1, '100%')]:
    f.text(X1(v), 13, label, 9.1, anchor='middle')
for v, label in [(0, '0'), (0.5, '0.5'), (1, '1.0')]:
    f.text(X2(v), 13, label, 9.1, anchor='middle')
labels = ['Random ordering', 'Render order', 'Identifier order (ascending)', 'Identifier order (descending)', 'Token overlap with edit', 'BM25 on edit', 'BM25 + embedding rerank', 'Qwen3 32B', 'Llama 3.3 70B', 'Claude Sonnet 4.5 (parse failure)', 'Claude Sonnet 5', 'Claude Opus 5', 'Claude Fable 5.1', 'Grok 4.6']
ys = [244 - 13 * i for i in range(10)] + [75, 62, 49, 36]
for i, (row, label, y) in enumerate(zip(rows, labels, ys)):
    f.text(5, y - 3, label, 9.3, font='PaperBold' if i >= 7 else 'Paper')
    for X, key, color, marker in [(X1, 'complete_closure_at_2g', BLUE, 'o'), (X2, 'recall_at_2g', ORANGE, 'D')]:
        m = row[key]
        f.line(X(m['lower_95']), y, X(m['upper_95']), y, color, 0.9)
        for value in [m['lower_95'], m['upper_95']]:
            f.line(X(value), y - 2.5, X(value), y + 2.5, color, 0.7)
        f.marker(X(m['point']), y, marker, color, 'white', 2.5)
f.line(5, 116, 383, 116, LIGHT, 0.7)
f.text(5, 103, 'Hosted additions: added after the first results were seen', 9.4, font='PaperBold')
f.text(5, 90, 'These four models used provider-default temperature.', 9.2, color=GRAY)
caption = ''
fields = [f'results_numbers.json:table3_pooled[{i}].{key}' for i in range(len(rows)) for key in ['complete_closure_at_2g', 'recall_at_2g']]
f.finish(fields, 'Complete recovery and recall under the primary response contract, with 95% source-cluster intervals. Sonnet 4.5’s zero scores reflect fenced responses; Opus’s zero completion reflects omission of the directly edited unit from the review prefix; Grok supplies only five parsed responses. The lower group contains models added after the first results were seen. Appendix H reports fence-removal rescoring of the same responses.', '0.98\\linewidth')
