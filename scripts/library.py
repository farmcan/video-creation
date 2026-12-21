"""Build a file://-only catalog. Feed it a checked snapshot, never a public export."""
from pathlib import Path
import argparse, json, os
from html import escape
from collections import Counter, defaultdict
from copy import deepcopy
from garden import garden as public_garden, ROOT, ART, render_site
from media_snapshot import entries, selected, HOME, EXTERNAL_BY_PROJECT, excluded

DEST=ROOT/'local/library'
# Private drafts stay out of the public catalog, even when both pages are built in one process.
garden=deepcopy(public_garden)
private_projects={
    'film':['costume','变装短片','本机试稿','对照不同版本的镜头、服装细节和转场，打开试片再看评审记录。'],
    'study':['rig','角色绑定与动作','本机研究','从表情、模型、贴图到行走和跳跃动作，按原始素材包查看。'],
}
for bed in garden['beds']:
    if bed['id'] in private_projects:
        bed['items'].append(private_projects[bed['id']])
next(b for b in garden['beds'] if b['id']=='film')['items'].append(
    ['hok-lane-songs','王者荣耀 · 分路创作','选句中','按射手、中路、打野、对抗路、辅助分别翻看玩家原话，在同一份表里留选。'])
next(b for b in garden['beds'] if b['id']=='film')['items'].append(
    ['guest','只带一个家属','停用存档','这版试稿已停用，现行短片和骨架在「小八与邻居」。'])
# Slug -> primary paths and legacy prefixes. Longest prefix wins.
routes={
'ying':['xiaoying/wangzhe/ying/'],
'lihenyan':['projects/lihenyan/'],
'crabro':['ip/crabro','local/crab-atlas/','local/vault/crabro','ip-design/EXTENSION','local/crab-atlas/crabro/','scripts/check_crabro.py'],
'family':['local/crab-atlas/family','ip/crabro/family'],
'holiday':['local/crab-atlas/holiday','ip/crabro/stickers/life','local/crab-atlas/work/life'],
'sports':['local/crab-atlas/sport'],
'mouse':['ip-design/side-eye','local/side-eye','local/pack-side-eye'],
'cat':['ip-design/fringe-cat'],
'cook':['local/jensen-','projects/jensen','let-him-cook','research/jensen-','projects/ai-music','site/ai-music'],
'short':['local/jensen-checkout','local/jensen-kitchen'],
'hok-lane-songs':['projects/hok-lane-songs/','projects/hok-friends-hook/','research/hok-lane-quotes-',
                  'research/hok-marksman-quotes-','research/hok-community-','research/hok-meme-compilations-','research/hok-tiankeng-writing-'],
'song':['docs/creative-song','research/melody','docs/audio-recording.md','research/ai-music-','research/music-methods-','research/suno-'],
'sixers':['projects/76ers','local/vault/76ers'],
'matchup':[],'mini':['local/lebron-mini'],'tree':['local/james-christmas'],
'yuan':['projects/hok-'],'wang':['ip/wang','local/ip/wang','xiaoying/wangzhe/README'],
'xiaoqiao':['xiaoying/wangzhe/xiaoqiao'],'gongsun':['xiaoying/wangzhe/gongsunli','local/gongsunli','local/vault/gongsunli-eye/'],
'atlas':['local/crab-atlas/index.html','local/crab-atlas/work/'],'web':['site/garden','local/vault/garden/','research/garden','local/legacy-dist'],
'sounds':['local/nba','assets/memes/','docs/nba'],
'research':['research/','projects/sources','local/douyin-'],
'costume':['local/vault/xhs-tail-20261212/'],'rig':['local/rig-research/'],
'archive':['README.md','AGENTS.md','LICENSE','.gitignore','local/README.md','projects/README.md','local/ip-design-status','docs/archive','docs/storage','scripts/media','scripts/library','site/library','scripts/garden','site/index','projects/garden'],
'make':['docs/','scripts/','ip-design/README','site/'],
'publish':['scripts/cinema.py','docs/video-release','research/publishing'],
'guest':['projects/guest-animation-20261212/'],
'hachiware':['projects/doorway-motion/'],
'animethod':['docs/blender-animation.md','site/garden/animation.'],
'ideas':['scripts/ideas.py','projects/catalog','projects/idea-bank']}
EXTERNAL_ROUTES={Path('external')/src.relative_to(HOME):slug
                 for slug,roots in EXTERNAL_BY_PROJECT.items() for src in roots}
PREFIXES=sorted([(p,k) for k,v in routes.items() for p in v],key=lambda x:-len(x[0]))
def project(path):
    if path.startswith('external/'):
        return next((v for k,v in EXTERNAL_ROUTES.items() if Path(path).is_relative_to(k)),None)
    return next((k for p,k in PREFIXES if path.startswith(p)),None)

def original(path):
    return HOME/path[9:] if path.startswith('external/') else ROOT/path

AT='local/crab-atlas/'
HACHIWARE='external/'+EXTERNAL_BY_PROJECT['hachiware'][0].relative_to(HOME).as_posix()+'/'
LIHENYAN='external/'+EXTERNAL_BY_PROJECT['lihenyan'][0].relative_to(HOME).as_posix()+'/'
NJ='local/vault/76ers-fast-break-meme/source/2026-12-08/sixers-runners/'
quick={
'ying':[('看素材','xiaoying/wangzhe/ying/local/index.html'),('去角标成片','xiaoying/wangzhe/ying/local/final/ying-clean.mp4'),('实际提示词','xiaoying/wangzhe/ying/local/prompts/v016.txt')],
'lihenyan':[('成片',LIHENYAN+'blue-lihen-720p.mp4'),('原片对照',LIHENYAN+'index.html'),
            ('提示词',LIHENYAN+'记录/happywan-prompt.txt'),('制作记录','projects/lihenyan/README.md')],
'costume':[('第九版试片','local/vault/xhs-tail-20261212/work/v009/final.mp4'),('评审记录','local/vault/xhs-tail-20261212/work/v009/REVIEW.md')],
'rig':[('许可说明','local/rig-research/LICENSE.txt')],
'crabro':[('螃蟹主页',AT+'crabro/index.html'),('静态图册','ip/crabro/index.html'),('情侣合照','ip/crabro/characters/duo.svg')],
'family':[('原型与角色',AT+'family/index.html'),('新朋友',AT+'family/reef.png'),('合照',AT+'family/lineup.png'),('扩展规则','ip/crabro/family/README.md')],
'holiday':[('表情与方案',AT+'holiday/index.html')],'sports':[('梗与参考',AT+'sport/index.html')],
'mouse':[('八张一览','ip-design/side-eye-mouse/stickers-v1/preview.png')],'cat':[('看造型','ip-design/fringe-cat/art/fringe-cat-compact-v3.png')],
'guest':[('停用记录','projects/guest-animation-20261212/README.md')],
'hachiware':[('动作优化版',HACHIWARE+'小八与邻居·动作版.mp4'),('换景对比',HACHIWARE+'换景对比.mp4'),('完整工程',HACHIWARE+'小八动作与换景.zip'),('制作记录','projects/doorway-motion/README.md')],
'animethod':[('复用手册','docs/blender-animation.md')],
'cook':[('v7 成片','local/jensen-community-v7/delivery/Let-Him-Cook-community-v7.mp4'),('项目记录','projects/jensen-song-2026-11-17/README.md')],
'short':[('厨房','local/jensen-kitchen-short/NVIDIA-Bites-short.mp4'),('结账','local/jensen-checkout-short/RTX-5090-Checkout-short.mp4')],
'hok-lane-songs':[('分路目录','projects/hok-lane-songs/README.md'),('五路选句表','projects/hok-lane-songs/hok-lane-songs.xlsx')],
'song':[('创作手册','docs/creative-song-workflow.md')],
'sixers':[('四人草稿',NJ+'sixers-fast-break-vertical-inbounds.mp4'),('四人跟拍',NJ+'sixers-follow-motion.mp4'),('单人版',NJ+'sixers-fast-break-james-solo-complete-audio.mp4')],
'matchup':[('赛前预告','external/wrksp/videos/out/celtics-76ers-preview.mp4'),('精简版','external/wrksp/videos/out/celtics-76ers-social-preview-v3.mp4')],
'mini':[('短片','local/lebron-mini-seedance-2026-12-03/lebron-mini-music-preview.mp4')],
'tree':[('演示','local/james-christmas-tree-2026-12-11/james-tree-douyin-demo.mp4')],
'yuan':[('项目说明','projects/hok-yuanmeng-2026/README.md')],
'wang':[('看造型','ip/wang/index.html'),('听台词','ip/wang/voice-preview.html')],
'xiaoqiao':[('发布版','xiaoying/wangzhe/xiaoqiao/source/xiaoqiao-final-20261211.mp4'),('制作与发布记录','xiaoying/wangzhe/xiaoqiao/README.md')],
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

def write_page(directory,title,parents,body,snapshot):
    target=directory/'index.html'
    if target.resolve()!=target:
        raise ValueError(f'Catalog destination must not be symlinked: {target}')
    directory.mkdir(parents=True,exist_ok=True)
    crumbs='　/　'.join(f'<a href="{url}">{escape(label)}</a>' for label,url in parents)
    target.write_text(f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>{escape(title)} · 本机目录</title>
<style>
body{{margin:0 auto;max-width:980px;padding:32px 5%;font:16px/1.6 system-ui;color:#173c2a;background:#f6f8ee;overflow-wrap:anywhere}}
a{{color:#176743;text-decoration:none}}a:hover,a:focus{{text-decoration:underline}}
h1{{margin-bottom:4px}}p,small{{color:#526859}}small{{font-size:13px}}
article,details{{padding:14px 18px;background:white;border-radius:14px;margin:10px 0}}
article a,summary{{font-weight:bold;cursor:pointer}}
li,article a{{display:flex;justify-content:space-between;align-items:baseline;gap:12px}}
ul{{padding:0;margin-bottom:0}}li{{border-top:1px solid #e8eddf;padding:8px 0}}li small{{white-space:nowrap}}
</style><nav>{crumbs}</nav><h1>{escape(title)}</h1><small>仅本机　·　{escape(snapshot)}</small>
{body}</html>""")

def catalog(index,folder,snapshot):
    root=DEST/'catalog'
    groups=defaultdict(lambda:defaultdict(list))
    for path,slug,media,_,_,_,live,_ in sorted(index):
        archived=folder/(path if path.startswith('external/') else 'workspace/'+path)
        label=escape(Path(path).name)
        link=f'<a href="{original(path).as_uri()}">{label}</a>' if live else f'<span>{label}（原件不在原位）</span>'
        groups[slug][str(Path(path).parent)].append(
            f'<li>{link}<small>{media}　<a href="{archived.as_uri()}">快照 ↗</a></small></li>')
    def card(key,name,info):
        return f'<article><a href="{key}/index.html">{escape(name)}<small>{info} →</small></a></article>'
    home=('本机花园','../index.html')
    cards=[]
    for bed in garden['beds']:
        key,name=bed['id'],bed['name']
        projects=[]
        total=0
        for slug,title,*_ in bed['items']:
            dirs=groups[slug]
            count=sum(map(len,dirs.values()))
            total+=count
            projects.append(card(slug,title,f'{count} 件'))
            body=f'<p>{count} 件，按原路径分组。点文件名打开原件，点快照核对存档。</p>'
            for path,rows in dirs.items():
                label='工作区根目录' if path=='.' else escape(path)
                opened=' open' if len(dirs)==1 and count<60 else ''
                body+=f'<details{opened}><summary>{label}　<small>{len(rows)} 件</small></summary><ul>{"".join(rows)}</ul></details>'
            write_page(root/key/slug,title,[('本机花园','../../../index.html'),('分类目录','../../index.html'),(name,'../index.html')],body,snapshot)
        write_page(root/key,name,[('本机花园','../../index.html'),('分类目录','../index.html')],''.join(projects),snapshot)
        cards.append(card(key,name,f'{len(projects)} 个项目 · {total} 件'))
    write_page(root,'分类目录',[home],''.join(cards),snapshot)

def make(snapshot):
    # Build public first, in isolation. No file inventory goes to dist.
    import build
    folder=selected(snapshot)
    os.umask(0o077)
    records=[rec for rec in entries(folder) if not excluded(Path(rec['path']))]
    items={r[0]:r[1] for b in garden['beds'] for r in b['items']}
    if set(items)!=set(routes) or set(items)!=set(quick):
        raise ValueError('Every garden entry needs roots and shortcuts')
    beds={r[0]:b['id'] for b in garden['beds'] for r in b['items']}
    seen=Counter(r['sha256'] for r in records)
    index,counts=[],Counter()
    for rec in records:
        path=rec['path'].removeprefix('workspace/')
        slug=project(path)
        if slug not in items:
            raise ValueError(f'Assign this path to a project in scripts/library.py: {path}')
        live=original(path)
        archived=folder/rec['path']
        if archived.resolve()!=archived or not archived.is_file():
            raise ValueError(f'Invalid archive path: {path}')
        index.append([path,slug,kind(path),rec['size'],rec['sha256'],seen[rec['sha256']],live.is_file() and live.resolve()==live,rec['mtime_ns']//1000000])
        counts[slug]+=1
    links={}
    for slug,pairs in quick.items():
        links[slug]=''
        for label,path in pairs:
            live=original(path)
            if project(path)!=slug or excluded(Path(path if path.startswith('external/') else 'workspace/'+path)):
                raise ValueError(f'Invalid shortcut: {path}')
            if live.is_file() and live.resolve()==live:
                links[slug]+=f'<a href="{live.as_uri()}">{escape(label)} ↗</a>'
        links[slug]+=f'<a href="catalog/{beds[slug]}/{slug}/index.html">项目目录 ↗</a>'
        links[slug]+=f'<button data-folder="{slug}">查文件 · {counts[slug]}</button>'
    data=dict(items=items,rows=index,snapshot=snapshot,backup=folder.as_uri()+'/',home=HOME.as_uri()+'/')
    blob=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    template=(ROOT/'site/library.html').read_text().replace('/*SNAPSHOT*/',blob)
    fields=build.index_fields.copy()
    fields['COLUMNS']=fields['COLUMNS'].replace('href="ai-music/"','href="../../dist/ai-music/index.html"')
    main=DEST/'index.html'
    if main.resolve()!=main:
        raise ValueError('Local catalog must not be symlinked')
    page=render_site(fields,links,template,local_garden=garden)
    catalog(index,folder,snapshot)
    main.write_text(page)
    print(snapshot,len(records),'paths',len(seen),'unique',sum(r[3] for r in index),'bytes',counts)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('snapshot')
    make(cli.parse_args().snapshot)
