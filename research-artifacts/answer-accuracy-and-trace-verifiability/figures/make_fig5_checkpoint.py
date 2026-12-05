import json
from paper_plot_style import Figure, HERE, data
cfg = json.loads((HERE / 'presentation_r4.json').read_text())
d = data()['checkpoint_confirmation']
p = d['primary']
m = d['matched_separation']
t = d['targets']
ink, plum, muted, rule = [cfg[k] for k in ['ink', 'plum', 'muted', 'rule']]
f = Figure('fig5_checkpoint', 388.08, 174)
S = 9.2
f.text(0, 160, 'A  Checkpoint association', 10.5, font='PaperBold', color=ink)
f.text(206, 160, 'B  Matched separation', 10.5, font='PaperBold', color=ink)
f.text(0, 145, f"AMC/Olympiad subset; {p['n']} checkpoints", S, color=muted)
f.text(206, 145, 'Full suite excluding MATH500', S, color=muted)
f.line(194, 9, 194, 167, rule, 0.6)
X = lambda v: 18 + (v + 1) * 78
f.line(X(-1), 75, X(1), 75, ink, 0.6)
for v, label in [(-1, '−1'), (-0.5, '−0.5'), (0, '0'), (0.5, '0.5'), (1, '1')]:
    f.line(X(v), 75, X(v), 72, ink, 0.6)
    f.text(X(v), 59, label, S, color=muted, anchor='middle')
f.line(X(0), 82, X(0), 124, rule, 0.7)
f.line(X(t['rho_max']), 82, X(t['rho_max']), 124, plum, 0.8, dash=[3, 2])
lo, hi = p['ci95']
f.line(X(lo), 104, X(hi), 104, ink, 1.2)
for v in [lo, hi]:
    f.line(X(v), 99, X(v), 109, ink, 0.9)
f.marker(X(p['rho']), 104, color=plum, fill=plum, r=3)
f.text(96, 130, f"ρ = {p['rho']:.3f}", S, font='PaperBold', color=ink, anchor='middle')
f.text(96, 41, 'Rank correlation', S, color=ink, anchor='middle')
f.text(0, 24, f'95% interval [{lo:.4f}, +{hi:.4f}]', S, color=muted)
f.text(0, 9, 'Target: ρ ≤ −0.40; interval below zero', S, color=plum)
G = lambda v: 232 + v * 27
f.line(G(0), 39, G(5.5), 39, ink, 0.6)
f.line(G(t['gap_pp']), 45, G(t['gap_pp']), 130, plum, 0.8, dash=[3, 2])
for v in [0, 2, 4, 5]:
    f.line(G(v), 39, G(v), 36, ink, 0.6)
    f.text(G(v), 24, str(v), S, color=muted, anchor='middle')
for i, gap in enumerate(m['absolute_gaps_pp']):
    y = 127 - i * 7.1
    f.marker(G(gap), y, color=plum, fill=plum, r=2.25)
for i in [0, 5, 11]:
    f.text(226, 127 - i * 7.1 - 3, str(i + 1), S, color=muted, anchor='end')
f.text(206, 133, 'Pair', S, color=muted)
f.text(378, 132, '5 pp', S, color=plum, anchor='end')
f.text(297, 9, 'Absolute verified-fraction gap (pp)', S, color=ink, anchor='middle')
f.finish(['checkpoint_confirmation.primary.{rho,ci95,n}', 'checkpoint_confirmation.matched_separation.absolute_gaps_pp', 'checkpoint_confirmation.targets.{rho_max,gap_pp,min_pairs}'], 'What evidence determines the checkpoint decision? The supplied association and interval are shown against the registered target; all 12 saved absolute pair gaps fall below the required five-point separation.', '0.98\\linewidth')
