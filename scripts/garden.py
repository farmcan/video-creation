"""Shared render for the public garden and the file-only local workspace."""
from pathlib import Path
from html import escape
import json,base64,re
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'site/garden'
garden=json.loads((ROOT/'projects/garden.json').read_text())
def note(slug):
    text=escape(notes[slug])
    if slug in ('crabro','family'):
        for r in cast:
            if (slug=='crabro') != r['id'].startswith('bro'):
                continue
            svg=(family/r['art']).resolve()
            assert svg.is_relative_to(family.parent) and svg.suffix=='.svg'
            art=base64.b64encode(svg.read_bytes()).decode()
            text+=f'<div class="profile"><img width="80" height="72" alt="" src="data:image/svg+xml;base64,{art}"><span>{escape(r["name"])} · <a target="_blank" rel="noopener" href="{escape(r["taxonomy"])}">{escape(r["species"])} ↗</a><br><i>{escape(r["scientific"])}</i><br>{escape(r["shape"])}</span></div>'
    return f'<details class="more"><summary>展开笔记</summary><div>{text}</div></details>'

family=ROOT/'ip/crabro/family'
cast=json.loads((family/'registry.json').read_text())
notes=json.loads((ROOT/'projects/garden-notes.json').read_text())
def render_site(fields,links=None,library=''):
    local=links is not None
    plots,tabs,shelves=[],[],[]
    for i,bed in enumerate(garden['beds']):
        key,name,tint=bed['id'],escape(bed['name']),bed['color']
        assert re.fullmatch('[a-z]+',key) and re.fullmatch(r'#[a-f0-9]{6}',tint)
        plots.append(f'<a class="plot" href="#{key}" style="--pos:{(i+.5)*100/6}%;--mobile:{(i%3+.5)*100/3}%;--c:{tint}"><span><b>0{i+1}</b> {name}</span></a>')
        tabs.append(f'<button data-id="{key}">{name}</button>')
        items=[]
        for slug,title,state,desc,*cta in bed['items']:
            actions=links[slug] if local else note(slug)
            if cta:
                url,label=cta
                assert url in ('#columns','ai-music/index.html')
                actions+=f'<a href="{("../../dist/" if local and url[0]!="#" else "")+url}">{escape(label)} ↗</a>'
            items.append(f'<article class="item" data-key="{escape(slug)} {name}"><div><span class="kind">{escape(state)}</span><h4>{escape(title)}</h4></div><p>{escape(desc)}</p><div class="links">{actions}</div></article>')
        shelves.append(f'<section id="{key}" class="shelf" style="--c:{tint}"><h3>{name}<small>{escape(bed["en"])}　/　{len(items):02}</small></h3>{"".join(items)}</section>')
    css=(ART/'garden.css').read_text()
    for variant in ('','-small'):
        image=ART/('still'+variant+'.webp')
        if image.exists():
            css+='\n:root{--garden'+variant+':url(data:image/webp;base64,'+base64.b64encode(image.read_bytes()).decode()+')}'
    fields=fields.copy()
    fields['COLUMNS']=fields['COLUMNS'].replace('href="ai-music/"', 'href="ai-music/index.html"')
    out=(ROOT/'site/index.html').read_text()
    data=dict(fields,BASE='../../dist/' if local else '',DATE=garden['date'],YEAR=garden['date'][:4],
              SCOPE=' · 本机' if local else '',LABEL='本机素材库' if local else '视频创作',
              APP=(ART/'app.js').read_text(),SCENE=(ART/'scene.min.js').read_text(),LICENSE=(ART/'three-LICENSE.txt').read_text(),
              DIRECTORY=''.join(shelves),TABS=''.join(tabs),PLOTS=''.join(plots),
              NAV='<a href="#files">文件树</a>' if local else '',PRIVATE=library,GARDEN_CSS=css,
              TOTAL=str(sum(len(b['items']) for b in garden['beds'])))
    return re.sub(r'\{\{([A-Z_]+)\}\}',lambda m:data[m[1]],out)
