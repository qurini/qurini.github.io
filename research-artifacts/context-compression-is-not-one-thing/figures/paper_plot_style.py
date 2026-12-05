"""Shared Matplotlib styling for the original paper figures."""
from __future__ import annotations
import pathlib
import matplotlib
import matplotlib.pyplot as plt

FONT_SIZE = 10
DPI = 300
FORMAT = "pdf"
FIG_DIR = pathlib.Path(__file__).resolve().parent

matplotlib.rcParams.update({
    "font.size": FONT_SIZE,
    "font.family": "serif",
    "font.serif": ["Times New Roman", "Times", "DejaVu Serif"],
    "axes.labelsize": FONT_SIZE,
    "axes.titlesize": FONT_SIZE + 1,
    "xtick.labelsize": FONT_SIZE - 1,
    "ytick.labelsize": FONT_SIZE - 1,
    "legend.fontsize": FONT_SIZE - 1,
    "figure.dpi": DPI,
    "savefig.dpi": DPI,
    "savefig.bbox": "tight",
    "savefig.pad_inches": 0.05,
    "axes.grid": False,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "text.usetex": False,
    "mathtext.fontset": "stix",
})

COLORS = plt.cm.tab10.colors

DATASETS = ["musique", "2wiki", "hotpotqa"]
DATASET_LABEL = {
    "musique": "MuSiQue",
    "2wiki": "2Wiki",
    "hotpotqa": "HotpotQA",
}


def save_fig(fig, name: str, fmt: str = FORMAT) -> pathlib.Path:
    path = FIG_DIR / f"{name}.{fmt}"
    fig.savefig(path)
    print(f"Saved: {path}")
    return path
