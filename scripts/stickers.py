"""The public set uses only the approved PNGs. Keep old #art-* URLs stable."""
import base64
import hashlib
from html import escape
import json

GROUPS = (
    ('call', '摇人', range(33, 49)),
    ('basketball', '篮球', range(49, 65)),
    ('gym', '健身', range(65, 81)),
    ('snacks', '零卡', range(81, 97)),
    ('couple', '情侣', (1, 2, 3, 4, 97, 98, 99, 100)),
    ('life', '生活换装', range(5, 25)),
    ('office', '办公', range(25, 33)),
)


def render_stickers(root):
    edition = root / 'edition-100'
    titles = json.loads((edition / 'titles.json').read_text())
    assert len(titles) == len(set(titles)) == 100
    assert sorted(n for _, _, ids in GROUPS for n in ids) == list(range(1, 101))
    shortcuts, packs, digests = [], [], set()
    for key, label, ids in GROUPS:
        shortcuts.append(f'<a href="#art-{key}-01">{label} {len(ids)}</a>')
        cells = []
        for pos, n in enumerate(ids, 1):
            src = (root / key / 'main' / f'{pos:02}.png' if n <= 32 and n not in (3, 4, 32)
                   else edition / f'{n:03}.png')
            raw = src.read_bytes()
            assert raw.startswith(b'\x89PNG\r\n\x1a\n') and raw[16:24] == (240).to_bytes(4, 'big') * 2
            digests.add(hashlib.sha256(raw).digest())
            data = base64.b64encode(raw).decode()
            title = escape(titles[n-1])
            cells.append(
                f'<figure id="art-{key}-{pos:02}" data-number="{n:03}">'
                f'<img alt="{title}" loading="lazy" width="240" height="240" style="height:auto" '
                f'src="data:image/png;base64,{data}"><figcaption>{title}</figcaption></figure>'
            )
        opened = ' open' if key == 'call' else ''
        packs.append(f'<details class="pack"{opened}><summary>{label} · {len(ids)} 张</summary>'
                     f'<div>{"".join(cells)}</div></details>')
    assert len(digests) == len(titles)
    return (f'<h3 id="stickers" style="scroll-margin-top:90px">静态表情 · {len(titles)} 张</h3>'
            '<p class="note">点分类跳到第一张，点图片保存透明 PNG。手机也可以长按图片。</p>'
            f'<div class="links" style="margin-bottom:18px">{"".join(shortcuts)}</div>'
            + ''.join(packs))
