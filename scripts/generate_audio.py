#!/usr/bin/env python3
"""Pre-generate natural-voice MP3 clips for skeleton quiz items (edge-tts + ffmpeg)."""
from __future__ import annotations

import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUIZ_DATA = ROOT / "assets" / "js" / "quiz-data.js"
OUT_DIR = ROOT / "assets" / "audio"

VOICES = {
    "es": ("es-ES-XimenaNeural", "-8%"),
    "en": ("en-US-AvaNeural", "+0%"),
    "ru": ("ru-RU-SvetlanaNeural", "+0%"),
}

LOAD_JS = r"""
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(process.argv[1], 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const locales = sandbox.window.QUIZ_LOCALES;
const langs = sandbox.window.QUIZ_LANG_CODES;
const result = {};
for (const lang of langs) {
  result[lang] = locales[lang].items
    .slice()
    .sort((a, b) => a.n - b.n)
    .map((it) => ({ n: it.n, d: it.d }));
}
console.log(JSON.stringify(result));
"""


def load_items() -> dict[str, list[dict]]:
    raw = subprocess.check_output(["node", "-e", LOAD_JS, str(QUIZ_DATA)], text=True)
    return json.loads(raw)


def display_to_speech(display: str, lang: str) -> str:
    s = display.strip()
    s = re.sub(r"\s+", " ", s)
    if lang == "es":
        s = s.replace(" / ", " o ")
    elif lang == "en":
        s = s.replace(" / ", " or ")
    elif lang == "ru":
        s = s.replace(" / ", " или ")
    if "(" in s and ")" in s:
        s = re.sub(r"\s*\(\s*", ", ", s)
        s = s.replace(")", "")
    # Title-style labels → sentence case for warmer TTS
    if lang == "ru":
        s = s[0].upper() + s[1:].lower() if s else s
    else:
        s = s[0].upper() + s[1:].lower() if s else s
    return s


def ffmpeg_to_mono_64k(src: Path, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(src),
            "-ac",
            "1",
            "-b:a",
            "64k",
            str(dest),
        ],
        check=True,
        capture_output=True,
    )


async def synthesize_one(
    text: str, voice: str, rate: str, dest: Path, tmp: Path
) -> None:
    import edge_tts

    if dest.is_file() and dest.stat().st_size >= 200:
        return
    last_err: Exception | None = None
    for attempt in range(5):
        try:
            communicate = edge_tts.Communicate(text, voice, rate=rate)
            await communicate.save(str(tmp))
            ffmpeg_to_mono_64k(tmp, dest)
            return
        except Exception as exc:  # noqa: BLE001 — retry edge-tts flakes
            last_err = exc
            await asyncio.sleep(1.5 * (attempt + 1))
    raise last_err  # type: ignore[misc]


async def main() -> int:
    try:
        import edge_tts  # noqa: F401
    except ImportError:
        print("Install edge-tts: pip install edge-tts", file=sys.stderr)
        return 1

    items_by_lang = load_items()
    tmp_dir = ROOT / ".audio-tmp"
    tmp_dir.mkdir(exist_ok=True)

    tasks_meta: list[tuple[str, int, str, Path]] = []
    for lang, items in items_by_lang.items():
        voice, rate = VOICES[lang]
        lang_dir = OUT_DIR / lang
        for it in items:
            n = it["n"]
            text = display_to_speech(it["d"], lang)
            dest = lang_dir / f"{n}.mp3"
            tasks_meta.append((lang, n, text, dest))

    async def run_all() -> None:
        for lang, n, text, dest in tasks_meta:
            voice, rate = VOICES[lang]
            tmp = tmp_dir / f"{lang}-{n}.raw.mp3"
            if dest.is_file() and dest.stat().st_size >= 200:
                continue
            print(f"  [{lang}] {n}: {text[:60]}{'…' if len(text) > 60 else ''}")
            await synthesize_one(text, voice, rate, dest, tmp)
            await asyncio.sleep(0.8)

    print(f"Generating {len(tasks_meta)} clips → {OUT_DIR}")
    await run_all()

    for _, _, _, dest in tasks_meta:
        if not dest.is_file() or dest.stat().st_size < 200:
            print(f"Missing or empty: {dest}", file=sys.stderr)
            return 1

    # cleanup tmp
    for f in tmp_dir.glob("*"):
        f.unlink()
    tmp_dir.rmdir()

    manifest = {
        lang: [it["n"] for it in items_by_lang[lang]]
        for lang in items_by_lang
    }
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )
    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))