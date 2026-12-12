"""Render reviewed beach illustrations. No local references or media folders."""
import base64
import hashlib
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "ip/wang/beach"
IMAGES = (
    ("interview", "项羽 · 码头街采", "竖版特写", "96e7676bc053b2a55bece9d6084efeb58deaca774c59b5267a1405887f22d4b9"),
    ("xiang-yu", "项羽 · 海滩派对", "透明全身图", "5b7238cd4d9da4cb6d0f7032f8057cd4a74ad1645b51db6baa6b9e8dde7550db"),
    ("lineup", "海滩五人组", "透明设定图", "a6df7f649efd8dcffe305c5c204dfc9fcd8e721b45e5aca9444db72aedf6cb6d"),
)


def render_beach():
    cards = []
    for key, name, detail, digest in IMAGES:
        file = ART / (key + ".png")
        assert file.resolve() == file
        raw = file.read_bytes()
        assert hashlib.sha256(raw).hexdigest() == digest, file.name
        assert raw.startswith(b"\x89PNG\r\n\x1a\n")
        w, h = unpack(">II", raw[16:24])
        data = base64.b64encode(raw).decode("ascii")
        cards.append(f"""<figure class="tide-{key}">
<button type="button" class="tide-view" aria-label="放大查看{name}" aria-haspopup="dialog">
<img loading="lazy" decoding="async" width="{w}" height="{h}" alt="{name}" src="data:image/png;base64,{data}">
</button>
<figcaption><div><b>{name}</b><small>{detail}　{w} × {h}</small></div>
<a download="wang-{key}.png" aria-label="下载{name}原图">下载 PNG ↓</a></figcaption></figure>""")
    return f"""<section class="page" id="wang" aria-label="王者荣耀海滩图集">
<div class="tide-top"><a href="#game">← 游戏创意</a><span>王者荣耀　/　AI 同人设定</span></div>
<h2>峡谷海滩派对</h2>
<div class="tide-grid">{''.join(cards)}</div>
<p class="tide-names">项羽 · 海滩派对　 /　 夏侯惇 · 乘风破浪　 /　 哪吒 · 热血海滩　 /　 李元芳 · 逐浪之夏　 /　 钟无艳 · 海滩丽影</p>
<dialog id="tide-zoom" aria-labelledby="tide-title">
<div><b id="tide-title"></b><button type="button" aria-pressed="false">原尺寸</button>
<a>下载 PNG</a><button type="button" aria-label="关闭大图">×</button></div>
<div class="tide-scroll"><img alt=""></div>
</dialog></section>"""
