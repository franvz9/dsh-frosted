# dsh-frosted

[![License: MITNC-1.1](https://img.shields.io/badge/License-MIT%20%2B%20No%20Capture%20(MITNC--1.1)-blue.svg)](LICENSE)
![Platform](https://img.shields.io/badge/macOS-Obsidian%201.14%2B-lightgrey)

[English](README.md)

**毛玻璃 Obsidian 主题 + 配套插件。** 侧栏和功能区变成真正透出桌面的玻璃，正文是一张干净的白色圆角卡片。视觉由主题绘制，插件只负责 CSS 做不到的几个开关。

> 本主题是 [**Cupertino**（作者 Alexis C）](https://github.com/svnaxis/obsidian-cupertino) 的派生作品（上游为 MIT），样式表约 93% 来自上游；毛玻璃层、正文卡片布局和插件是新增部分。见[致谢](#致谢)。

## 截图

| 深色 | 浅色 |
| --- | --- |
| ![DSH_Frosted 深色主题，侧栏毛玻璃](docs/screenshot-dark.png) | ![DSH_Frosted 浅色主题，侧栏毛玻璃](docs/screenshot-light.png) |

侧栏和功能区是半透明玻璃，正文是独立的圆角卡片。

## 效果

- **透明窗口**：左侧栏和功能区通过 macOS 原生 vibrancy 透出桌面，不是贴图
- **正文卡片**：编辑区是一张浮在玻璃上的白色（或深色）圆角卡片，右侧栏展开时与卡片连成一个整面
- **品牌横幅**：左侧栏顶部显示头像和名字
- **原生材质跟随主题**：深色主题配深色窗口材质，不会因为系统是浅色而让侧栏发灰
- 其余部分（字体、间距、组件、设置里的样式预设）都是 Cupertino

## 安装

### 1. 主题

从 [Releases](https://github.com/franvz9/dsh-frosted/releases) 下载 `DSH_Frosted-v<版本>.zip`，解压到库里，得到：

```
<VAULT>/.obsidian/themes/DSH_Frosted/{theme.css, manifest.json}
```

在 Obsidian → 设置 → 外观 里选择 **DSH_Frosted**。

### 2. 插件

下载 `dsh-frosted-v<版本>.zip`，解压到 Components 插件目录（文档默认 `<VAULT>/.agents/plugins/`），在 cpsAI 设置 → 插件 里启用 **dsh-frosted**。

不装插件主题也能用，但没有下面的开关，窗口透明也不会被打开。

### 升级

用新 zip 覆盖同名目录后重载。插件自己的 `data.json`（你的设置，含头像路径）会保留。

## 插件设置

| 设置 | 默认 | 作用 |
| --- | --- | --- |
| 启用毛玻璃 | 开 | 总开关，关闭后恢复不透明面板 |
| 右侧栏也改用玻璃 | 关 | 右侧栏一并做成玻璃 |
| 顶部品牌横幅 | 开 | 左侧栏顶部显示头像 + 名字 |
| 品牌名称 | `Obsidian` | 横幅里的文字 |
| 头像 | 无 | 选一张图片，会缩成 128px WebP 存到 `<插件目录>/assets/`；「恢复默认」回到内置图标 |
| 窗口 vibrancy | 开 | 透出桌面。**仅 macOS，改完需重启 Obsidian** |
| 原生材质跟随主题 | 开 | 深色主题 → 深色窗口材质。关掉则由系统外观决定（深色主题下侧栏可能发灰） |

侧栏宽度由 Obsidian 自己管理，插件不介入。

## 兼容性

- 窗口透明（招牌功能）**仅 macOS**；Windows / Linux 下主题照常渲染，只是没有透出效果
- Obsidian 1.14+（主题 `minAppVersion`），在 1.16.x 上验证
- 插件是 Components（cpsAI）插件，需要已安装 Components；只用公开服务 API（`obsidianApp`、`customCss.setTranslucency`、Electron `nativeTheme`）
- 插件界面随 Obsidian 语言显示中文或英文

## 致谢

- [**Cupertino**（Alexis C）](https://github.com/svnaxis/obsidian-cupertino)：基础主题；上游另致谢 kepano 的 Minimal（部分卡片/表格样式）
- 毛玻璃层、正文卡片布局与 `dsh-frosted` 插件：franvz9

## 许可证

本仓库按 [MIT + No Capture License（MITNC-1.1）](LICENSE) 发布，source-available，非 OSI 开源。

上游主题是 MIT，MIT 允许对派生作品再许可；按其要求，上游的版权与许可声明原样保留在 [LICENSE.cupertino](LICENSE.cupertino)。Cupertino 本身在其上游仓库仍以 MIT 提供。新增部分 © 2026 franvz9。

## 从源码打包

```bash
scripts/pack.sh   # → dist/DSH_Frosted-v<版本>.zip、dist/dsh-frosted-v<版本>.zip
```
