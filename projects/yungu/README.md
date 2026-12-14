# 云谷园区 · 西区地面漫游

[进入步行视角](https://farmcan.pages.dev/creation/yungu/#walk) · [全园地图](https://farmcan.pages.dev/creation/yungu/) · [影像花园](https://farmcan.pages.dev/creation/)

本目录保留独立地图工程 `aliyun-yungu-3d` 的单文件构建结果。2026 年 12 月 14 日起可从影像花园顶部「云谷漫游」和主站「视频创作」进入。地图网页沿用主站登录保护，既有花园入口仍可匿名访问。

## 怎么看

点「自动漫游」，从 1 号楼南广场穿过门廊进入内院，绕经总部连廊和北侧球场，再回到西门、接送区、云广场，沿天桥步行至 3 号楼。路线按模型量约 1,536 米。支持 1、3、7 倍速和拖动进度。右上角可跳转，左上角可返回全园。鼠标拖动环顾，点击地面或用 WASD 移动。手机用左下角摇杆和滑动。

## 如何制作

[峥峥的哈工大漫游原帖](https://www.xiaohongshu.com/explore/6b1e32040000000009014f1d)提到通过 AI 辅助编写 Blender 建模脚本，使用 OSM 平面数据，部分道路和外观是推定。对照原视频的地面视角、跟随小地图和里程变化，为杭州云谷单独设计路线。参考视频和截图不进网站或仓库。

使用 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 和 WebGL 2 生成可交互的场景。以 [OpenStreetMap](https://www.openstreetmap.org/way/824020943) 的建筑与道路为起点，对照 [HPP](https://www.hpp.com/en/projects/alibaba-cloud-valley-park-hangzhou/)、[园区现场图](https://developer.aliyun.com/article/1253168)、[天桥航拍](https://www.asianewsphoto.com/articles/relation_detail/2022/20221215/204/1129834.html) 和 [Esri 世界影像](https://www.arcgis.com/apps/mapviewer/index.html?basemap=satellite&center=120.03315,30.32103&level=18)核对位置关系。地面、树木、建筑和贴图全部由程序生成。地理数据 © OpenStreetMap contributors，适用 ODbL 1.0。地图说明中可下载衍生数据。

这是非官方示意模型。西区是细化重点，东区保留楼栋和步道。门廊位置、绿化、球架、楼高、装饰和天桥坡度包含推定。没有办公楼室内、实时门禁或实测通行能力，不能替代现场指引。

更新时只替换 `projects/yungu/index.html`，随后运行 `python3 scripts/build.py` 和 `python3 scripts/check_creation.py`。使用既有导出脚本更新主站，复核首页入口、匿名边界、登录后文件哈希和浏览器交互。
