#!/usr/bin/env python3
"""Verify every bone/joint has a non-empty MP3 per language."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "assets" / "audio"
MANIFEST = AUDIO / "manifest.json"


def load_items() -> dict[str, list[int]]:
    if MANIFEST.is_file():
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    load_js = r"""
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(process.argv[1], 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const out = {};
for (const lang of sandbox.window.QUIZ_LANG_CODES) {
  out[lang] = sandbox.window.QUIZ_LOCALES[lang].items.map((it) => it.n).sort((a,b)=>a-b);
}
console.log(JSON.stringify(out));
"""
    raw = subprocess.check_output(
        ["node", "-e", load_js, str(ROOT / "assets" / "js" / "quiz-data.js")],
        text=True,
    )
    return json.loads(raw)


def main() -> int:
    expected = load_items()
    errors: list[str] = []
    for lang, ids in expected.items():
        for n in ids:
            path = AUDIO / lang / f"{n}.mp3"
            if not path.is_file():
                errors.append(f"missing {path.relative_to(ROOT)}")
            elif path.stat().st_size < 200:
                errors.append(f"empty {path.relative_to(ROOT)}")
    if errors:
        for e in errors:
            print(e, file=sys.stderr)
        return 1
    total = sum(len(v) for v in expected.values())
    print(f"OK: {total} MP3 files across {len(expected)} languages")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())