# Video Creation 的存取与交接

2026-12-12。先打开本机的 `local/library/index.html`。首页按角色表情、音乐影像、篮球短片、游戏创意、参考素材和制作手册分成六片花圃。搜索作品名可直接进图册和成片。点「查文件」在该作品内按文件名、版本、格式、内容摘要和目录查。点「全部文件」回到根路径，「清空筛选」回到整个素材库。原件在活动目录，快照可用于核对历史；修改前先恢复一份。

## 一个内容放哪儿

| 内容 | 权威入口 | 收录条件 |
| --- | --- | --- |
| 题材与早期灵感 | projects/garden.json 和 projects/catalog.json | 前者是导航，后者保留旧栏目。未制作只写构想 |
| 独立作品 | projects/项目名/README.md | 开始制作即建。交代状态、工作稿、来源、失败、当前采用版和下个判断 |
| 可复用角色 | ip/角色名/ | 母版、角色规则、原创表情、版本。形态待选先放 studies 或 family 下 |
| 设计方法与历史探索 | ip-design/ | 跨项目方法和已存在的试稿保留。升为正式角色时指向唯一母版 |
| 通用原创贴图 | assets/类型/ | 独立记录作者、来源、修改、权利与适用范围。权利不清留在本机 |
| 实拍、录音、截图、平台记录、参考图 | 本机 local/vault/项目名/ 或原工程对应的外部路径 | 只纳入获准保存的内容，私有原件不放公开 Git。密钥、Cookie 和临时签名链接不入库 |
| 研究与教程 | research/主题-日期.md、docs/ | 有观察时间、来源和结论放研究。可复用步骤与验收口径放手册 |
| 工具与页面 | scripts/、site/ | 数据和模板分离。dist/ 只放白名单构建产物，local/library/ 是可再生成的私有索引 |

旧项目如 xiaoying/wangzhe、local/jensen-community-v4 到 v7、local/crab-atlas、ip/wang/audio 等保持原路径。它们已在脚本中按目录前缀映射，匹配更长者优先。剪映可能引用绝对路径，禁止为统一命名直接移动。新增作品先使用以下结构，按需建子目录。

```text
projects/<slug>/README.md         进度、边界、下次从哪里开始
projects/<slug>/reviews/          决策、验证和版本差异
local/vault/<slug>/source/<日期>/ 原件、来源与许可
local/vault/<slug>/work/v001/     生成输入、可编辑工程、草稿
local/vault/<slug>/delivery/v001/ 认可的输出和可选移交包
local/vault/<slug>/review/v001/   检查样张、否决原因
local/vault/<slug>/receipts/      平台草稿、发布回执分存
```

- 项目标识用小写英文和短横线，例 `76ers-fast-break-meme`。同名活动再加日期。中文原始文件名不改。导出件按 `<slug>-<用途>-v003-<画幅>-<语言>.<扩展名>`，同版不同平台另加平台名。
- 原件只读留一份，衍生稿注明父版本。内容相同只标记重复，不删原路径。一次变动一个新版本，保留否决与采用原因。版本号大不代表认可。
- 新收素材随目录记录标识、原文件名、作者、原网址或本地来处、取得日期、许可及限制、用途、改动、版本和审核状态。第三方素材默认待核，缺出处就写未知。脚本补大小、原修改时间和 SHA-256。[登记模板](archive-template.md)
- 进新栏目时改 projects/garden.json 的条目，再在 projects/garden-notes.json 追加同标识的公开笔记，并在 scripts/library.py 的 routes 与 quick 增加文件前缀和快捷入口。新物种先查[家族选角规则](../ip/crabro/family/README.md)。旧工作区仍有个别本机记录无授权结论，收录与许可分开。

## 快照与恢复

根目录运行 Python 3.10 或更高版本。默认快照保存在 `~/Movies/Video-Creation-Archive/`，子目录按名称隔离。如外部源迁移，先确认位置再改 scripts/media_snapshot.py 的 EXTERNAL。只用仓内范围可加 `--scope workspace`，此时不会收外部文件。

```sh
name=$(date +%Y%m%d-%H%M%S)
python3 scripts/check_crabro.py --atlas
python3 scripts/media_snapshot.py backup --scope all --name "$name"
python3 scripts/media_snapshot.py verify "$name"
python3 scripts/library.py "$name"
python3 scripts/media_snapshot.py restore "$name" workspace/README.md --to "$HOME/Movies/recovered-$name.md"
```

只恢复到新文件，不覆盖。归档保存普通文件内容和路径，清单另记时间与可执行位。旧的同内容文件会在快照之间共享只读硬链接，禁止直接修改归档。独立工作区原件不参与硬链接。不会备份 Git 历史、符号链接、扩展属性、依赖、缓存、诊断日志、密钥、*.private.json、dist 或本机生成的索引。私有索引用快照重建，原件更改后旧清单仍描述快照。缺外部原件会中止全量备份，查明迁移位置再重跑。实际工程恢复还需用原软件检查媒体重连与播放。

整理前另存了 2026-12-12-before/workspace 与 SHA256SUMS，含旧网页、未提交改动及可能的历史私有记录，限本人本机查看。此早期副本没有后续过滤，切勿外发。外部独立快照 2026-12-12-external 仅取点名的 AI-Music 录音目录、两个 MOV、两个剪映项目、公孙离参考和四份音乐对照源。工作区及外部总快照以文件树标明的名字为准。首次整理找回的 76 人预览与 Crabro 历史头像另存 local/vault，原路径及校验值见各自的 origin-checksums.json。

## 本机、OSS 与网站

- 本机存源文件与工作副本。当前快照和原件同盘，可找回覆盖或误改，无法抵御丢盘。不要将私有索引或上级工作区作静态站根目录。
- OSS 是可选异地副本。只在明确指定远端范围、权限与费用后使用。建议按 `video-creation/<slug>/<用途>/<版本>/<sha256>/<文件名>` 存私有对象。逐件检查来源与上传权，保留本地原件。上传后匿名应拒绝，授权下载后以 SHA-256 比对；记录对象键、版本、校验时间与恢复样本。凭据和签名地址不入清单。只做本机备份时不标云端已完成。
- 站点复用 /creation/。公开构建只导出 index.html、ai-music/index.html、style.css、favicon.svg 和哈希清单。角色照片、第三方媒体、原始录音、回执和文件列表不得带入。公开交付另按 AGENTS.md 走隐私检查、显式导出、既有站部署验证与状态登记。

## 云端灵感本

公开内容来自 projects/idea-bank.json，按六个主题和灵感、试稿、作品、研究四个阶段浏览。个人想法通过正式站「我的灵感」单独登录，保存在 Cloudflare D1 的 creation_ideas_v1 表。读写请求均经过现有站点门禁；使用同一站点凭据的登录者共享这些记录。归档阶段可保留暂不制作的想法，删除需确认。每次更新都校验修订号，遇到冲突请先复制草稿，再重新载入最新内容。个人想法不自动变成公开作品，也不包含在本机媒体快照中。

与公开网页同步时，显式审阅后将选题写进 idea-bank.json。发布站只接收四份静态文件和清单，发布后回查正式域名。亮色花园使用本地打包的 Three.js 和两张同源静帧，主机按构建结果计算两个脚本的 CSP 哈希。
