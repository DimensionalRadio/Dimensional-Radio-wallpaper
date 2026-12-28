# Dimensional Radio Wallpaper Repository

[次元电台（Dimensional Radio）](https://github.com/DimensionalRadio/DimensionalRadio) 的在线壁纸索引仓库。客户端「壁纸中心」通过本仓库的 `wallpapers.json` 拉取社区与精选壁纸清单。

## 制作网页壁纸

次元电台内置网页壁纸引擎，宿主会在页面脚本运行前自动注入 `window.dradio` 1.4，提供属性双向同步、媒体信息与封面主色、音频频谱、暂停状态、桌面鼠标交互、目录随机媒体和外设 RGB 灯光接口。客户端壁纸中心已内置官方示例「次元电台 · 专辑律动台」，完整接口说明、可选辅助脚本与单文件示例见 [网页壁纸制作指南](./web-sdk/README.md)。

## 如何投稿壁纸

### 方式一：客户端内一键投稿（推荐）
1. 打开 **次元电台 → 壁纸中心 → 投稿壁纸**；
2. 填写壁纸名称、类型、分辨率、署名、下载链接等信息（可点击 **校验链接** 提前验证，或点击 **选本地文件计算** 自动生成 SHA-256、MD5 与文件大小）；
3. 点击 **前往 GitHub 提交**，系统会自动预填 Issue 表单，确认无误后提交即可；若不便访问 GitHub，可点击 **复制投稿信息** 后发给社区维护者或 QQ 群代为提交。

### 方式二：直接在 GitHub 提交
前往本仓库的 [Issues](../../issues/new?template=submit-wallpaper.yml) 选择「投稿壁纸」模板并按表单填写提交。

---

## 壁纸规格建议

- **画面比例**：推荐 `16:9`（如 `1920x1080`、`2560x1440`、`3840x2160`）横屏无黑边素材，适合作为桌面动态背景循环播放；
- **视频格式**：推荐 `MP4`（H.264 / HEVC，帧率 `30/60fps`，无明显水印或片头片尾黑场）；
- **下载链接**：支持 **QQ 闪传（`qfile.qq.com`）**、**QQ 邮箱文件中转站** 或其他稳定的 **HTTP/HTTPS 直链**；
- **完整性校验**：视频壁纸建议附上 `64 位小写 SHA-256` 与文件字节数（`md5` 仅作兼容保留），客户端下载完成后会自动流式校验，防止损坏或下错文件。

---

## `wallpapers.json` 字段说明

仓库根目录的 `wallpapers.json` 结构为 `{ "items": [ ... ] }`，单条记录字段如下：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 唯一标识（如 `honkai3-part2-4k`） |
| `title` | `string` | 是 | 壁纸展示名称 |
| `kind` | `string` | 是 | 资源类型：`video`（视频）、`image`（图片）或 `web`（网页） |
| `download` | `string` | 是 | 下载地址（支持直链、QQ 闪传、QQ 邮箱分享） |
| `description` | `string` | 否 | 简短介绍 |
| `author` | `string` | 否 | 制作 / 投稿者署名 |
| `date` | `string` | 否 | 收录日期（`YYYY-MM-DD`） |
| `cover` | `string` | 否 | 卡片封面图 URL |
| `preview` | `string` | 否 | 预览视频 URL（留空时客户端回退复用 `download`） |
| `resolution` | `string` | 否 | 分辨率（如 `3840x2160`） |
| `size` | `number` | 否 | 文件大小（字节） |
| `sha256` | `string` | 视频推荐 | 文件 64 位小写 SHA-256 校验值（主校验字段） |
| `md5` | `string` | 兼容保留 | 文件 32 位小写 MD5 校验值（可选） |
| `tags` | `string[]` | 否 | 分类标签（如 `["推荐", "4K", "经典"]`） |

### 示例条目

```json
{
  "items": [
    {
      "id": "example-scene-4k",
      "title": "星海夜巡",
      "description": "4K 60fps 无缝循环桌面动态壁纸",
      "author": "Gorden",
      "date": "2026-12-15",
      "cover": "https://example.com/cover.jpg",
      "preview": "",
      "download": "https://qfile.qq.com/...",
      "resolution": "3840x2160",
      "size": 125829120,
      "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "md5": "d41d8cd98f00b204e9800998ecf8427e",
      "kind": "video",
      "tags": ["推荐", "4K"]
    }
  ]
}
```

---

## 版权与下架说明

本仓库收录的在线壁纸资源均来源于公开网络整理与社区投稿，版权归原作者及相关权利人所有，仅供个人学习交流与本地桌面美化使用，严禁用于任何商业用途。如涉及版权或授权问题，请通过 [Issues](../../issues) 联系我们及时下架处理。
