"""Export real backend responses for the notebook's offline archive.

The notebook front end talks to POST /api/solve.  When it is opened as a
static file (no Flask server), it falls back to these *recorded backend
responses* for the preset experiments.  Nothing is computed in JavaScript:
every number below was produced by the Python engine.
Run from the project root:  python scripts/export_archive.py
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app import create_app  # noqa: E402

SAMPLES = 601
PRESETS = {
    "overdamped": dict(m=1, c=5, k=4, y0=1, v0=0, end=8),
    "critical": dict(m=1, c=4, k=4, y0=1, v0=0, end=8),
    "underdamped": dict(m=1, c=0.4, k=4, y0=1, v0=0, end=20),
    "undamped": dict(m=1, c=0, k=4, y0=1, v0=0, end=12),
}


def sig(digits=7):
    def round_obj(o):
        if isinstance(o, float):
            return float(f"{o:.{digits}g}")
        if isinstance(o, list):
            return [round_obj(x) for x in o]
        if isinstance(o, dict):
            return {k: round_obj(v) for k, v in o.items()}
        return o
    return round_obj


def main():
    client = create_app().test_client()
    rnd = sig()
    archive = {}
    for mode in ("mechanical", "rlc"):
        for name, p in PRESETS.items():
            body = dict(p, start=0, samples=SAMPLES, mode=mode)
            response = client.post("/api/solve", json=body)
            assert response.status_code == 200, response.json
            key = "|".join(str(body[f]) for f in ("mode", "m", "c", "k", "y0", "v0", "end"))
            archive[key] = rnd(response.json)
    out = ROOT / "src" / "data" / "archive.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(archive, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size // 1024} KiB, {len(archive)} responses)")


if __name__ == "__main__":
    main()
