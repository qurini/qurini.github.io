"""Rebuild the included figures from the immutable saved display extract."""
import json
import subprocess
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
scripts=['make_fig1_measurement.py','make_fig2_budget.py','make_fig3_scale.py','audit_figure_outputs.py']
for name in scripts:
    subprocess.run([sys.executable,str(HERE/name)],check=True,cwd=HERE)
specs=[json.loads(p.read_text(encoding='utf-8')) for p in sorted(HERE.glob('figure_*.manifest.json'))]
tex=[]
for i,spec in enumerate(specs,1):
    tex.append('\\begin{figure}[t]\n\\centering\n'+f'\\includegraphics[width={spec["suggested_include_width"]}]{{figures/{spec["name"]}.pdf}}\n'+f'\\caption{{{spec["caption"]}}}\n'+f'\\label{{fig:h-{i}}}\n\\end{{figure}}\n')
(HERE/'latex_includes.tex').write_text('\n'.join(tex),encoding='utf-8')
(HERE/'captions.md').write_text('\n\n'.join(f'Figure {i}. {s["caption"]}' for i,s in enumerate(specs,1))+'\n',encoding='utf-8')
