#!/usr/bin/env python3
"""Build a local, single-clock A/B video comparison. No non-stdlib dependencies."""
import argparse
import json
import math
import subprocess
import tempfile
from fractions import Fraction
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-n", *map(str, args)], check=True)


def inspect(file):
    require(file.is_file(), f"找不到视频 {file}")
    streams = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", file
    ]))["streams"]
    video = next((s for s in streams if s["codec_type"] == "video"), None)
    require(video, f"{file.name} 缺少视频轨")
    audio = next((s for s in streams if s["codec_type"] == "audio"), None)
    require(video.get("sample_aspect_ratio", "1:1") in ("1:1", "N/A", "0:1"),
            "请先转换为方形像素再比较")
    require(video.get("color_transfer") not in ("smpte2084", "arib-std-b67"),
            "预览使用 SDR，请先将两路 HDR 统一转换至 SDR")
    w, h = video["width"], video["height"]
    if any(item.get("rotation", 0) % 180 for item in video.get("side_data_list", [])):
        w, h = h, w
    # Check presentation time, not just average fps. B frames can be stored out of order.
    timestamps = sorted(float(line) for line in subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "packet=pts_time", "-of", "default=nw=1:nk=1", file
    ], text=True).splitlines() if line.strip())
    require(len(timestamps) >= 2, "至少需要两个可定位视频帧")
    rate = Fraction(video["r_frame_rate"])
    require(rate > 0 and all(abs((t-timestamps[0])*float(rate) - i) < .1
                             for i, t in enumerate(timestamps)),
            f"{file.name} 不是恒定帧率，请先对齐时间轴")
    return w, h, rate, len(timestamps), audio, timestamps[0]


def coords(value, lengths):
    points = [float(x) for x in value.split(",")]
    require(len(points) in lengths and all(0 <= x <= 1 for x in points),
            "区域坐标须在 0 到 1 之间")
    return points


def plan(opts, width, height, count, initial):
    roi = coords(opts.roi, (2, 4))
    # Default 2x horizontal crop with a 3:2 detail panel, including for landscape.
    fw = min(.5, 1.5*height/width)
    fw, fh = roi[2:] or (fw, fw*width/height/1.5)
    require(fw * width >= 2 and fh * height >= 2, "局部尺寸至少为 2×2 像素")
    points = {}
    for item in opts.preset or [f"{initial}:起播位置"]:
        parts = item.split(":", 2)
        require(len(parts) >= 2 and parts[1].strip(), "定格格式为 帧号:名称 或 帧号:名称:x,y")
        index = int(parts[0])
        require(0 <= index < count and index not in points, f"定格帧越界或重复 {index}")
        center = coords(parts[2], (2,)) if len(parts) == 3 else roi[:2]
        points[index] = (parts[1], *center)
    return (fw, fh), points


def window(w, h, size, points):
    rw, rh = (round(x * fraction) for x, fraction in zip((w, h), size))
    require(min(rw, rh) >= 2, "局部区域太小")
    def pos(x, width, crop):
        return max(0, min(width-crop, round(x*width - crop/2)))
    anchors = {n: (pos(x,w,rw), pos(y,h,rh)) for n, (_,x,y) in points.items()}
    return rw, rh, anchors


def interpolate(anchors, axis):
    """Use the same anchor pixels in the animated crop and the native PNGs."""
    keys = sorted(anchors)
    expr = str(anchors[keys[-1]][axis])
    for a, b in reversed(list(zip(keys, keys[1:]))):
        start = anchors[a][axis]
        delta = anchors[b][axis]-start
        if delta:
            expr = f"if(lt(n,{b}),{start}+{delta}*max(n-{a},0)/{b-a},{expr})"
        elif expr != str(start):
            expr = f"if(lt(n,{b}),{start},{expr})"
    return expr


def stills(src, out, side, crop):
    rw, rh, anchors = crop
    filters = [f"[0:v:0]split={len(anchors)}" + "".join(f"[s{i}]" for i in anchors)]
    outputs = []
    for i, (x, y) in anchors.items():
        filters.append(f"[s{i}]select='eq(n,{i})',crop={rw}:{rh}:{x}:{y}:exact=1,format=rgb24[p{i}]")
        outputs += ["-map", f"[p{i}]", "-frames:v", "1", "-threads", "1", out/f"{side}{i}.png"]
    ffmpeg("-threads", 2, "-i", src, "-filter_complex_threads", 2,
           "-filter_complex", ";".join(filters), *outputs)
    require(all((out/f"{side}{i}.png").is_file() for i in anchors), "定格帧解码失败")


def build(opts, out):
    sources = [opts.before.resolve(), opts.after.resolve()]
    a, b = info = [inspect(f) for f in sources]
    w, h, rate, count = a[:4]
    require(a[2:4] == b[2:4], "两路帧率或帧数不同，请先对齐")
    require(abs(w*b[1]-h*b[0]) <= max(h, b[1]), "两路画幅比例不同，请先统一构图")
    initial = round(opts.start*float(rate))
    require(0 <= opts.start < count/float(rate), "起播秒数超出视频范围")
    initial = min(initial, count-1)
    size, points = plan(opts, w, h, count, initial)
    windows = [window(*meta[:2], size, points) for meta in info]
    # Pack both full views and both details in one H.264 track. One decoded
    # video frame thus contains all four views, including during seeking.
    aspect = w/h
    detail_aspect = size[0]*aspect/size[1]
    def even(v):
        return max(2, 2*round(v/2))
    pw = even(min(720, 960*aspect, 900*detail_aspect, w, b[0]))
    ph, dh = even(pw/aspect), even(pw/detail_aspect)
    filters = []
    for j, (rw, rh, keys) in enumerate(windows):
        filters += [
            f"[{j}:v:0]settb={rate.denominator}/{rate.numerator},setpts=N,split[u{j}][v{j}]",
            f"[u{j}]scale={pw}:{ph}:flags=lanczos,setsar=1,format=yuv420p[t{j}]",
            f"[v{j}]crop={rw}:{rh}:'{interpolate(keys,0)}':'{interpolate(keys,1)}':exact=1,"
            f"scale={pw}:{dh}:flags=lanczos,setsar=1,format=yuv420p[d{j}]"
        ]
    filters.append(f"[t0][t1][d0][d1]xstack=inputs=4:layout=0_0|{pw}_0|0_{ph}|{pw}_{ph}:shortest=1[v]")
    side = {"auto": 0 if a[4] else 1 if b[4] else None,
            "before": 0, "after": 1, "none": None}[opts.audio]
    audio = ["-an"]
    if side is not None:
        stream = info[side][4]
        require(stream, "所选视频没有音轨，可用 --audio none")
        offset = float(stream.get("start_time", 0))-info[side][5]
        length = count/float(rate)
        audio = ["-map", f"{side}:a:0"]
        if stream["codec_name"] == "aac" and abs(offset) < .001 and abs(float(stream.get("duration", 0))-length) < .5/float(rate):
            audio += ["-c:a", "copy"]
        else:
            audio += ["-af", f"asetpts=PTS-STARTPTS+({offset})/TB,aresample=async=1:first_pts=0,atrim=duration={length}",
                      "-c:a", "aac", "-b:a", "192k"]
    ffmpeg("-threads", 2, "-i", sources[0], "-threads", 2, "-i", sources[1],
           "-filter_complex_threads", 2, "-filter_complex", ";".join(filters),
           "-map", "[v]", *audio, "-map_metadata", -1, "-map_chapters", -1,
           "-c:v", "libx264", "-crf", 15, "-threads", 4, "-preset", "veryfast",
           "-g", max(1, round(rate)), "-force_key_frames", initial/float(rate),
           "-r", str(rate), "-pix_fmt", "yuv420p", "-movflags", "+faststart", out/"pair.mp4")
    result = inspect(out/"pair.mp4")
    require(result[:4] == (2*pw, ph+dh, rate, count) and bool(result[4]) == (side is not None),
            "导出视频的尺寸、帧率、帧数或声音与预期不符")
    ffmpeg("-i", out/"pair.mp4", "-vf", f"select='eq(n,{initial})'", "-frames:v", 1,
           "-q:v", 2, out/"start.jpg")
    for src, k, crop in zip(sources, "ab", windows):
        stills(src, out, k, crop)
    config = dict(title=opts.title, note=opts.note, labels=[
        opts.left_label or f"原版 {w}×{h}", opts.right_label or f"对照 {b[0]}×{b[1]}"],
        fps=float(rate), count=count, start=initial, width=pw, height=ph, detail=dh,
        zoom=round(1/size[0], 2), audio=side, presets=[[n, v[0]] for n,v in points.items()])
    page = Path(__file__).with_name("template.html").read_text(encoding="utf-8")
    data = json.dumps(config, ensure_ascii=False).replace("<", r"\u003c")
    (out/"index.html").write_text(page.replace("__CONFIG__", data), encoding="utf-8")
    (out/".gitignore").write_text("*\n")
    print(f"{count} 帧 · {rate} fps · 起播帧 {initial} · {len(points)} 个定格")


def main():
    cli = argparse.ArgumentParser(description="将同帧、同构图的两段视频制成可滑动对比的本地页面")
    for name in ("before", "after", "out"):
        cli.add_argument("--"+name, required=True, type=Path)
    cli.add_argument("--start", type=float, default=0, help="起播秒数，取最近视频帧")
    cli.add_argument("--roi", default="0.5,0.5", help="归一化中心 x,y 或中心和宽高 x,y,w,h")
    cli.add_argument("--preset", action="append", help="帧号:标题[:x,y]，从 0 计，可重复")
    cli.add_argument("--audio", choices=("auto", "before", "after", "none"), default="auto")
    cli.add_argument("--title", default="同帧画质对比")
    cli.add_argument("--left-label")
    cli.add_argument("--right-label")
    cli.add_argument("--note", default="")
    opts = cli.parse_args()
    dest = opts.out.resolve()
    try:
        require(not dest.exists() or (dest.is_dir() and not any(dest.iterdir())), "请选择全新或空的输出目录")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".compare-", dir=dest.parent) as temp:
            build(opts, Path(temp))
            Path(temp).rename(dest)
        print(dest/"index.html")
    except (OSError, ValueError, ZeroDivisionError, OverflowError, subprocess.CalledProcessError) as error:
        cli.error(str(error))


if __name__ == "__main__":
    main()
