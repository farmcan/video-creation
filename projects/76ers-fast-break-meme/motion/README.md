# 六帧表情包跟拍工程

这段 HyperFrames 合成有 4.2 秒、1280 × 720，默认无声。用 Node.js 22 或更新版本，在此目录执行。

```sh
npm run dev
npm run check
npm run render -- --output follow-motion.mp4 --fps 30
```

依赖固定为 HyperFrames 0.10.24 和 GSAP 3.15.0，首次启动需要网络下载。

## 换题材时复用

1. 给角色确定一套动作顺序。每个角色用同一个画布、同一基线导出六张 360 × 360 的透明 PNG，依次横排成 2160 × 360 的 PNG。原案例的可编辑帧位于 [poses/](poses/)。缩小预览时核对手脚、衣边和五官，再看第六帧切回第一帧。
2. 把宽幅背景与角色图放进 [assets/](assets/)。确定出片宽高，先裁一段背景做首帧，给镜头预留横移的空间。沿需要的方向平移背景，检查首尾都能铺满画面。
3. 在 [index.html](index.html) 调整四个角色的起点、尺寸和错层。[设计简记](DESIGN.md)记录了这版的动作关系。用 `data-phase` 错开初始姿势，`data-cadence` 改脚步频率，用 GSAP 的队形和单人位移调节屏幕位置。想换角色数量，可增删 `.runner` 节点。想换片长，要同步调整合成长度、图层时长、运动关键帧与姿势循环的时间上限。
4. 有可使用的本地音轨时，将它放在 `assets/local-audio.m4a`，把下列节点放在 `</main>` 前。音轨更长时可先裁切。导出后分别确认首帧、跑步循环、剪点和声音。

```html
<audio src="assets/local-audio.m4a" data-start="0" data-duration="4.2" data-track-index="2" data-volume="1"></audio>
```

## 素材来源

六帧角色是以一粒塔塔酱的模板动作描改的球员版本。保留署名，商业用途须另获授权。球场底图为生成的费城主场风格背景。公开工程使用自行绘制的角色帧与生成的球场，本地有声样片使用王者参考帖的短音频。人物组合服务于篮球梗。[原作](https://xhslink.com/o/5ZIEIyrFBWu) · [六帧模板](https://xhslink.com/o/6XF9aaRe4Nf) · [王者参考](https://xhslink.com/o/3gy5wFE5DZX)
