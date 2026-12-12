"""Public release credits only. Video bytes require the authenticated host."""
from html import escape
entries={'lihenyan':'lihenyan','xiaoqiao':'xiaoqiao','tree':'tree','sixers':'solo','mini':'mini','cook':'cook','matchup':'matchup'}
def douyin(number):
    return ('抖音','https://www.douyin.com/video/'+str(number))
reels=[
('lihenyan','game','公孙离·离恨烟｜夜街手势舞','王者荣耀 · 12 月 13 日','00:14','放下烟笛，跟着街灯下的节拍挥手。最后一拍，猜猜阿离的两根食指会指向哪边？',[('动作出处','https://www.bilibili.com/video/BV1m3411477h/'),('造型参考','https://www.bilibili.com/video/BV1ti421h7ZX/?t=58')]),
('xiaoqiao','game','小乔大王只是把星星借给对面了','王者荣耀 · 12 月 11 日','00:15','二创自 ＠玉米地里犯过错。看一眼战绩，嘴上不服，眼泪先投降了。',[douyin(7718037785529142554),('小红书','https://www.xiaohongshu.com/explore/6b1bfee6000000001203cba5')]),
('tree','basket','这棵圣诞树会打快攻','篮球 · 12 月 11 日','00:11','先看一遍，再去树上找触发彩蛋的那颗装饰球。',[douyin(7718047000184245554),('玩互动版','https://james-christmas-tree.pages.dev/')]),
('solo','basket','严苛的快攻','篮球 · 12 月 9 日','00:13','詹姆斯单人发布版。留意接球那一刻，脚下的木地板跑得有多快。',[douyin(7717192947795561770)]),
('mini','basket','萌物来袭 · 小小詹','篮球 · 12 月 3 日','00:05','小短腿配上大阵仗。抖音和小红书使用同一段原创入场曲。',[douyin(7715060433480076584)]),
('cook','film','Let Him Cook','音乐影像 · 英文版','03:48','英文版曾发布至 X。另存的双语投稿版曾在 B 站发布，后来退回，仅自己可见。',[('X 原帖','https://x.com/LEVI_Tempest/status/2123382314571047353')]),
('bilingual','film','Let Him Cook · 双语版','历史投稿 · 已退回','03:48','保留原投稿文件，方便比较双语排版和英文版的节奏。',[]),
('inbounds','basket','严苛的快攻 · 四人版','未发布 · 投稿草稿','00:10','恩比德刚抢到篮板，四个人就往前场跑。保留原草稿，未投稿。',[]),
('motion','basket','四人跟拍 · 横屏','动作试片','00:04','观察球场的横移和四个角色跑步循环的相对速度。',[]),
('matchup','basket','凯尔特人对 76 人','赛前分析 · 样片','00:52','回看旧赛季的对阵预告，挑出能复用的开场、数据画面与收尾。',[]),
('social','basket','同一场球 · 精简版','短版试片 · v3','00:22','对照长版，看看二十多秒还留得下哪些关键信息。',[])]
def ticket_art(slug):
    star='<path fill="#fff5a6" stroke="#ec985a" stroke-width="2" stroke-linejoin="round" d="M0 -23 7 -8 24 -6 12 6 15 22 0 14 -15 22 -12 6 -24 -6 -7 -8Z"/>'
    ball='<g fill="#ff9b4e" stroke="#833e33" stroke-width="2.4"><circle r="21"/><path fill="none" d="M-21 0H21 M0-21V21 M-15-15Q-1 0-15 15 M15-15Q1 0 15 15"/></g>'
    shapes={
        'lihenyan':'<g transform="rotate(39)" stroke="#14485a" stroke-width="2"><path d="M-5 34V-27L0-37 5-27V34Z" fill="#fff8d8"/><path fill="#2d9c9a" d="M-6-22C-31-15-22 1-34 9Q-6-1-6-22M6-22C27-29 28-13 37-11Q13-5 6-22"/><path d="M-6-18H6M-6 27H6"/><circle cy="-19" r="5" fill="#fa7962"/><path d="M0-6V20" stroke-dasharray="1 6" stroke-linecap="round" stroke-width="3"/></g>',
        'xiaoqiao':star+'<path fill="#fff" d="M-31 12Q-26 23 -19 24Q-27 25 -30 35Q-32 26 -40 24Q-32 22 -31 12M23-34Q25-24 32-24Q24-22 23-14Q22-22 14-24Q22-25 23-34"/>',
        'tree':'<path fill="#198660" d="M0-33L20-6H13L26 14H17L31 32H-31L-17 14H-26L-13-6H-20Z"/><g transform="translate(0 -29)scale(.45)">'+star+'</g><g transform="translate(9 11)scale(.55)">'+ball+'</g><circle cx="-7" cy="-3" r="4" fill="#ffce78"/>',
        'solo':'<path stroke="#fff" stroke-width="4" stroke-linecap="round" d="M-49-8H-25 M-62 2H-32 M-42 10H-28"/>'+ball,
        'mini':'<g transform="translate(-12 7)scale(.85)">'+ball+'</g><g transform="translate(13 -16)scale(.52)">'+star+'</g>',
    }
    note='<path fill="#258491" d="M-9-18L20-25V7a10 7 0 1 1-5-6v-16L-4-10V15a10 7 0 1 1-5-6Z"/>'
    return '<svg viewBox="0 0 240 128" aria-hidden="true"><g transform="translate(186 78) rotate(-12)">'+shapes.get(slug,note if slug in ('cook','bilingual') else ball)+'</g></svg>'

def render():
    featured, trials, history = [], [], []
    for slug,bed,title,credit,duration,caption,posts in reels:
        if slug in ('cook','bilingual'):
            pieces = history
        elif slug in ('inbounds','motion','matchup','social'):
            pieces = trials
        else:
            pieces = featured
        links=''.join(f'<a href="{escape(url)}" target="_blank" rel="noopener">{label} ↗</a>' for label,url in posts)
        pieces.append(f'''<article id="play-{slug}" data-theme="{bed}" class="reel">
<button class="ticket" aria-label="播放 {escape(title)}">{ticket_art(slug)}<span>{credit}</span><b>▶</b><small>{duration}</small></button>
<h3>{escape(title)}</h3><p>{escape(caption)}</p><div class="byline">{links}</div></article>''')
    return '''<section id="screen" class="page"><div class="overline">SCREENING ROOM　/　2026</div><h2>放映厅</h2>
<p class="note">点播放键看私有存档，登录一次即可连续选片。原帖链接按发布记录保留，平台可能要求登录。</p>
<a class="ying-room" href="https://farmcan.pages.dev/creation/ying/"><span><strong>影 · 百相守梦</strong>　原片与成片同步对照</span><span>6 段视频 · 12 张设定与动作图　↗</span></a>
<div class="reels featured">'''+''.join(featured)+'''</div>
<details id="trials" class="previous"><summary>篮球试片　·　四人版草稿、横屏跟拍、赛前分析长短版</summary>
<div class="reels">'''+''.join(trials)+'''</div></details>
<details id="history" class="previous"><summary>早期作品与历史投稿　·　Let Him Cook 两版、詹姆斯逆战</summary>
<div class="reels">'''+''.join(history)+'''<article class="reel"><h3>詹姆斯逆战</h3><p>有发布记录，尚未找到可核对的原成片。</p><a href="https://www.douyin.com/video/7604461456020540714" rel="noopener" target="_blank">抖音原帖 ↗</a></article></div></details>
<dialog id="player"><div class="head"><h3></h3><button id="exitPlayer">关闭 ×</button></div>
<video controls playsinline preload="none" hidden></video><p role="status"></p><a id="screenAction" class="green"></a></dialog></section>'''
