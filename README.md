# 稻城亚丁 · 中国山岳三维志 ｜ Daocheng Yading

**[在线游览 · Live tour ↗](https://ironadd.github.io/daocheng-yading-3d/)**　·　[模型下载 · Blender + GLB](https://github.com/ironadd/daocheng-yading-3d/releases/latest/download/daocheng-yading-3d-models.zip)　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

从洛绒牛场看央迈勇雪顶，沿林间栈道走向珍珠海。<br>
[Walk through Luorong Pasture](https://ironadd.github.io/daocheng-yading-3d/#luorong/walk/1/0) and look upstream past the grazing yaks to the snow peaks. A second trail leads through the woods from Chonggu Temple to Pearl Lake.

[![从洛绒牛场沿贡嘎河望向央迈勇的场景渲染](docs/preview.jpg)](https://ironadd.github.io/daocheng-yading-3d/)

[地形数据许可](public/DATA.txt)

在洛绒牛场看牦牛沿着贡嘎河吃草，顺着水流向上游眺望，央迈勇的雪顶就在谷地尽头。北面的冲古寺有藏式白墙和鎏金屋顶。沿林中栈道走到珍珠海，可以隔着深绿色的湖面看仙乃日。另一段山路通往浅蓝色的牛奶海，越过岩脊便能看到颜色更深的五色海。

Three.js 场景提供 24 个机位和 7 段可独立进入的路线。可选择日出、晴昼、晚霞与月夜，调整云量、积雪、画质和动画。高画质下湖面会随光照切换更新倒影。

## 七段步道

|路线|模型长度|沿途所见|
|---|---:|---|
|[洛绒牛场](https://ironadd.github.io/daocheng-yading-3d/#luorong/walk/1/0)|962 米|牧屋、草甸、河曲与央迈勇|
|[扎灌崩到冲古寺](https://ironadd.github.io/daocheng-yading-3d/#chonggu/walk/2/0)|716 米|林间溪桥、白塔和寺院|
|[冲古寺到珍珠海](https://ironadd.github.io/daocheng-yading-3d/#pearl/walk/3/0)|969 米|落叶松林、心宝湖、珍珠海和仙乃日|
|[冲古草甸](https://ironadd.github.io/daocheng-yading-3d/#chonggu-grass/walk/4/0)|1,032 米|湿地、河滩与夏诺多吉|
|[洛绒牛场到牛奶海](https://ironadd.github.io/daocheng-yading-3d/#milk/walk/5/0)|3,260 米|贡嘎措、岩脊、冰碛坡和牛奶海|
|[牛奶海到五色海](https://ironadd.github.io/daocheng-yading-3d/#colors/walk/6/0)|945 米|碎石湾、垭口和五色海|
|[亚丁村](https://ironadd.github.io/daocheng-yading-3d/#village/walk/7/0)|465 米|村口、林缘、平顶石屋和白塔|

点底栏选择机位，左右方向键切换。鼠标或单指拖动环顾，滚轮或双指缩放。按 H 收起界面。「巡游」会依次展示各处风景。

进入「徒步」后可以选站、拖动高程图、展开路线图或开启自动前行。按 W 和 S 前后移动、A 和 D 小幅横移、Shift 加速、Esc 退出。手机可使用屏幕箭头。沿途可复制地址，从相近里程继续。扬声器控制程序合成的环境声，默认关闭。

## 本地运行和模型导出

推荐 Node.js 22、npm 与支持 WebGL 2 的浏览器。导出中文匾额需要本地中文字体。

```sh
npm ci
npm run dev
npm test
npm run build
npm run export
blender -b --factory-startup -P tools/blender_scene.py -- --glb exports/daocheng-yading-3d.glb
```

- 网站由 `dist/` 发布。网页直接载入高程和程序纹理，动态生成场景，无须下载 GLB。手机默认降低渲染分辨率。
- `tools/export.mjs` 生成 `exports/daocheng-yading-3d.glb`，包含约 36.86 公里见方的区域、内嵌材质和相机。远景植被经过简化，平面树冠在导出时换为实体几何。
- `tools/blender_scene.py` 面向 Blender 5.3。脚本设置晴天天空、山体高度着色与大气透视，打包纹理并保存 .blend 和 JPG。只预览构图可追加 `--samples 16 --width 1280 --preview-only`。光照切换、体积云与水波动画由网页提供。
- `npm test` 检查地形、机位、路线里程、相机转场、网格索引和地表物嵌入深度。每 5 厘米检查步道与地表、障碍物的净空，另在中线和两侧以膝、胸、眼三种高度对场景三角网格采样。测试范围限于设定路线及相机转场，自由观察时仍可能遇到遮挡。

## 地形与重建范围

原点在北纬 28.405°、东经 100.371°。单位为米，X 向东、Z 向南、Y 向上，Y 为零时海拔为 4,100 米。Copernicus DEM GLO-30 经过局部平面投影，重采样为 1,537 × 1,537 个间距 24 米的高程点。网页与 Blender 外围覆盖约 36.86 公里见方的区域。仓库内已含派生数据。安装 NumPy、Pillow、SciPy 后，可以依次执行 `python tools/terrain.py` 与 `python tools/shade.py` 重新生成高程和山体遮蔽图。

三座主峰按 2023 年公布的高程调整至央迈勇 6,033 米、仙乃日 5,998.5 米、夏诺多吉 5,951.3 米。卫星高程会平滑尖脊，树冠也会影响林下地面，模型在局部补出陡壁、岩肋和雪沟，并对步道、寺院、湖泊与河床附近的地形作了调整。湖岸、河道、色带和水位只表达地貌与光色关系，不对应特定日期或实测水深。村屋、寺院、牧场、动植物、指示牌与道路为艺术化重建。

步道长度由模型三维弧长得出。只展示部分游览段，各段之间通过切换机位进入。峰顶、蛇湖等由空中机位展示，没有通往山顶的徒步线。本项目使用 AI 辅助编程和建模，仅供浏览与学习，不能用于导航、测绘或登山决策。

## 资料与照片参考

- [国家林草局发布的山峰高程消息](https://www.forestry.gov.cn/c/www/kjkjxw/529581.jhtml)用于核对三座山峰的海拔。[稻城县政府旅游区资料](https://www.daocheng.gov.cn/dcxrmzf/c102548/201611/535e102ad1fc4747bbd84564b4b2978a.shtml)与[稻城亚丁景区游览指南](https://www.yading.cn/_20170925/0925499837.pdf#page=11)用于核对山谷、湖泊与游线关系。
- [稻城亚丁沿途摄影图集](https://you.ctrip.com/travels/Aden25006/3997942.html)用于比对冲古寺白墙与金顶、洛绒牛场河曲、央迈勇山形和三处湖泊的水色。[亚丁摄影手记](https://www.meipian.cn/4v01f2ac)补充了步道和林间视角。照片只用于观察，没有收入项目或制成贴图。
- 地理位置参考 [OpenStreetMap](https://www.openstreetmap.org/#map=13/28.405/100.371)，© OpenStreetMap 贡献者。

## 许可

原创代码与自建模型采用 [MIT](LICENSE)。Three.js 许可见 [THREE-LICENSE.txt](public/THREE-LICENSE.txt)。高程数据和含有地形的模型适用 [Copernicus 数据条款](public/DATA.txt)，再分发时请保留数据来源、许可和免责说明。

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/siguniangshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/siguniangshan.webp" alt="四姑娘山 · Mount Siguniang"><br><strong>四姑娘山</strong><br><sub>Mount Siguniang</sub></a><br><a href="https://github.com/ironadd/siguniangshan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/gonggashan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/gonggashan.webp" alt="贡嘎山 · Mount Gongga"><br><strong>贡嘎山</strong><br><sub>Mount Gongga</sub></a><br><a href="https://github.com/ironadd/gonggashan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/meilixueshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/meilixueshan.webp" alt="梅里雪山 · Meili Snow Mountains"><br><strong>梅里雪山</strong><br><sub>Meili Snow Mountains</sub></a><br><a href="https://github.com/ironadd/meilixueshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
