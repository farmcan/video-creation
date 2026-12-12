"""Generate small waveform previews from the locally archived voices."""
import array
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent
BARS = 64


def peaks(path):
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(path),
        "-ac", "1", "-ar", "12000", "-f", "s16le", "-",
    ])
    samples = array.array("h", pcm)
    values = []
    for i in range(BARS):
        chunk = samples[i * len(samples) // BARS:(i + 1) * len(samples) // BARS]
        values.append(sum(x * x for x in chunk) / len(chunk))
    peak = max(values)
    if not peak:
        raise ValueError(f"Silent clip: {path}")
    return "".join(f"{round(15 * (v / peak) ** 0.28):x}" for v in values)


if __name__ == "__main__":
    source = (ROOT / "voice-catalog.js").read_text()
    catalog = json.loads(source.split("=", 1)[1].strip().removesuffix(";"))
    waves = {
        clip["id"]: peaks(ROOT / clip["path"])
        for hero in catalog["heroes"]
        for variant in hero["variants"]
        for clip in variant["clips"]
    }
    for clip in catalog["effects"]:
        waves[clip["id"]] = peaks(ROOT / clip["path"])
    output = "globalThis.wangWaveforms = " + json.dumps(waves, indent=2) + ";\n"
    (ROOT / "voice-waveforms.js").write_text(output)
