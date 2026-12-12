"""Shared render for the public garden and the file-only local workspace."""
from pathlib import Path
from html import escape
import json,base64,re
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'site/garden'
garden=json.loads((ROOT/'projects/garden.json').read_text())
import ideas, cinema
from beach import render_beach
def note(slug):
    return f'<details class="more"><summary>展开笔记</summary><div>{escape(notes[slug])}</div></details>'

family=ROOT/'ip/crabro/family'
cast=json.loads((family/'registry.json').read_text())
notes=json.loads((ROOT/'projects/garden-notes.json').read_text())
def render_site(fields,links=None,library='',*,local_garden=None):
    local=links is not None
    assert local or local_garden is None
    catalog=local_garden or garden
    seeds,gallery=ideas.render(catalog,cast,family)
    plots,tabs,shelves=[],[],[]
    for i,bed in enumerate(catalog['beds']):
        key,name,tint=bed['id'],escape(bed['name']),bed['color']
        assert re.fullmatch('[a-z]+',key) and re.fullmatch(r'#[a-f0-9]{6}',tint)
        plots.append(f'<a class="plot" href="#{key}" style="--pos:{(i+.5)*100/6}%;--mobile:{(i%3+.5)*100/3}%;--c:{tint}"><span><b>0{i+1}</b> {name}</span></a>')
        tabs.append(f'<button data-id="{key}">{name}</button>')
        items=[]
        for slug,title,state,desc,*cta in bed['items']:
            actions=links[slug] if local else note(slug)
            if slug == 'wang':
                actions='<a class="watch" href="#wang">王者海滩图集 ↗</a>'+actions
            if slug in ('crabro','family'):
                actions+='<a href="#aquarium">潜入水族馆</a><a href="#cast">角色与分镜</a>'
            if slug in ('crabro','holiday'):
                actions+='<a href="#stickers">翻表情册 ↓</a>'
            if slug == 'ying':
                actions='<a class="watch" href="https://farmcan.pages.dev/creation/ying/">原片与成片对照 ↗</a>'+actions
            if slug in cinema.entries:
                actions='<a class="watch" href="#play-'+cinema.entries[slug]+'">▶ 看成片</a>'+actions
            if slug in ('sixers','matchup'):
                actions+='<a href="#trials">对照试片 ↓</a>'
            if cta:
                url,label=cta
                assert url in ('#columns','#animation','#anim-reuse','ai-music/index.html')
                actions+=f'<a href="{("../../dist/" if local and url[0]!="#" else "")+url}">{escape(label)} ↗</a>'
            scope=' data-local' if local and slug not in notes else ''
            items.append(f'<article id="entry-{slug}" class="item"{scope} data-key="{escape(slug)} {name}"><div><span class="kind">{escape(state)}</span><h4>{escape(title)}</h4></div><p>{escape(desc)}</p><div class="links">{actions}</div></article>')
        shelves.append(f'<section id="{key}" class="shelf" style="--petal:{tint}"><h3>{name}<small>{escape(bed["en"])}　/　{len(items):02}</small><button class="related" data-inspire="{key}">本主题的点子 ↗</button></h3>{"".join(items)}</section>')
    css='\n'.join((ART/x).read_text() for x in ['garden.css','beds.css','screen.css','island.css','beach.css','animation.css'])
    for variant in ('','-small'):
        image=ART/('still'+variant+'.webp')
        if image.exists():
            css+='\n:root{--garden'+variant+':url(data:image/webp;base64,'+base64.b64encode(image.read_bytes()).decode()+')}'
    for name in ('town','lagoon','town-small','lagoon-small'):
        image=ART/(name+'.webp')
        css+='\n:root{--'+name+':url(data:image/webp;base64,'+base64.b64encode(image.read_bytes()).decode()+')}'
    fields=fields.copy()
    fields['COLUMNS']=fields['COLUMNS'].replace('href="ai-music/"', 'href="ai-music/index.html"')
    out=(ROOT/'site/index.html').read_text()
    data=dict(fields,BASE='../../dist/' if local else '',DATE=garden['date'],YEAR=garden['date'][:4],
              SCOPE=' · 本机' if local else '',LABEL='本机创作库' if local else '视频创作',
              ANIMATION=(ART/'animation.html').read_text(),IDEAS=seeds,CAST=gallery,BEACH=render_beach(),SCREEN=cinema.render(),APP='\n'.join((ART/x).read_text() for x in ['world.js','beds.js','app.js','ideas.js','screen.js','save.js','beach.js','animation.js','reef.js','water.js']),SCENE=(ART/'scene.min.js').read_text(),LICENSE=(ART/'three-LICENSE.txt').read_text(),
              DIRECTORY=''.join(shelves),TABS=''.join(tabs),PLOTS=''.join(plots),
              NAV='<a href="#files">文件树</a>' if local else '',PRIVATE=library,GARDEN_CSS=css,
              TOTAL=str(sum(len(b['items']) for b in catalog['beds'])))
    return re.sub(r'\{\{([A-Z_]+)\}\}',lambda m:data[m[1]],out)
