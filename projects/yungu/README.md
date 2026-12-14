# 云谷园区 · 西区地面漫游

[进入步行视角](https://farmcan.pages.dev/creation/yungu/#walk) · [全园地图](https://farmcan.pages.dev/creation/yungu/) · [影像花园](https://farmcan.pages.dev/creation/)

本目录保留独立地图工程 `aliyun-yungu-3d` 的单文件构建结果。2026 年 12 月 14 日起可从影像花园顶部「云谷漫游」和主站「视频创作」进入。地图网页沿用主站登录保护，既有花园入口仍可匿名访问。

## 一号楼与小人预览

[小人跟随 · D 区起点](https://farmcan.pages.dev/creation/yungu/#follow/zD) · [二层出入口](https://farmcan.pages.dev/creation/yungu/#floor2) · [四层核心筒](https://farmcan.pages.dev/creation/yungu/#floor4) · [分区](https://farmcan.pages.dev/creation/yungu/#zones) · [园区门号](https://farmcan.pages.dev/creation/yungu/#gates) · [生活配套](https://farmcan.pages.dev/creation/yungu/#services)

全园点「小人预览」到一号楼东南角。步行中可按 V 或点左上角切换视角，手机用摇杆走、滑动画面环顾。小人和导览牌是为地图制作的示意模型。切换视角时保留当前位置。

- 两张生活配套图的方位和编号互相对照。只采用地点信息，原图和二维码不随站点发布。A 西南、B 西北、C 东北、D 东南，红箭头指向 D 区。各区是方位标记，图中未给精确边界。按图分开标出报告厅、访客中心和接访中心。47 项配套可以按编号、楼层、分类或名称查找，商户现况未确认，跳转至室外观察点。
- 园门记 1、2、3、5、6、7、8、9、10。东端门牌在图上留白，按[高德 6 号门](https://ditu.amap.com/place/B0I2P9KJLE)补标。[车库 4 号出入口](https://map.baidu.com/mobile/webapp/place/detail/uid=58bec66c4e334f8d0b1cc75c/i=0&showall=1)单独看待。
- [HPP 发布的功能图](https://www.jzda001.com/index/index/details?id=13767&type=1)用于重绘二层出入口方向和四层核心筒。图中没有指北针和电梯门牌，未把图中核心筒硬配到 A–D 各角。[阿里云实拍](https://developer.aliyun.com/article/1253168)中的 D3 旁有会议室指引，不能当作梯号。现场核对后可点选四层图的绿色位置自行标注，标签仅在本浏览器本地保存，可搜索和清除。发布版本不含推测的室内漫游样段。

## 怎么看

点「自动漫游」，从一号楼南广场穿过门廊进入内院，绕经报告厅下方和北侧球场，再回到西门、接送区、云广场，沿天桥步行至 3 号楼。路线按模型量约 1,536 米。支持 1、3、7 倍速和拖动进度。右上角可跳转，左上角可返回全园。鼠标拖动环顾，点击地面或用 WASD 移动。手机用左下角摇杆和滑动。

## 如何制作

[峥峥的哈工大漫游原帖](https://www.xiaohongshu.com/explore/6b1e32040000000009014f1d)提到通过 AI 辅助编写 Blender 建模脚本，使用 OSM 平面数据，部分道路和外观是推定。对照原视频的地面视角、跟随小地图和里程变化，为杭州云谷单独设计路线。参考视频和截图不进网站或仓库。

使用 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 和 WebGL 2 生成可交互的场景。以 [OpenStreetMap](https://www.openstreetmap.org/way/824020943) 的建筑与道路为起点，对照 [HPP](https://www.hpp.com/en/projects/alibaba-cloud-valley-park-hangzhou/)、[园区现场图](https://developer.aliyun.com/article/1253168)、[天桥航拍](https://www.asianewsphoto.com/articles/relation_detail/2022/20221215/204/1129834.html) 和 [Esri 世界影像](https://www.arcgis.com/apps/mapviewer/index.html?basemap=satellite&center=120.03315,30.32103&level=18)核对位置关系。地面、树木、建筑和贴图全部由程序生成。地理数据 © OpenStreetMap contributors，适用 ODbL 1.0。地图说明中可下载衍生数据。

这是非官方示意模型。西区是细化重点，东区保留楼栋和步道。门廊位置、绿化、球架、楼高、装饰和天桥坡度包含推定。没有办公楼室内、实时门禁或实测通行能力，不能替代现场指引。

更新时只替换 `projects/yungu/index.html`，随后运行 `python3 scripts/build.py` 和 `python3 scripts/check_creation.py`。使用既有导出脚本更新主站，复核首页入口、匿名边界、登录后文件哈希和浏览器交互。
