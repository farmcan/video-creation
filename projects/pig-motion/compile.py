"""Build an offline collection and a separate gated server bundle. No raw media in git."""
from pathlib import Path
from urllib.parse import urlsplit
import base64, csv, json, hashlib, re, subprocess, sys
here=Path(__file__).resolve().parent
source,out=map(lambda p:Path(p).resolve(),sys.argv[1:3])
out.mkdir(parents=True,exist_ok=True)
catalog=[]; assets={}; files={}; seen=set()
def read(p):
    return json.loads((source/p).read_text())
def asset(f,expected=None):
    p=(source/f).resolve()
    assert p.is_relative_to(source) and p.is_file() and 0<p.stat().st_size<25*1024**2
    raw=p.read_bytes()
    ext=p.suffix[1:].lower()
    assert {'gif':raw.startswith(b'GIF8'),'jpg':raw.startswith(b'\xff\xd8'),'mp4':raw[4:8]==b'ftyp'}[ext]
    digest=hashlib.sha256(raw).hexdigest()
    if expected: assert expected==digest,(f,expected,digest)
    slug='snout'+digest[:22].translate(str.maketrans('0123456789abcdef','abcdefghijklmnop'))
    assert slug not in assets,f
    assets[slug]=dict(ext=ext,size=len(raw),key='screen-v1-'+digest)
    files[slug]=str(p)
    return '/api/creation/play/'+slug
def add(batch,r,tag):
    link=r['url']
    assert urlsplit(link).scheme=='https' and urlsplit(link).hostname in ['tenor.com','www.bilibili.com','www.douyin.com','www.xiaohongshu.com']
    assert not urlsplit(link).query and link not in seen,link
    seen.add(link)
    item={k:r[k] for k in ('url','credit','action','title','idea')}
    item['metric']=r['metric'].split('（20')[0].replace('Tenor 分享 ','分享 ')
    item['posted']=r.get('posted') or r.get('published') or ''
    day=re.search(r'20\d\d-\d\d-\d\d',r['metric'])
    item['observed']=r.get('observed') or (day[0] if day else '2026-12-29')
    item['note']=r.get('source_note','').replace('来源为 https://www.instagram.com/p/CePmXCMIWbl/ 。','来源为 Instagram。')
    item['group']=batch
    item['tag']=tag
    if r.get('file'):
        mp4=r.get('hd') or r['file']
        gif=r['file'] if r.get('hd') else r['gif']
        item['mp4']=asset(Path(batch)/mp4,r.get('hd_sha256') if r.get('hd') else r['sha256'])
        item['gif']=asset(Path(batch)/gif,r['sha256'] if r.get('hd') else r.get('gif_sha256'))
        m=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height:format=duration','-of','json',source/batch/mp4]))
        [v]=m['streams']
        assert v['codec_name']=='h264'
        item['pixels']=f"{v['width']} × {v['height']}"
        item['duration']=round(float(m['format']['duration']),2)
    elif r.get('poster'):
        item['poster']=asset(Path(batch)/r['poster'])
    catalog.append(item)
tags={'next':'撒娇 探头 撒娇 表情 跑跳 玩水 玩水 吃喝 互动 撒娇 玩水 吃喝 跑跳 表情',
      'hot':'玩水 拱鼻 跑跳 吃喝 拱鼻 互动 拱鼻',
      'refs':'跑跳 撒娇 表情 玩水',
      'more':'撒娇 撒娇 表情 撒娇 探头 表情 撒娇 探头 跑跳 互动 拱鼻 表情 表情 表情 互动 拱鼻',
      'hot2':'拱鼻 玩水 拱鼻 撒娇 探头'}
for batch in ('next','hot','refs','more','hot2'):
    if batch=='refs':
        rows=[]
        for row in list(csv.DictReader((source/'refs/五条动作.csv').read_text(encoding='utf-8-sig').splitlines()))[:4]:
            n=row['序号']; old=read('refs/'+n+'/source.json')
            r=dict(url=row['链接'],credit=row['来源'],title=row['标题'],action=row['动作'],idea=old['改编想法'],
                   metric='分享 '+read('refs/metrics.json')[n].split(' · ')[1].replace(' 次分享',' 次'),
                   file=n+'/original.gif',hd=n+'/source.mp4',sha256=row['原件SHA256'],hd_sha256=row['参考视频SHA256'])
            if n=='01':r['source_note']='原动图一轮 1.38 秒，参考视频循环两轮。'
            rows.append(r)
    else:
        assert (source/batch/'list.json').exists(),batch
        rows=read(batch+'/list.json')
    assert len(rows)==len(tags[batch].split()),batch
    for i,r in enumerate(rows):
        add(batch,r,tags[batch].split()[i])
first=['下巴寄存一下','我拱一下，你拱回来','耳朵先醒了','从屏幕里钻出来','跑偏了又回来拱手','谁在喊我',
       '苹果怎么跑了','鼻子冒泡','手一松，鼻子就抬起来了','脸颊一挤']
def order(item):
    if 'mp4' not in item:return 1000
    if item['title'] in first:return first.index(item['title'])
    return {'more':10,'hot2':10,'next':20,'hot':20,'refs':30}[item['group']]
catalog.sort(key=order)
for name,d in [('catalog',catalog),('media',assets),('paths',files)]:
    (out/(name+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(f'{len(catalog)} records, {len(assets)} media, {sum(x["size"] for x in assets.values())/1e6:.2f} MB')
if not (here/'gallery.html').exists():sys.exit()
template=(here/'gallery.html').read_text()
assert template.count('@@CARDS@@')==1
def render(items):
    return template.replace('@@CARDS@@',json.dumps(items,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
www=render(catalog)
assert not any(x in www for x in ('/Users/', 'file://', 'access_key', 'signature=', 'screen-v1-', 'data:video/', 'data:image/'))
(out/'pig-motion.html').write_text(www)
for item in catalog:
    for k,mime in [('mp4','video/mp4'),('gif','image/gif'),('poster','image/jpeg')]:
        if k in item:
            data=Path(files[item[k].split('/')[-1]]).read_bytes()
            item[k]='data:'+mime+';base64,'+base64.b64encode(data).decode()
(out/'pig-gallery.html').write_text(render(catalog))
