# dsh-frosted

[![License: MITNC-1.1](https://img.shields.io/badge/License-MIT%20%2B%20No%20Capture%20(MITNC--1.1)-blue.svg)](LICENSE)
![Platform](https://img.shields.io/badge/macOS-Obsidian%201.14%2B-lightgrey)

[中文说明](README.zh.md)

**A frosted-glass Obsidian theme and its companion plugin.** The sidebar and ribbon become real translucent glass that shows your desktop; the note area sits on a clean white rounded card. The look is drawn by the theme, the plugin flips the switches CSS cannot.

> This is a fork of [**Cupertino** by Alexis C](https://github.com/svnaxis/obsidian-cupertino) (upstream is MIT). About 93 % of the stylesheet is upstream. The frosted-glass layer, the content-card layout and the plugin are the additions. See [Credits](#credits).


## Screenshots

| Dark | Light |
| --- | --- |
| ![DSH_Frosted dark theme with frosted sidebar](docs/screenshot-dark.png) | ![DSH_Frosted light theme with frosted sidebar](docs/screenshot-light.png) |

The sidebar and ribbon are translucent glass; the note area is a separate rounded card.

## What it looks like

- **Translucent window**: the left sidebar and ribbon show the desktop through native macOS vibrancy instead of a picture of it
- **Content card**: the editor is a white (or dark) rounded card floating over the glass, with the right sidebar joined to it seamlessly
- **Brand banner**: an avatar and a name at the top of the left sidebar
- **Native material follows the theme**: a dark theme gets dark window material, so the sidebar never turns grey because the system is in light mode
- Everything else — typography, spacing, components, settings style presets — is Cupertino

## Install

### 1. Theme

Download `DSH_Frosted-v<version>.zip` from [Releases](https://github.com/franvz9/dsh-frosted/releases) and unzip it into your vault so you have:

```
<VAULT>/.obsidian/themes/DSH_Frosted/{theme.css, manifest.json}
```

Then pick **DSH_Frosted** in Obsidian → Settings → Appearance.

### 2. Plugin

Download `dsh-frosted-v<version>.zip` and unzip it into the Components plugin directory (documented default: `<VAULT>/.agents/plugins/`), then enable **dsh-frosted** in cpsAI settings → Plugins.

Without the plugin the theme still works, but you get none of the switches below and the window translucency is not turned on.

### Upgrade

Overwrite the folders with the new zips and reload. The plugin keeps its own `data.json` (your settings, including the path to your avatar).

## Plugin settings

| Setting | Default | What it does |
| --- | --- | --- |
| Enable frosted glass | on | Master switch; off restores solid panels |
| Right sidebar too | off | Frost the right sidebar as well |
| Brand banner | on | Avatar + name at the top of the left sidebar |
| Brand name | `Obsidian` | Text shown in the banner |
| Avatar | none | Pick an image; it is resized to 128 px WebP and stored under `<plugin dir>/assets/`. Reset returns to the built-in icon |
| Window vibrancy | on | Shows the desktop through the window. **macOS only. Restart Obsidian after changing** |
| Native material follows theme | on | Dark theme → dark window material. Turn off if you want the system appearance to decide (the sidebar may look grey with a dark theme) |

Sidebar width is managed by Obsidian itself; the plugin does not touch it.

## Compatibility

- **macOS** for window vibrancy (the headline feature). On Windows / Linux the theme renders without the see-through glass
- Obsidian 1.14+ (theme `minAppVersion`), tested on 1.16.x
- The plugin is a Components (cpsAI) plugin and needs Components installed; it only uses public service APIs (`obsidianApp`, `customCss.setTranslucency`, Electron `nativeTheme`)
- Plugin UI in Chinese or English, following the Obsidian language setting

## Credits

- [**Cupertino** by Alexis C](https://github.com/svnaxis/obsidian-cupertino) — the base theme; upstream also credits kepano's Minimal for some card/table helpers
- The frosted-glass layer, content-card layout and `dsh-frosted` plugin — franvz9

## License

This repository is released under the [MIT + No Capture License (MITNC-1.1)](LICENSE), a source-available license that is not OSI open source.

The upstream theme is MIT, and MIT permits relicensing derivatives; its copyright and permission notice is kept verbatim in [LICENSE.cupertino](LICENSE.cupertino) as that license requires. Cupertino itself remains available under MIT from its upstream repository. Additions © 2026 franvz9.

## Packaging from source

```bash
scripts/pack.sh   # → dist/DSH_Frosted-v<ver>.zip, dist/dsh-frosted-v<ver>.zip
```
