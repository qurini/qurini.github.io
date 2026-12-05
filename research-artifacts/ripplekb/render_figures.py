"""Render saved figure inputs; no model calls or statistical re-estimation."""
from pathlib import Path
import subprocess
import sys

def main():
    root = Path(__file__).resolve().parent
    scripts = ['make_fig1_task.py', 'make_fig2_controls.py', 'make_fig3_results.py']
    for name in scripts:
        subprocess.run([sys.executable, str(root / "figures" / name)], check=True, cwd=root)
    print(f"Rendered {len(scripts)} figures in figures/.")

if __name__ == "__main__":
    main()
