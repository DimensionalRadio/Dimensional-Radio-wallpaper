# 次元电台网页壁纸制作指南

次元电台内置网页壁纸引擎，使用系统 WebView2 渲染，不需要额外运行环境。把 `index.html` 放到独立目录，或在壁纸中心导入 `.zip` / `.html`，即可作为桌面壁纸使用。

宿主会在页面脚本运行前注入 `window.dradio`，提供属性双向同步、媒体与封面主色、音频频谱、暂停状态、桌面鼠标交互和外设灯光接口。新项目直接用 `window.dradio` 即可；导入的旧有 Wallpaper Engine 项目也会自动挂载兼容层。

> 本文档对应 `window.dradio` 1.4.0。

## 目录

```
web-sdk/
├─ README.md      本指南
├─ dradio.js      可选辅助脚本（画布推灯光的便捷方法）
├─ dradio.d.ts    TypeScript 类型声明
└─ example.html   可直接导入的单文件示例
```

`window.dradio` 已由宿主注入，不需要额外引入脚本。只有需要 `Dradio.lighting.pushCanvas(canvas)` 这类便捷方法时，再把 `dradio.js` 一起放进壁纸目录。

## 快速开始

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>我的网页壁纸</title>
  <style>
    html, body { margin: 0; height: 100%; overflow: hidden; background: #080b14; color: #fff; }
    #title { position: fixed; left: 48px; bottom: 48px; font: 600 42px/1.2 sans-serif; }
  </style>
</head>
<body>
  <div id="title">等待播放</div>
  <script>
    dradio.ready(() => {
      dradio.onMedia((media) => {
        document.getElementById('title').textContent =
          media.playing ? `${media.title} — ${media.artist}` : '等待播放';
      });

      dradio.onAudio((levels) => {
        const bass = (levels[0] + levels[1] + levels[2] + levels[3]) / 4;
        document.body.style.background =
          `hsl(${205 + bass * 40} 60% ${10 + bass * 8}%)`;
        dradio.lighting.setColor([125, 211, Math.round(160 + bass * 95)]);
      });
    });
  </script>
</body>
</html>
```

## 页面接口 `window.dradio`

| 成员 | 说明 |
| --- | --- |
| `version` | 桥接版本字符串，当前为 `1.4.0` |
| `PLAYBACK_STATE` | 播放状态常量：`STOPPED: 0`、`PLAYING: 1`、`PAUSED: 2`，与媒体快照里的 `playbackState` 对应 |
| `isWallpaper()` | 固定返回 `true` |
| `ready(callback)` | 等 DOM 解析完成后回调一次 |
| `getGeneral()` | 返回 `{ fps, language: 'zh-cn', isWallpaper: true }`（`fps` 随用户设置中的「网页壁纸帧率限制」变化，不限制时为显示器刷新率） |
| `getProject()` | 读取 `project.json` 顶层元信息：`{ title, author, version, date, description }` |
| `getProperties()` / `getProperty(key)` | 读取用户属性当前值；`directory` 类型的值固定为空字符串，不暴露本机路径 |
| `setProperty(key, value)` / `setProperties(patch)` | 修改属性；本地立即生效并通知监听者，同时回写宿主持久化。只接受 `project.json` 里定义过的可编辑属性（`directory` 只能由宿主面板选择），`file` 只接受资产库的 `https://dradio-assets.local/...` 媒体地址或空字符串，返回是否生效 |
| `onProperties(callback)` | 属性变化时回调，注册后立即收到一次当前快照；返回取消函数 |
| `getMedia()` | 读取当前媒体快照，不主动向宿主请求订阅 |
| `getPosition()` | 读取毫秒级精准播放位置（秒，宿主时间轴 + 播放中自动线性外推） |
| `onMedia(callback)` | 订阅媒体快照，首次调用会请求宿主推送媒体信息；返回取消函数 |
| `getLyrics()` | 读取当前实时歌词与整首歌词行快照 |
| `onLyrics(callback)` | 订阅实时歌词（含当前句、译文、罗马音、句内进度与整首 `lines` 时间轴）；返回取消函数 |
| `onAudio(callback)` | 订阅音频频谱（128 项，左右声道各 64 项），33ms 一帧；返回取消函数 |
| `getPaused()` | 当前是否暂停 |
| `onPaused(callback)` | 暂停状态变化时回调，注册后立即收到当前状态；返回取消函数 |
| `onError(callback)` | 订阅桥接错误 `{ code, message }`（通道超限、消息发送失败、脚本报错等）；返回取消函数 |
| `playback` | 桌面双向播控：`playPause()` / `next()` / `previous()` / `seek(seconds)` |
| `pickFile(options?)` | 弹出系统文件选择器导入自定义图片/视频背景，返回 `{ url, name, kind } \| null` |
| `randomFile(propertyKey)` | 从 `directory` 属性指向的文件夹随机取一个图片/视频，导入资产库后返回 `{ url, name, kind } \| null` |
| `lighting.isAvailable()` | 当前是否允许壁纸推灯效帧 |
| `lighting.onAvailability(callback)` | 灯光可用状态变化时回调，注册后立即收到当前状态；返回取消函数 |
| `lighting.setColor(color)` | 推一帧纯色 |
| `lighting.setImageData(encodedRgb, width, height)` | 推一帧 RGB 位图 |

### 媒体快照

`onMedia` 每次回调会给出完整快照，宿主在任一字段变化时推送：

```js
{
  enabled: true,
  title: '曲名',
  artist: '歌手',
  subTitle: '',          // 副标题，播放器提供时才有
  album: '专辑',
  albumArtist: '专辑歌手',
  genres: '',            // 流派，逗号分隔，播放器提供时才有
  contentType: '',       // 'music' | 'video' | 'image' | ''
  artwork: 'data:image/jpeg;base64,...', // 高清封面，可直接作为 img.src
  colors: {
    primary: '#5BA6FF',
    secondary: '#8C6BFF',
    tertiary: '#38BDF8',
    text: '#FFFFFF',
    highContrast: '#DCEBFF'
  }, // 宿主已从专辑封面提取主色/次色/第三色及自适应文字色，直接读取即可，无需自行计算封面像素；无封面时为默认占位
  playbackState: 1, // 0 停止，1 播放中，2 暂停，可对照 dradio.PLAYBACK_STATE
  playing: true,
  canSeek: true,         // 当前播放器是否支持拖动/跳转进度
  canSeekBackward: true, // 当前播放器是否支持向回跳转（如 QQ 音乐部分版本不支持）
  position: 42.318,   // 浮点秒（毫秒级精度）
  duration: 215.640,  // 浮点秒
  positionMs: 42318,  // 毫秒
  durationMs: 215640, // 毫秒
  updatedAt: 1766220000000, // 客户端收到时间轴更新时的时间戳（Date.now()）
  work: { name: 'Summer Pockets', kind: 'Exact' } // 命中 ACGN 作品库时返回，未命中为 null
}
```

### 桌面双向播控 `dradio.playback`

网页壁纸可以直接在桌面上控制当前播放器（无需用户切回播放器窗口）：

```js
dradio.playback.playPause();
dradio.playback.previous();
dradio.playback.next();
dradio.playback.seek(88.5); // 跳转到指定秒数（宿主会自动按 canSeek / canSeekBackward 拦截不支持的跳转）
```

### 精准进度 `getPosition()`

`dradio.getPosition()` 返回当前播放秒数（浮点）。播放器暂停或未播放时直接返回 `media.position`；播放中会根据宿主最后一次同步的 `timeline` 与本地 `performance.now()` 自动线性外推，网页端不需要自己维护推算定时器。

### 实时歌词与整首歌词行 `onLyrics`

这是次元电台网页壁纸的专属接口：页面调用 `dradio.onLyrics(callback)` 后，宿主会自动唤醒歌词引擎并推送当前句与整首歌词时间轴（`lines` 只在切歌或换源时发送一次，平时只推送轻量的当前句状态）：

```js
{
  hasLyrics: true,
  playing: true,
  text: '当前歌词正文',
  translation: '当前歌词译文',
  romanization: '当前歌词罗马音',
  lineElapsed: 1.42,   // 当前句已唱秒数
  lineDuration: 4.10,  // 当前句总时长（秒）
  position: 42.318,    // 含偏移校准的精准歌词秒数，供逐字高亮与 words.start 对齐
  activeIndex: 12,     // 当前高亮行索引，无高亮为 -1
  lines: [
    { time: 0.0, text: '...', translation: '...', romanization: '...' }
  ],
  words: [
    { start: 10.20, duration: 0.35, text: '君' } // 有逐字时间戳（QRC/ASS/YRC/TTML）时提供，否则为空数组
  ]
}
```

当页面注册了任意媒体监听、且宿主有媒体信息时，会弹出一次“次元电台已接管媒体信息”提示。

### 音频数据

`onAudio` 收到长度为 `128` 的数组，每个值范围 `0..1`，间隔 33ms。前 64 项和后 64 项内容相同（兼容 WE 的左、右声道双份结构），取前 64 项即可。

### 自定义媒体文件 `dradio.pickFile()`

网页壁纸可以安全地让用户选择本地图片或视频作为自定义背景，不需要暴露本地磁盘路径：

```js
const file = await dradio.pickFile({ accept: 'media' }); // 'image' | 'video' | 'media'
if (file) {
  // file = { url: 'https://dradio-assets.local/<hash>.mp4', name: 'bg.mp4', kind: 'video' }
  dradio.setProperty('bgFile', file.url);
}
```

宿主会把用户选中的文件复制到独立沙盒目录并映射到虚拟域名 `https://dradio-assets.local/`，天然支持大视频 Range 流式播放，也可直接交给 `project.json` 中 `type: "file"` 的属性持久化保存。

### 目录属性与随机媒体 `dradio.randomFile()`

`project.json` 里的 `directory` 属性由用户在设置面板选择文件夹，本机路径不会下发到页面。需要展示文件夹里的图片或视频时，按属性键向宿主要一个随机媒体文件：

```js
dradio.onProperties(() => {
  dradio.randomFile('customDir').then((file) => {
    if (!file) return; // 未选文件夹、目录不存在、没有媒体文件或请求超时
    document.body.style.backgroundImage = `url("${file.url}")`;
  });
});

setInterval(() => {
  dradio.randomFile('customDir').then((file) => {
    if (file) document.body.style.backgroundImage = `url("${file.url}")`;
  });
}, 10000);
```

- 返回值和 `pickFile` 相同：`{ url, name, kind }`，`url` 已是 `https://dradio-assets.local/...`；
- 只接受 `directory` 属性，其他键返回 `null`；
- 每次从文件夹里的图片/视频中随机挑一个，导入资产库后返回，最多等待 5 秒；
- `onProperties` 触发该目录键时建议立刻重新取一张，用户换目录后能马上生效。

### 桌面交互

桌面壁纸窗口本身点击穿透，宿主会用低级鼠标钩子接住桌面上的操作，再按指针所在位置把标准 DOM 事件派发到页面：

- `pointerdown` / `pointermove` / `pointerup` / `pointerleave`、`mousedown` / `mousemove` / `mouseup`、`click` / `dblclick`、`wheel` 都能正常监听；
- `pointerId` 固定为 `1`，`pointerType` 为 `'mouse'`，`isPrimary` 为 `true`；`setPointerCapture` / `releasePointerCapture` 已做兼容；
- 坐标是视口 CSS 像素，和 `document.elementFromPoint()` 一致；滚轮事件用 `deltaY`；
- 不需要额外调接口，直接用 `addEventListener` 写交互即可。

### 桥接错误 `dradio.onError()`

宿主消息超过大小上限、发送失败，或页面脚本抛错时，宿主会回一条错误并经 `onError` 通知页面；错误对象是 `{ code, message }`，可以拿来做兜底提示或降级：

```js
dradio.onError((error) => {
  console.warn('[dradio]', error.code, error.message);
});
```

### 用户属性与 `project.json`

纯 HTML 没有属性定义，`setProperty` 不会生效。需要壁纸元信息、属性面板和宿主持久化时，在壁纸同目录放一份 `project.json`。

#### 顶层元信息字段

宿主会解析以下顶层字段，并通过 `dradio.getProject()` 暴露给网页（返回 `{ title, author, version, date, description }`）：

```json
{
  "title": "次元电台 · 专辑律动台",
  "author": "次元电台官方",
  "version": "1.1.0",
  "date": "2026-12-20",
  "description": "一句话介绍壁纸功能与视觉风格",
  "type": "web",
  "file": "index.html",
  "preview": "preview.png",
  "tags": ["Music", "Official"]
}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 壁纸名称 |
| `author` | 推荐 | 作者署名（缺失时会回退读取 `general.author`） |
| `version` | 推荐 | 版本号，支持字符串或数字（宿主统一转成文本） |
| `date` | 推荐 | 更新日期，例如 `"2026-12-20"`（兼容 `updatedAt` / `updated`） |
| `description` | 推荐 | 壁纸简介 |
| `type` | 是 | 固定填 `"web"` |
| `file` | 是 | 入口 HTML 相对路径，默认 `"index.html"` |
| `preview` | 推荐 | 封面预览图相对路径 |
| `tags` | 可选 | 标签数组，用于分类筛选 |

#### 可编辑属性（`general.properties`）

通过 `dradio.getProperties()` / `dradio.onProperties()` 读取，通过 `dradio.setProperty(key, value)` / `dradio.setProperties(patch)` 回写——桌面内嵌设置面板与主程序「壁纸设置」抽屉共用同一份宿主存储，两边会保持实时一致。

支持的可编辑类型为 `bool`、`slider`、`color`、`combo`、`textinput`、`file`、`directory`。

- `color` 属性的值格式是 `"r g b"`，三个 `0..1` 浮点数，例如 `"0.490 0.827 0.988"`。
- `file` 属性保存的是资产库地址 `https://dradio-assets.local/<16 位指纹>.<媒体后缀>`，可直接用于 `img.src` 或 CSS `url()`；用 `pickFile()` 选文件后写回属性即可持久化。
- `directory` 属性的值固定为空字符串，不暴露本机路径；选完文件夹后通过 `randomFile(属性键)` 取随机媒体。
- 把自定义主色属性的键写成 `schemecolor`，宿主会把它同步为应用主题色；纯黑 `#000000` 视为未指定。

## 灯光接入

壁纸只负责推灯效帧，具体硬件由宿主的灯光总调度统一分发：iCUE、Razer Chroma、ASUS Aura、Maxsun Sync、七彩虹、精粤、国产机械键盘、Windows 动态光效（HID LampArray）都走同一条链路，不需要为某个提供方单独写代码。

宿主按下面的优先级决定来源：

1. 演出开启时，内置灯效优先；
2. 平时有壁纸帧时由壁纸接管；
3. 壁纸 2.5 秒没有新帧，或壁纸暂停/切走，自动退回内置灯效。

用户在设置里需要打开「允许次元电台接管 RGB 设备」和「允许壁纸接管 RGB 设备」，并至少启用一个 RGB 提供方，`lighting.isAvailable()` 才会返回 `true`。设置变化会通过 `lighting.onAvailability` 实时通知页面。

### 颜色格式

`lighting.setColor(color)` 支持：

| 格式 | 示例 |
| --- | --- |
| `[r, g, b]` | `[125, 211, 252]` |
| `{ r, g, b }` | `{ r: 125, g: 211, b: 252 }` |
| 整数 | `0x7DD3FC` |
| 十六进制字符串 | `'#7DD3FC'` |

### 位图帧

`lighting.setImageData(encodedRgb, width, height)` 接收的 `encodedRgb` 是长度为 `width * height * 3` 的二进制字符串，每像素按 `R、G、B` 三字节排列，不是 Base64，也不是 Data URL。

限制：

- 提交前会缩到最多 40000 像素；
- 宿主单边上限 200 像素，Base64 后消息不超过 400000 字符；
- 页面侧按 33ms 合并，高频调用只保留最后一帧。

使用 `dradio.js` 时可以直接推送画布/视频/图片：

```html
<script src="dradio.js"></script>
<script>
  const canvas = document.querySelector('canvas');
  function frame() {
    if (Dradio.lighting.isAvailable()) Dradio.lighting.pushCanvas(canvas);
    requestAnimationFrame(frame);
  }
  frame();
</script>
```

`pushCanvas` 会自动缩放、去掉 Alpha 通道、编码并调用 `setImageData`。放一个缩放后的 64×36 左右的画布就够了，不要每帧从 4K 画布取像素。

## 示例

- **客户端内置完整示例**：打开 **次元电台 → 壁纸中心**，可直接设为桌面的 **「次元电台 · 专辑律动台」** 演示了完整的 `window.dradio` 能力（封面主色流光背景、旋转黑胶唱片卡片、4 种频谱样式、桌面时钟、内嵌悬浮设置面板与 `setProperties` 双向同步、外设灯效联动以及暂停节能）。
- **单文件最小示例**：[`example.html`](./example.html) 是自包含的单文件网页，导入次元电台即可在桌面查看效果，包含：
  - 媒体标题、歌手、封面与宿主下发的专辑主色（`media.colors.primary`）；
  - 64 段音频频谱可视化；
  - 音乐播放时按频谱推送灯光帧，无音频时推送封面图或主题色；
  - 灯光接管状态实时显示；
  - 读取 `schemecolor` 属性覆盖页面主题色。

## 迁移兼容

新项目一律建议使用 `window.dradio`（接口更精简，灯光一次覆盖所有已启用提供方）。如果目录里包含 `project.json`，宿主还会按需挂载 Wallpaper Engine 常用接口（媒体监听、音频监听、属性监听、目录随机媒体、`wpPlugins.led` 与 `window.cue`）作为旧项目迁移兼容；纯 HTML 项目无需关心这些接口。

`window.dradio` 和 Wallpaper Engine 网页接口的对应关系：

| Wallpaper Engine | 次元电台 `window.dradio` |
| --- | --- |
| `wallpaperPropertyListener` | `onProperties` / `setProperty` / `setProperties` |
| `wallpaperRegisterMedia*Listener` | `onMedia`（统一快照） / `getPosition` |
| `wallpaperRegisterAudioListener` | `onAudio` |
| `wallpaperMediaIntegration` | `PLAYBACK_STATE` / 媒体快照里的 `playbackState` |
| `wallpaperRequestRandomFileForProperty` | `randomFile(propertyKey)` |
| `wallpaperPropertyListener.setPaused` | `onPaused` |
| `wpPlugins.led` / `window.cue` | `lighting` |
| 桌面鼠标 DOM 事件 | 直接使用标准 `pointer*` / `mouse*` / `wheel` 事件 |

## 帧率限制与节能

用户可在「设置 → 壁纸 → 网页壁纸帧率限制」选择 **不限制 / 60 FPS / 30 FPS / 15 FPS**（默认不限制）。宿主会以零重载的方式实时生效：

- 幂等包装 `window.requestAnimationFrame` 按目标 FPS 节流回调（同时兼容取消帧 `cancelAnimationFrame`）；
- 对 Wallpaper Engine 网页项目同步派发 `window.wallpaperPropertyListener.applyGeneralProperties({ fps })`（不限制时传入当前显示器刷新率）；
- 改档时立即热更新，不重载页面。纯 CSS 动画不受 `requestAnimationFrame` 节流影响，重动画建议统一驱动自 `requestAnimationFrame`。

## 注意事项

- 页面运行在本地虚拟域名下，不要依赖 `file://` 协议或本地绝对路径，资源一律用相对路径。
- 壁纸引擎会自动暂停/恢复页面动画与媒体播放，音频回调在暂停时不会触发。
- 为保证离线可用，第三方字体、脚本、图片建议随壁纸一起打包。