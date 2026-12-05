"""Render Figure 2 from the saved per-hop F1 estimates and bootstrap intervals."""
from __future__ import annotations
import json
import pathlib
import numpy as np
import matplotlib.pyplot as plt

from paper_plot_style import COLORS, save_fig

HERE = pathlib.Path(__file__).resolve().parent
DATA_FILE = HERE / "per_hop_f1.json"

PANELS = [("musique", "MuSiQue"), ("2wiki", "2Wiki")]
REPS = [
    ("NL", r"NL (reference)",      COLORS[3], "o", "-"),
    ("beta", r"$\beta$ (Telegraph English)", COLORS[0], "s", "-"),
    ("LLML2", r"LLMLingua-2", COLORS[1], "^", "--"),
]


def main() -> None:
    with DATA_FILE.open() as fp:
        data = json.load(fp)

    fig, axes = plt.subplots(1, 2, figsize=(7.2, 3.0), sharey=False)

    for ax, (ds, label) in zip(axes, PANELS):
        rep_block = data["per_dataset"][ds]
        for rep, rep_label, color, marker, ls in REPS:
            hop_block = rep_block[rep]
            hops = sorted(int(h) for h in hop_block.keys())
            means = np.array([hop_block[str(h)]["f1_mean"] for h in hops])
            los = np.array([hop_block[str(h)]["ci95_lo"] for h in hops])
            his = np.array([hop_block[str(h)]["ci95_hi"] for h in hops])
            ax.plot(hops, means, color=color, marker=marker, linestyle=ls,
                    linewidth=1.3, markersize=5, label=rep_label)
            ax.fill_between(hops, los, his, color=color, alpha=0.15,
                            linewidth=0)
        ax.set_xlabel("hop count")
        ax.set_xticks([2, 3, 4])
        ax.set_title(label, fontsize=10)

    axes[0].set_ylabel("F1 (%)")
    # Single legend above the panels
    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, labels, loc="upper center",
               bbox_to_anchor=(0.5, 1.02), ncol=3, frameon=False,
               handlelength=1.8, columnspacing=1.5)
    fig.tight_layout(rect=[0, 0, 1, 0.92])

    save_fig(fig, "fig2_per_hop_null")
    plt.close(fig)


if __name__ == "__main__":
    main()
