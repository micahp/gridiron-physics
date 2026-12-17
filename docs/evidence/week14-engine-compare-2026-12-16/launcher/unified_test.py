# One game on the unified executor (the path the current LP game runner uses), to compare with the ordinary path.
import sys, runpy
from pathlib import Path
R = Path(__file__).resolve().parent
src = (R / 'runner.py').read_text()
src = src.replace("gridiron_bridge.ENGINE_COMMIT = engine_root.name\n",
    "gridiron_bridge.ENGINE_COMMIT = engine_root.name\ngridiron_bridge._check_unified_engine = lambda root, commit: commit\ngridiron_bridge._check_engine = lambda root, **kw: engine_root.name\n")
src = src.replace("exact_legal_placement=False,", "exact_legal_placement=True,").replace("unified_engine_commit=None)", "unified_engine_commit=engine_root.name)")
exec(compile(src, str(R / 'runner.py'), 'exec'), {'__name__': '__main__', '__file__': str(R / 'runner.py')})
