#!/bin/bash
# Policy panel: LP 3ac0f638 (own gates), clean Gridiron checkout c7c2005, week 12 inputs, 5 games x seeds 300001-300002.
# Arm 1 (split, legacy placement, fixed calls) is the saved lp-bridge-week12-20seeds-v1 games; not rerun.
I=/root/runs/week-12/v1-complete-inputs-rebuilt-2026-12-16
E=/root/runs/gridiron-benchmark/checkouts/gridiron-c7c2005
U="--exact-legal-placement --unified-engine-commit c7c20056363d4637bd8f594980a157253d558652"
P=$(cd "$(dirname "$0")" && pwd)
sha(){ sha256sum "$1" | cut -d' ' -f1; }
declare -A ARM=( [1b-unified-fixed]="$U" [2-unified-pass]="$U --expanded-pass-policy" [3-unified-pass-run]="$U --expanded-pass-policy --expanded-run-policy" )
cd /root/runs/gridiron-benchmark/checkouts/lp-3ac0f638/scripts/nfl_sequence/models/v1_complete
for arm in 1b-unified-fixed 2-unified-pass 3-unified-pass-run; do
  mkdir -p $P/$arm
  for g in CHI_DET DEN_PIT GB_LA KC_BUF PHI_DAL; do for s in 300001 300002; do
    o=$P/$arm/2026_12_${g}_$s.json; [ -s $o.gz ] && continue
    t0=$(date +%s)
    /root/envs/lp-py312/bin/python scripts/nfl_sequence/simulate_autonomous_gridiron.py --snapshot $I/snapshots/2026_12_$g.json --game-id 2026_12_$g \
      --participation-field $I/participation-field-v4.json --participation-sha256 $(sha $I/participation-field-v4.json) \
      --participation-snap-counts $I/participation-snap-counts-2026-preweek12.json --participation-snap-counts-sha256 $(sha $I/participation-snap-counts-2026-preweek12.json) \
      --playbook-dir $I/playbooks --playbook-manifest $I/playbook-manifest.json --engine-root $E \
      --rating-profile $I/final-ratings/ratings-2026_12_$g.json --seed $s --games 1 --allow-unverified-snapshot ${ARM[$arm]} --output $o > $o.log 2>&1
    rc=$?; [ -f $o ] && gzip -f $o
    echo "$arm $g $s exit $rc $(( $(date +%s) - t0 ))s" >> $P/progress.log
  done; done
done
echo PANEL-DONE >> $P/progress.log
