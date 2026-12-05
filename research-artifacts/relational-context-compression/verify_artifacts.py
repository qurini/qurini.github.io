"""Verify file integrity, source binding and deterministic figure regeneration."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import xml.etree.ElementTree as ET
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent
FIG = ROOT / 'figures'
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
manifest = json.loads((ROOT / 'MANIFEST.json').read_text(encoding='utf-8'))
for item in manifest['files']:
    path = (ROOT / item['path']).resolve()
    assert path.is_relative_to(ROOT), 'Manifest path escapes package'
    assert sha(path) == item['sha256'], item['path']
inputs = json.loads((FIG / 'SOURCE_MANIFEST.json').read_text(encoding='utf-8'))
for item in inputs['files']:
    assert sha(FIG / 'source_data' / item['path']) == item['sha256'], item['path']
outputs = sorted(FIG.glob('figure_*.pdf')) + sorted(FIG.glob('figure_*.svg'))
assert len(outputs) == 6
before = {p.name: sha(p) for p in outputs}
subprocess.run([sys.executable, str(FIG / 'build_figures.py')], cwd=ROOT, check=True)
assert before == {p.name: sha(p) for p in outputs}, 'Figure bytes changed on rebuild'
for item in manifest['files']:
    assert sha(ROOT / item['path']) == item['sha256'], item['path']
data = json.loads((FIG / 'figure_data.json').read_text(encoding='utf-8'))
assert len(data['sweeps']) == 2 and all(len(s['points']) == 4 for s in data['sweeps'])
assert len(data['frontier_pooled']) == 24 and len(data['frontier_per_dataset']) == 72
assert data['frontier_notes']['construction_failure_cells_imputed_at_requested_position'] == 66
assert data['compiler_parts'] == {'1': False, '2': False, '3': None, '4': None, '5': False, '6': False}
assert 'requested_ratio' in data['compiler_x_axis']
captions = json.loads((FIG / 'CAPTIONS.json').read_text(encoding='utf-8'))
for p in sorted(FIG.glob('figure_*.pdf')):
    pdf = PdfReader(p)
    record = json.loads(p.with_suffix('.manifest.json').read_text(encoding='utf-8'))
    assert len(pdf.pages) == 1 and len(pdf.pages[0].images) == 0
    assert record['minimum_font_pt'] >= 9
    assert record['caption'] == captions[p.stem]
    assert abs(float(pdf.pages[0].mediabox.width) - 388.08) < .001
    assert '/CreationDate' not in pdf.metadata and '/ModDate' not in pdf.metadata
    svg = ET.parse(p.with_suffix('.svg'))
    assert all(float(t.attrib['font-size']) >= 9 for t in svg.findall('.//{http://www.w3.org/2000/svg}text'))
print('PASS: package hashes, six source-data files, three PDF/SVG pairs, scope invariants and deterministic rebuild.')
