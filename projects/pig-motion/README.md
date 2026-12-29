# 小猪动作库

[进入动作库](https://farmcan.pages.dev/creation/pig-motion/) · [影像花园](https://farmcan.pages.dev/creation/)

首版整理于 2026-12-29。以真实幼猪的动作外观为筛选条件，保留 34 组 Tenor、9 组 B 站视频截段和 3 条仅封面的国内原帖。新一轮收集的 16 组动图与 5 段视频可按「本轮新增」筛选。单条分享和整条视频互动分开看，不能推断某一动作带来的粉丝增长。原作者及发行许可并未逐一确认。

主站的「视频创作」卡和影像花园的导航都直接进入登录保护的查看器。本页不包含生成任务、签名链接或三视图。原有四个实拍动作保留，不收白底卡通鼻子。后续第五个动作照用户意见由纸箱遮脸。

## 更新

在本机素材目录旁运行 `python3 projects/pig-motion/compile.py "$SOURCE" "$OUT"`，使用独立的临时输出目录。按来源清单逐项核对标签、链接、重复镜头、格式和校验值。打包得到的 `pig-gallery.html` 是离线单文件，原媒体、路径和下载回执仅留本机或私有存储。导入站点前将清单内的文件逐个存入现有 CREATION_SCREEN，回读校验成功后只将 `pig-motion.html` 和 `media.json` 分别交给导航站的 `server/pig-motion.html` 与 `server/pig-motion-media.json`。不得把目录整体复制到静态站点。上线验收在导航站执行，覆盖首页、本页和每份媒体的访问权限及字节校验。
