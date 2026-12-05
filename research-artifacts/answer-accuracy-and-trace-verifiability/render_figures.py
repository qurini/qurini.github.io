"""Render saved figure inputs; no model calls or statistical re-estimation."""
from pathlib import Path
import subprocess
import sys

def main():
    root = Path(__file__).resolve().parent
    scripts = ['make_fig2_grid.py', 'make_fig3_paired.py', 'make_fig4_trajectories.py', 'make_fig5_checkpoint.py', 'make_figE1_bytegap.py']
    for name in scripts:
        subprocess.run([sys.executable, str(root / "figures" / name)], check=True, cwd=root)
    print(f"Rendered {len(scripts)} figures in figures/.")

if __name__ == "__main__":
    main()
