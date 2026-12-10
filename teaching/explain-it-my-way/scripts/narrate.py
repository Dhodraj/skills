# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["mlx-audio==0.6.10", "mlx-whisper==0.4.3", "soundfile"]
# ///
"""Read each caption aloud in the user's cloned voice, then check what was said.

Usage: uv run --script narrate.py CAPTIONS.json TOPIC PUBLIC_DIR [--only N ...] [--seed S] [--download]

Writes PUBLIC_DIR/TOPIC-beat-N.wav, one per caption, at -16 LUFS. Then a speech
recogniser listens to each clip. A clip that does not match its caption is read
again, up to TRIES times, and the closest reading is kept. Prints JSON; "check"
lists each clip that still differs. Everything runs on this Mac. The voice is ref.wav, with
its exact words in ref.txt, in $VOICE_DIR (default ~/voice-samples/voice).
"""
import argparse, difflib, gc, json, os, pathlib, re, shutil, subprocess, sys, tempfile

TTS = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit"
STT = "mlx-community/whisper-large-v3-turbo"
TRIES = 5
SOUND_ALIKE = {"cash": "cache", "clawed": "claude"}  # the recogniser cannot tell these apart
MIN_FREE = 15  # percent of memory; below this the Mac starts to stall


def check_memory(floor=MIN_FREE):
    out = subprocess.run(["memory_pressure"], capture_output=True, text=True).stdout
    free = int(re.search(r"free percentage: (\d+)%", out)[1])
    if free < floor:
        sys.exit(f"Stopped: only {free}% of memory is free. Close some apps and run again.")


def words(text):
    found = re.findall(r"[a-z0-9']+", text.lower().replace("%", " percent"))
    return [SOUND_ALIKE.get(w, w) for w in found]


def loudness(src, dst):
    """One gain for the whole clip, then a limiter on the peaks, so the voice keeps its dynamics."""
    run = lambda af, *out: subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", src, "-af", af, *out],
                                          check=True, capture_output=True, text=True).stderr
    m = json.loads(re.search(r"\{[^{}]*\}", run("loudnorm=print_format=json", "-f", "null", "-"))[0])
    run(f"volume={-16 - float(m['input_i'])}dB,aresample=192000,alimiter=limit=0.84:level=false", "-ar", "48000", "-c:a", "pcm_s16le", str(dst))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("captions"); ap.add_argument("topic"); ap.add_argument("public", type=pathlib.Path)
    ap.add_argument("--only", type=int, nargs="+", help="redo these beats only")
    ap.add_argument("--seed", type=int, default=0, help="another seed gives another reading")
    ap.add_argument("--download", action="store_true", help="fetch the models, about 5 GB")
    a = ap.parse_args()
    out, sys.stdout = sys.stdout, sys.stderr  # the model loader prints; keep stdout for the JSON
    voice = pathlib.Path(os.environ.get("VOICE_DIR", "~/voice-samples/voice")).expanduser()
    for f in (voice / "ref.wav", voice / "ref.txt"):
        if not f.is_file():
            sys.exit(f"No voice: {f} is missing.")
    texts = [c["caption"] if isinstance(c, dict) else c for c in json.load(open(a.captions))]
    beats = a.only or list(range(1, len(texts) + 1))
    if bad := [n for n in beats if not 1 <= n <= len(texts)]:
        sys.exit(f"No such beat: {bad}. The file has {len(texts)} captions.")
    a.public.mkdir(parents=True, exist_ok=True)

    if not a.download:
        os.environ["HF_HUB_OFFLINE"] = "1"  # set before huggingface_hub is imported
        from huggingface_hub import try_to_load_from_cache
        need = (TTS, "model.safetensors"), (TTS, "speech_tokenizer/model.safetensors"), (STT, "weights.safetensors")
        if not all(isinstance(try_to_load_from_cache(*f), str) for f in need):
            sys.exit("The voice models are not on this Mac (about 5 GB). Ask the user, then run again with --download.")
    import mlx.core as mx, mlx_whisper, numpy as np, soundfile as sf
    from mlx_audio.tts.utils import load_model
    from mlx_whisper.transcribe import ModelHolder
    mx.set_cache_limit(256 << 20)  # otherwise MLX keeps freed memory, several GB of it
    ref = dict(ref_audio=str(voice / "ref.wav"), ref_text=(voice / "ref.txt").read_text().strip())

    def speak(todo, seed, folder):
        check_memory(MIN_FREE + 12)  # loading the model takes about 3 GB
        model = load_model(TTS)
        for n in todo:
            check_memory()
            mx.random.seed(seed * 1000 + n)
            audio = np.concatenate([np.array(r.audio).reshape(-1) for r in model.generate(text=texts[n - 1], **ref)])
            sf.write(folder / "raw.wav", audio, model.sample_rate)
            loudness(str(folder / "raw.wav"), folder / f"{n}.wav")

    def listen(f):
        check_memory()
        return mlx_whisper.transcribe(str(f), path_or_hf_repo=STT, language="en")["text"].strip()

    best, todo = {}, beats  # best: beat -> (match from 0 to 1, words heard)
    with tempfile.TemporaryDirectory() as tmp:
        for attempt in range(TRIES):
            speak(todo, a.seed + attempt, pathlib.Path(tmp))
            gc.collect(); mx.clear_cache()  # one model in memory at a time
            for n in todo:
                heard = listen(pathlib.Path(tmp) / f"{n}.wav")
                match = difflib.SequenceMatcher(None, "".join(words(heard)), "".join(words(texts[n - 1])), autojunk=False).ratio()  # spacing does not count
                if n not in best or match > best[n][0]:
                    best[n] = match, heard
                    shutil.copyfile(pathlib.Path(tmp) / f"{n}.wav", a.public / f"{a.topic}-beat-{n}.wav")
            ModelHolder.model = None
            gc.collect(); mx.clear_cache()
            todo = [n for n in todo if best[n][0] < 1]
            if not todo:
                break
    seconds = sum(sf.info(a.public / f"{a.topic}-beat-{n}.wav").duration for n in beats)
    check = [{"beat": n, "caption": texts[n - 1], "heard": best[n][1]} for n in todo]
    print(json.dumps({"clips": len(beats), "seconds": round(seconds, 1), "check": check}, indent=1, ensure_ascii=False), file=out)


if __name__ == "__main__":
    main()
