"""Verify the distributed files without running experiments."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
manifest = json.loads((ROOT / 'MANIFEST.json').read_text(encoding='utf8'))
for row in manifest['files']:
    path = ROOT / row['path']
    assert path.is_file(), row['path']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == row['sha256'], row['path']
print(f"Verified {len(manifest['files'])} distributed files.")
