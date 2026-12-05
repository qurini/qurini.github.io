"""Inspect a trusted local trace using the original checker algorithms."""
import argparse
import json
from pathlib import Path
from tools.te_linter import lint_full
from tools.te_linter_v1_1 import lint_v1_1

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace", type=Path)
    parser.add_argument("--version", choices=["v1", "v1.1"], default="v1.1")
    args = parser.parse_args()
    checker = lint_full if args.version == "v1" else lint_v1_1
    print(json.dumps(checker(args.trace.read_text(encoding="utf-8")), indent=2, ensure_ascii=False, default=str))

if __name__ == "__main__":
    main()
