#!/usr/bin/env python3
"""Build offline VOICEVOX Nemo packs from the app's speech corpus.

Install voicevox_core 0.17.0 and imageio-ffmpeg in a separate virtualenv; point
--runtime at the official downloader's output. See src/voices/README.md.
Only the resulting audio, manifest and license notice are shipped to users.
"""

import argparse
import concurrent.futures
import hashlib
import io
from importlib.metadata import version
import json
from pathlib import Path
import re
import subprocess
import tempfile
import time
import wave


ROOT = Path(__file__).resolve().parent.parent
VOICES = [
    {"id": "nemo-female1", "name": "やさしい声（女声1）", "description": "やわらかく、親しみやすい声", "styleId": 10005},
    {"id": "nemo-female2", "name": "はっきりした声（女声2）", "description": "明るく、はっきり聞こえる声", "styleId": 10007},
    {"id": "nemo-male1", "name": "おだやかな声（男声1）", "description": "落ち着いた、低めの声", "styleId": 10001},
]
CONFIG = {"core": "0.17.0", "model": "0.16.3/n0.vvm", "speed": 0.95,
          "sampleRate": 24000, "vbrQuality": 7, "prePause": 0.06, "postPause": 0.12,
          "encodingVersion": 2}
# GitHub refuses a push with a file over 100 MiB, so a voice is several files.
# tools/bundle-voices.cjs fails the build at the same size.
MAX_FILE = 60 * 1048576


def phrase_key(text):
    return re.sub(r"[。！？!?]+$", "", re.sub(r"\s+", "", text))


# Words the engine's dictionary takes for others, with what it said: found by comparing its
# reading of every line of the third lap with the line.
READINGS = [
    (r"欲しいのは", "欲しいのわ"),                         # ホシイノハイチワ
    (r"カジッチュ", "カジッちゅ"), (r"ネマシュ", "ねましゅ"), (r"バチュル", "ばちゅる"),   # カジッチユ, ネマシユ, バチユル
    (r"ヘラクロス", "へらくろす"),                          # エラクロス
    (r"パフュートン", "パヒュートン"),                      # the engine has no フュ, and said パフユートン
    (r"さんじはん", "三時半"),                          # サンジワン
    (r"(いっ|に|さん|よん|ご|ろく|なな|はっ|きゅう|じゅっ|なん)さつ", r"\1サツ"),   # ゴサッ
    (r"黄色", "きいろ"),                                # オウショク
    (r"いちの間", "いちのあいだ"),                       # イチノカン
    (r"飲み場", "飲みば"),                              # ミズノミジョウ
    (r"一こ", "一個"),                                  # イチコ
    (r"前と後で", "まえとあとで"),                       # ゼントゴデ
    (r"ナッシー", "ナッシイ"),                           # ナッスィー
    (r"木の実", "きのみ"),                              # コノミ
    (r"前と後を", "まえとあとを"),                       # ゼントゴオ
    (r"(?<![三四])角が、", "かどが、"),                             # カクガ
    (r"長四角", "ながしかく"),                           # チョウシカク
    (r"色板", "いろいた"),                               # イロバン
    (r"注いだ", "そそいだ"),                             # チュウイダ
    (r"ななほだ", "ナナホだ"),                           # ナナオダ
    (r"([0-9]+)がつ([0-9]+)にち", r"\1月\2日"),          # ヨンガツヨンニチ
    (r"([0-9]+)がつ", r"\1月"),
    (r"([0-9]+)にち", r"\1日"),
    (r"7にん", "ななにん"),
    (r"([0-9]+)にん", r"\1人"),
    (r"([0-9０-９])／([0-9０-９])もん", r"\2もんちゅう\1もん"),
    (r"同じきのみ", "おなじきのみ"),                      # ドオジキノミ
    (r"([0-9]+)じ(?=はん|の|を|に)", r"\1時"),
    (r"−は", "ひくは"),                                 # not read at all
    (r"＋[1１]や−[1１]", "たすいちや、ひくいち"),
    (r"いくつ分", "いくつぶん"),                          # イクツフン
    (r"長押し", "ながおし"),                             # ナガオシシシ
    (r"ははのひ", "母の日"),                             # ワワノヒ
    (r"並べてね", "ならべてね"),                          # ナベテネ
    (r"を、通ってみ", "を、とおってみ"),                   # カヨッテ
    (r"一マス", "ひとマス"), (r"二マス", "ふたマス"),        # イチマス
    (r"十こ", "十個"),                                  # ジュウコ
    (r"描い", "かい"),                                  # エガイタ
    (r"よんにん", "四人"),
    (r"(?<=、)はっぽ", "ハッポ"), (r"のははっ", "のは、ハッ"),  # ワッポ
    (r"→", "、"),
    (r"◯といくつ", "まるといくつ"),                       # トイクツ
    *[(emoji + "\ufe0f?は", name + "は、") for emoji, name in {
        "⚽": "ボール", "🏀": "ボール", "⏰": "目覚まし時計", "🍪": "クッキー", "🍩": "ドーナツ", "🍕": "ピザ", "🍙": "おにぎり",
        "📐": "三角定規", "📕": "本", "📱": "スマホ", "📺": "テレビ", "🖼": "がくぶち", "🪟": "窓"}.items()],
]


def synthesis_text(text):
    """What the engine is given, where the kana of the line itself comes out wrong.

    れい alone is taken for 例 and said flat; 零 gives the number its own accent. はち after a
    comma or a noun is read as the particle は: 「いちとななで、はち」 said わち.
    """
    text = re.sub(r"(?<![きぞ])れい", "零", text.lstrip("、"))
    for wrong, right in READINGS:
        text = re.sub(wrong, right, text)
    if phrase_key(text) == "ピチュー":   # by itself 男声1 says it with no voice at all
        return text.replace("ピチュー", "ピチュウ")
    return re.sub(r"はち(?!が[いう])", "ハチ", text)


# By itself「く」(nine, counting up) is so short that 男声1 only breathes it.
VOWEL_LENGTH = {"く": 0.16}


def read_pack(voice, source):
    """Every recording of a voice in a manifest, by key. Offsets run on through its files."""
    data = b""
    for part in voice.get("files") or [voice]:   # one file per voice until 2026-12-28
        audio = (Path(source) / Path(part["file"]).name).read_bytes()
        if len(audio) != part["bytes"] or hashlib.sha256(audio).hexdigest() != part["sha256"]:
            raise RuntimeError("The pack does not match its manifest: " + part["file"])
        data += audio
    return {key: data[offset:offset + length] for key, (offset, length) in voice["clips"].items()}


def split_clips(clips):
    """(key, audio) pairs in order, as few and as even runs as fit MAX_FILE each."""
    total = sum(len(audio) for _, audio in clips)
    for count in range(max(1, -(-total // MAX_FILE)), len(clips) + 1):
        parts, done = [[] for _ in range(count)], 0
        for key, audio in clips:
            parts[min(count - 1, done * count // total)].append((key, audio))
            done += len(audio)
        if all(parts) and all(sum(len(audio) for _, audio in part) <= MAX_FILE for part in parts):
            return parts
    raise RuntimeError(f"The recordings do not fit files of {MAX_FILE / 1048576:.0f} MiB")


def write_pack(voice, clips, output):
    """Write the files of one voice, and return its entry in the manifest."""
    files, offsets, offset = [], {}, 0
    for part in split_clips(clips):
        data = b"".join(audio for _, audio in part)
        digest = hashlib.sha256(data).hexdigest()
        filename = voice["id"] + "-" + digest[:12] + ".bin"
        atomic_write(Path(output) / filename, data)
        files.append({"file": "voices/" + filename, "bytes": len(data), "sha256": digest})
        for key, audio in part:
            offsets[key] = [offset, len(audio)]
            offset += len(audio)
    print(voice["id"] + ": " + ", ".join(f"{f['bytes'] / 1048576:.1f} MiB" for f in files), flush=True)
    return {**voice, "files": files, "bytes": offset, "clips": offsets}


def add_to_pack(voice, old, clips, output):
    """The shipped files of a voice as they are, and the new recordings in files of their own.

    A tablet that has the voice then fetches only the new files, and git keeps no second
    copy of the old ones. A line recorded again is played from the new file; the bytes of
    its old recording stay where they are, listed as "retired", until the next --repack.
    """
    again = {key for key, _ in clips}
    kept = {key: place for key, place in old["clips"].items() if key not in again}
    retired = old.get("retired", []) + [place for key, place in old["clips"].items() if key in again]
    new = write_pack(voice, clips, output)
    entry = {**voice, "files": old["files"] + new["files"], "bytes": old["bytes"] + new["bytes"],
             **({"retired": retired} if retired else {}),
             "clips": {**kept, **{key: [old["bytes"] + offset, length] for key, (offset, length) in new["clips"].items()}}}
    if read_pack(entry, output) != {**read_pack(old, output), **dict(clips)}:
        raise RuntimeError("Adding changed a recording: " + voice["id"])
    return entry


def write_manifest(voices, output):
    manifest = {"version": 2, "credit": "VOICEVOX Nemo", "generation": CONFIG, "voices": voices}
    atomic_write(output / "manifest.json", (json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n").encode())
    print("Wrote " + str(output / "manifest.json"), flush=True)
    used = {Path(part["file"]).name for voice in voices for part in voice["files"]}
    for old in sorted(p.name for p in output.glob("nemo-*.bin") if p.name not in used):
        print("No longer used, delete before committing: " + str(output / old), flush=True)


def repack(output):
    """Lay the shipped recordings out again, byte for byte; nothing is recorded."""
    manifest = json.loads((output / "manifest.json").read_text())
    if manifest["generation"] != CONFIG:
        raise RuntimeError("These packs were recorded with other settings")
    voices = []
    for voice in VOICES:
        old = next(v for v in manifest["voices"] if v["id"] == voice["id"])
        clips = read_pack(old, output)
        voices.append(write_pack(voice, list(clips.items()), output))
        if read_pack(voices[-1], output) != clips:
            raise RuntimeError("Repacking changed a recording: " + voice["id"])
    write_manifest(voices, output)


def previous_clips(voice, phrases, source):
    """Clips already in the shipped pack, for the phrases whose spoken text is unchanged."""
    if source is None:
        return {}
    source = Path(source)
    manifest = json.loads((source / "manifest.json").read_text())
    if manifest["generation"] != CONFIG:
        return {}
    old = next(v for v in manifest["voices"] if v["id"] == voice["id"])
    clips = read_pack(old, source)
    texts = {p["key"]: p["text"] for p in json.loads((source / "phrases.json").read_text())["phrases"]}
    return {p["key"]: clips[p["key"]] for p in phrases
            if p["key"] in clips and texts.get(p["key"]) == p["text"] == synthesis_text(p["text"])}


def encode_mp3(encoder, wav):
    """One recording as a small MP3 of its own.

    The bit rate varies, so the file has to say how long it is (the Xing header). Without
    that, Apple's decoder guesses from the first frames, up to a third too short, and Safari
    could cut the end off. ffmpeg can write the header only into a file, not into a pipe.
    """
    with tempfile.TemporaryDirectory() as folder:
        target = Path(folder) / "clip.mp3"
        subprocess.run([
            encoder, "-v", "error", "-nostdin", "-i", "pipe:0", "-map_metadata", "-1",
            "-ac", "1", "-ar", str(CONFIG["sampleRate"]), "-c:a", "libmp3lame",
            "-q:a", str(CONFIG["vbrQuality"]), "-write_xing", "1", "-id3v2_version", "0", str(target)
        ], input=wav, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
        encoded = target.read_bytes()
    if b"Xing" not in encoded[:64]:
        raise RuntimeError("The recording does not say how long it is")
    return encoded


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as target:
        target.write(data)
        temporary = Path(target.name)
    temporary.replace(path)


def generate_voice(voice, phrases, runtime, output, cache, threads, previous=None, add_to=None):
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
    import imageio_ffmpeg

    runtime, output, cache = Path(runtime), Path(output), Path(cache)
    libraries = list((runtime / "onnxruntime/lib").glob("*voicevox_onnxruntime*"))
    libraries = [p for p in libraries if p.suffix in (".dylib", ".dll") or ".so" in p.name]
    if not libraries:
        raise RuntimeError("VOICEVOX ONNX Runtime library not found in " + str(runtime))
    synthesizer = Synthesizer(Onnxruntime.load_once(filename=str(sorted(libraries)[0])),
                             OpenJtalk(runtime / "dict/open_jtalk_dic_utf_8-1.11"),
                             acceleration_mode="CPU", cpu_num_threads=threads)
    with VoiceModelFile.open(runtime / "models/vvms/n0.vvm") as model:
        synthesizer.load_voice_model(model)
    encoder = imageio_ffmpeg.get_ffmpeg_exe()
    cache.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=True)
    clips, size, reused = [], 0, 0
    kept = previous_clips(voice, phrases, previous)
    started = time.monotonic()
    for index, phrase in enumerate(phrases):
        vowel = VOWEL_LENGTH.get(phrase["key"])
        cache_key = hashlib.sha256(json.dumps(
            {"config": CONFIG, "style": voice["styleId"], "text": synthesis_text(phrase["text"]),
             **({"vowel": vowel} if vowel else {})},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        clip_file = cache / (cache_key + ".mp3")
        if phrase["key"] in kept:
            encoded = kept[phrase["key"]]
            reused += 1
        elif clip_file.exists():
            encoded = clip_file.read_bytes()
            reused += 1
        else:
            query = synthesizer.create_audio_query(synthesis_text(phrase["text"]), voice["styleId"])
            if vowel:
                for mora in (m for part in query.accent_phrases for m in part.moras):
                    mora.vowel_length = max(mora.vowel_length, vowel)
            query.speed_scale = CONFIG["speed"]
            query.pre_phoneme_length = CONFIG["prePause"]
            query.post_phoneme_length = CONFIG["postPause"]
            query.output_sampling_rate = CONFIG["sampleRate"]
            query.output_stereo = False
            wav = synthesizer.synthesis(query, voice["styleId"])
            with wave.open(io.BytesIO(wav)) as audio:
                if audio.getnframes() < 1200 or audio.getnchannels() != 1:
                    raise RuntimeError("Unexpected generated audio for " + phrase["key"])
            encoded = encode_mp3(encoder, wav)
            if len(encoded) < 100:
                raise RuntimeError("Empty encoded audio for " + phrase["key"])
            atomic_write(clip_file, encoded)
        clips.append((phrase["key"], encoded))
        size += len(encoded)
        if (index + 1) % 100 == 0 or index + 1 == len(phrases):
            print(f"{voice['id']}: {index + 1}/{len(phrases)} ({reused} cached), "
                  f"{time.monotonic() - started:.0f}s, {size / 1048576:.1f} MiB", flush=True)
    return add_to_pack(voice, add_to, clips, output) if add_to else write_pack(voice, clips, output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runtime", type=Path, help="needed unless --repack")
    parser.add_argument("--repack", action="store_true",
                        help="only divide the recordings in --output into files again, without recording")
    parser.add_argument("--add", action="store_true",
                        help="record only the phrases the packs in --output lack, into files of their own")
    parser.add_argument("--redo", nargs="+", default=[], metavar="KEY",
                        help="with --add: also record these keys of the corpus again, after a change to READINGS")
    parser.add_argument("--corpus", type=Path, default=ROOT / "src/voices/phrases.json")
    parser.add_argument("--output", type=Path, default=ROOT / "src/voices")
    parser.add_argument("--cache", type=Path, default=Path(tempfile.gettempdir()) / "math-youji-voice-cache")
    parser.add_argument("--previous", type=Path,
                        help="a folder with the shipped manifest.json, phrases.json and packs: only changed phrases are recorded")
    parser.add_argument("--jobs", type=int, default=3)
    parser.add_argument("--threads", type=int, default=2)
    args = parser.parse_args()
    if args.redo and not args.add:
        parser.error("--redo goes with --add")
    if args.repack:
        repack(args.output)
        return
    if args.runtime is None:
        parser.error("--runtime is required to record")
    if version("voicevox-core") != CONFIG["core"] or version("imageio-ffmpeg") != "0.6.0":
        raise RuntimeError("Use voicevox-core 0.17.0 and imageio-ffmpeg 0.6.0 so cached audio stays reproducible")
    corpus = json.loads(args.corpus.read_text())
    phrases = sorted(corpus["phrases"], key=lambda p: p["key"])
    if not phrases or len({p["key"] for p in phrases}) != len(phrases):
        raise ValueError("Speech corpus must contain unique nonempty phrases")
    for phrase in phrases:
        if not phrase["key"] or phrase["key"] != phrase_key(phrase["text"]):
            raise ValueError("Invalid corpus key: " + str(phrase))
    shipped = {}
    if args.add:
        manifest = json.loads((args.output / "manifest.json").read_text())
        if manifest["generation"] != CONFIG:
            raise RuntimeError("These packs were recorded with other settings")
        shipped = {voice["id"]: voice for voice in manifest["voices"]}
        keys = [set(voice["clips"]) for voice in shipped.values()]
        gone = keys[0] - {p["key"] for p in phrases}
        if gone or any(k != keys[0] for k in keys):
            raise RuntimeError(f"{len(gone)} recordings are no longer in the corpus; record without --add")
        unknown = set(args.redo) - {p["key"] for p in phrases}
        if unknown:
            raise RuntimeError("Not in the corpus: " + ", ".join(sorted(unknown)))
        phrases = [p for p in phrases if p["key"] not in keys[0] or p["key"] in args.redo]
        if not phrases:
            raise RuntimeError("Nothing to add")
    print(f"Generating {len(phrases)} phrases in {len(VOICES)} voices", flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=max(1, min(args.jobs, len(VOICES)))) as workers:
        futures = [workers.submit(generate_voice, voice, phrases, args.runtime, args.output,
                                  args.cache, max(1, args.threads), args.previous, shipped.get(voice["id"])) for voice in VOICES]
        voices = [future.result() for future in futures]
    write_manifest(voices, args.output)


if __name__ == "__main__":
    main()
