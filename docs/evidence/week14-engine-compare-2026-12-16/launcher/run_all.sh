#!/bin/sh
# One process per engine, $1 engines at a time.
cd "$(dirname "$0")"
mkdir -p logs out
printf '%s\n' c7c2005 469ff1d 447572e 523823a 79af483 bc8b58a 9eb885f 2e8b5a5 |
  xargs -P "${1:-4}" -I{} sh -c '/root/envs/lp-py312/bin/python -I -u runner.py --engine {} >> logs/{}.log 2>&1; echo "{} exit $?" >> logs/finished.log'
echo ALL-DONE >> logs/finished.log
