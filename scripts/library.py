"""Build a file://-only catalog. Feed it a checked snapshot, never a public export."""
from pathlib import Path
import argparse, json, os, html
from urllib.parse import quote
from collections import Counter
from garden import garden, ROOT, ART, render_site
from media_snapshot import entries, selected, HOME

DEST=ROOT/'local/library'
# Slug -> primary paths and legacy prefixes. Longest prefix wins.
routes={
'crabro':['ip/crabro','local/crab-atlas/','local/vault/crabro','ip-design/EXTENSION'],
'family':['local/crab-atlas/family','ip/crabro/family','local/crab-atlas/crabro'],
'holiday':['local/crab-atlas/holiday','ip/crabro/stickers/life','local/crab-atlas/work/life'],
'sports':['local/crab-atlas/sport'],
'mouse':['ip-design/side-eye','local/side-eye','local/pack-side-eye'],
'cat':['ip-design/fringe-cat'],
'cook':['local/jensen-','projects/jensen','let-him-cook','external/Movies','projects/ai-music','site/ai-music'],
'short':['local/jensen-checkout','local/jensen-kitchen'],
'song':['docs/creative-song','research/melody','external/wrksp/'],
'sixers':['projects/76ers','local/vault/76ers'],
'mini':['local/lebron-mini'],'tree':['local/james-christmas'],
'yuan':['projects/hok-'],'wang':['ip/wang','local/ip/wang','xiaoying/wangzhe/README'],
'xiaoqiao':['xiaoying/wangzhe/xiaoqiao'],'gongsun':['xiaoying/wangzhe/gongsunli','local/gongsunli','external/Downloads'],
'atlas':['local/crab-atlas/work/'],'web':['site/garden','research/garden','local/legacy-dist'],
'sounds':['local/nba','assets/memes/','docs/nba'],
'research':['research/','projects/sources','local/douyin-'],
'archive':['local/ip-design-status','docs/archive','docs/storage','scripts/media','scripts/library','site/library','scripts/garden','site/index','projects/garden'],
'make':['docs/','scripts/','ip-design/README','site/'],
'publish':['docs/video-release','research/publishing'],
'ideas':['projects/catalog','projects/idea-bank']}
AT='local/crab-atlas/'
NJ='local/vault/76ers-fast-break-meme/source/2026-12-08/sixers-runners/'
quick={
'crabro':[('螃蟹主页',AT+'crabro/index.html'),('静态图册','ip/crabro/index.html'),('情侣合照','ip/crabro/characters/duo.svg')],
'family':[('原型与角色',AT+'family/index.html'),('新朋友',AT+'family/reef.png'),('合照',AT+'family/lineup.png'),('扩展规则','ip/crabro/family/README.md')],
'holiday':[('表情与方案',AT+'holiday/index.html')],'sports':[('梗与参考',AT+'sport/index.html')],
'mouse':[('八张一览','ip-design/side-eye-mouse/stickers-v1/preview.png')],'cat':[('看造型','ip-design/fringe-cat/art/fringe-cat-compact-v3.png')],
'cook':[('v7 成片','local/jensen-community-v7/delivery/Let-Him-Cook-community-v7.mp4'),('项目记录','projects/jensen-song-2026-11-17/README.md')],
'short':[('厨房','local/jensen-kitchen-short/NVIDIA-Bites-short.mp4'),('结账','local/jensen-checkout-short/RTX-5090-Checkout-short.mp4')],
'song':[('创作手册','docs/creative-song-workflow.md')],
'sixers':[('四人跟拍',NJ+'sixers-follow-motion.mp4'),('单人版',NJ+'sixers-fast-break-james-solo-complete-audio.mp4')],
'mini':[('短片','local/lebron-mini-seedance-2026-12-03/lebron-mini-music-preview.mp4')],
'tree':[('演示','local/james-christmas-tree-2026-12-11/james-tree-douyin-demo.mp4')],
'yuan':[('项目说明','projects/hok-yuanmeng-2026/README.md')],
'wang':[('看造型','ip/wang/index.html'),('听台词','ip/wang/voice-preview.html')],
'xiaoqiao':[('成片','xiaoying/wangzhe/xiaoqiao/source/xiaoqiao-final-20261211.mp4')],
'gongsun':[('原帧索引','xiaoying/wangzhe/gongsunli/README.md')],
'atlas':[('参考图鉴',AT+'index.html')],'web':[('参考清单','research/garden-2026-12-12.md')],
'sounds':[('声音出处','docs/nba-assets.md')],'research':[('研究索引','research/README.md')],
'archive':[('存取规范','docs/storage.md')],'make':[('文档总览','docs/README.md')],
'publish':[('包装手册','docs/video-release-packaging.md')],'ideas':[]}

def kind(path):
    ext=Path(path).suffix.lower()[1:]
    for name,extensions in [('视频','mp4 mov webm avi m4v mkv'),('音频','mp3 aac m4a flac ogg wav aiff'),('图片','webp png svg jpg jpeg gif heic avif'),('文档','txt md pdf doc docx srt vtt csv'),('压缩包','zip tar gz 7z'),('网页','html htm')]:
        if ext in extensions.split():return name
    return '工程与数据'

def make(snapshot):
    # Build public first, in isolation. No file inventory goes to dist.
    import build
    folder=selected(snapshot)
    records=entries(folder)
    items={r[0]:r[1] for b in garden['beds'] for r in b['items']}
    if set(items)!=set(routes) or set(items)!=set(quick):
        raise ValueError('Every garden entry needs roots and shortcuts')
    prefixes=sorted([(p,k) for k,v in routes.items() for p in v],key=lambda x:-len(x[0]))
    seen=Counter(r['sha256'] for r in records)
    index,counts=[],Counter()
    for rec in records:
        path=rec['path'].removeprefix('workspace/')
        slug=next((k for p,k in prefixes if path.startswith(p)),'archive')
        live=HOME/path[9:] if path.startswith('external/') else ROOT/path
        index.append([path,slug,kind(path),rec['size'],rec['sha256'],seen[rec['sha256']],live.is_file(),rec['mtime_ns']//1000000])
        counts[slug]+=1
    links={}
    for slug,pairs in quick.items():
        links[slug]=''
        for label,path in pairs:
            if not (ROOT/path).is_file():raise FileNotFoundError(path)
            links[slug]+=f'<a href="../../{quote(path)}">{label} ↗</a>'
        links[slug]+=f'<button data-folder="{slug}">查文件 · {counts[slug]}</button>'
    data=dict(items=items,rows=index,snapshot=snapshot,backup=folder.as_uri()+'/',home=HOME.as_uri()+'/')
    blob=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    template=(ROOT/'site/library.html').read_text().replace('/*SNAPSHOT*/',blob)
    fields=build.index_fields.copy()
    fields['COLUMNS']=fields['COLUMNS'].replace('href="ai-music/"','href="../../dist/ai-music/index.html"')
    DEST.mkdir(exist_ok=True,parents=True)
    (DEST/'index.html').write_text(render_site(fields,links,template))
    print(snapshot,len(records),'paths',len(seen),'unique',sum(r[3] for r in index),'bytes',counts)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('snapshot')
    make(cli.parse_args().snapshot)
