"""Render only reviewed public entries, hand-drawn portraits and their source links."""
from pathlib import Path
from html import escape as h
import base64,json,re
ROOT=Path(__file__).resolve().parents[1]
IDEAS=json.loads((ROOT/'projects/idea-bank.json').read_text())
def render(garden,cast,family):
    names={b['id']:b['name'] for b in garden['beds']}
    palette={b['id']:b['color'] for b in garden['beds']}
    options=''.join(f'<option value="{k}">{h(name)}</option>' for k,name in names.items())
    assert len({c['id'] for c in IDEAS})==len(IDEAS)
    bank=''
    for r in IDEAS:
        k=r['bed']
        assert r['stage'] in ['灵感','试稿','作品','研究']
        bank+=f"""<article id="seed-{r['id']}" data-bed="{k}" data-stage="{h(r['stage'])}" style="--petal:{palette[k]}"><small>{h(names[k])} · {h(r['stage'])}</small><h3>{h(r['title'])}</h3>
<p>{h(r['hook'])}</p><details><summary>下一步</summary><p class="todo">{h(r['next'])}</p></details>
<button class="startFrom">接着写 ↗</button></article>"""
    seeds=(ROOT/'site/garden/ideas.html').read_text().replace('@OPTIONS@',options).replace('@BANK@',bank)
    bios=''
    for r in cast:
        group='duo' if r['id'].startswith('bro') else r['group']
        svg=(family/r['art']).resolve()
        assert svg.is_relative_to(family.parent) and svg.suffix=='.svg'
        art=base64.b64encode(svg.read_bytes()).decode()
        bios+=f"""<details id="actor-{r['id']}" class="actor" data-group="{group}"><summary><img alt="{h(r['name'])}" width="180" height="150" src="data:image/svg+xml;base64,{art}">
<b>{h(r['name'])}</b><small>{h(r['species'])}</small><span>「{h(r['joke'])}」</span></summary>
<div><a href="{h(r['taxonomy'])}" target="_blank" rel="noopener"><i>{h(r['scientific'])} ↗</i></a>
<p>{h(r['shape'])}</p><b>{h(r['persona'])}</b><p>{h(r['scene'])}</p><a href="{h(r['source'])}" target="_blank" rel="noopener">查看物种资料 ↗</a></div></details>"""
    gallery=f"""<section id="cast" class="page"><div class="overline">03　/　CRABRO</div><h2>潮池里的邻居</h2>
<p class="note">Bro 1 和 Bro 2 是主角，其余是选角试稿。点开角色，看看真实物种给它的招牌动作。</p>
<div class="tabs"><button data-group="all" aria-pressed="true">全家 · {len(cast)}</button><button data-group="duo">双主角</button><button data-group="crab">蟹朋友</button><button data-group="hermit">寄居蟹</button><button data-group="shrimp">虾邻居</button></div>
<div class="portraits">{bios}</div></section>"""
    labels=iter(re.findall(r'alt="([^"]+)"',(family.parent/'index.html').read_text())[1:])
    stickers=''
    for key,label,count in [('couple','情侣',4),('life','生活换装',20),('office','早期试稿',8)]:
        cells=''
        for idx in range(1,count+1):
            src=family.parent/'stickers'/key/'source'/f'{idx:02}.svg'
            image=base64.b64encode(src.read_bytes()).decode()
            caption=h(next(labels))
            cells+=f'<figure id="art-{key}-{idx:02}"><img alt="{caption}" loading="lazy" src="data:image/svg+xml;base64,{image}"><figcaption>{caption}</figcaption></figure>'
        stickers+=f'<details class="pack"><summary>{label} · {count} 张</summary><div>{cells}</div></details>'
    gallery=gallery.replace('</section>',f'<h3 id="stickers">静态表情 · 32 张</h3>{stickers}</section>')
    return seeds,gallery
