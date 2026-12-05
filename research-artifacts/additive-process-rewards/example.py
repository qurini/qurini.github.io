"""Small constructed examples; no experiment records or model calls."""
import json
import numpy as np
from methods.paired_bootstrap import paired_stats
from methods.token_offsets import token_line_numbers, build_token_offsets

class Pieces:
    pieces = ["EQ: x=2", "\n", "CHECK: x=2\n", "ANS: 2"]
    def decode(self, ids, skip_special_tokens=False):
        return "".join(self.pieces[i] for i in ids)

if __name__ == "__main__":
    tokens = [0, 1, 2, 3]
    print(json.dumps({
        "kind": "constructed examples, not paper measurements",
        "line_numbers": token_line_numbers(tokens, Pieces()),
        "token_offsets": build_token_offsets(tokens, {1: "pass", 2: "fail"}, Pieces(), 0.2),
        "paired_contrast": paired_stats(np.array([1., 0., -1., 0., 1., 0., 0., 0.]), np.random.default_rng(0))
    }, indent=2))
