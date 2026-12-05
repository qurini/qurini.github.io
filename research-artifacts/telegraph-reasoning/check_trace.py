"""Inspect a trusted local trace using the v1 checker."""
import argparse
import json
from pathlib import Path
from tools.te_linter import lint_full

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('trace',type=Path)
    args=parser.parse_args()
    print(json.dumps(lint_full(args.trace.read_text(encoding='utf-8')),indent=2,ensure_ascii=False,default=str))

if __name__=='__main__':
    main()
