# -*- coding: utf-8 -*-
"""dsh-frosted 设置界面的英文字典（中文为源语言）。改后运行 scripts/build_i18n.py。"""
EXACT = {'dsh-frosted': {
'启用毛玻璃':'Enable frosted glass','顶部品牌横幅':'Brand banner at the top of the sidebar','品牌名称':'Brand name','头像':'Avatar',
'选择图片…':'Choose image…','恢复默认':'Reset to default','使用默认图标':'Using the default icon','处理中…':'Processing…','清理中…':'Cleaning up…','已更新':'Updated',
'右侧栏也改用玻璃':'Frost the right sidebar as well',
'窗口 vibrancy（透出桌面，仅 macOS；改完需重启 Obsidian）':'Window vibrancy (shows the desktop through the window; macOS only; restart Obsidian after changing)',
'原生材质跟随主题（深色主题配深色玻璃；关闭后系统浅色+深色主题会让侧栏发灰）':'Native material follows the theme (dark theme gets dark glass; turn off if you prefer the system appearance, which can make the sidebar look grey with a dark theme)',
'玻璃视觉由主题 DSH_Frosted 绘制；本插件只负责开关、窗口材质与品牌横幅。':'The glass look is drawn by the DSH_Frosted theme; this plugin only handles the switches, the window material and the brand banner.',
'当前主题：DSH_Frosted（已就绪）':'Current theme: DSH_Frosted (ready)',
'侧栏宽度由 Obsidian 自己管理，本插件不介入：拖拽到最左侧由原生逻辑折叠，展开时恢复到你折叠前的宽度。':'Sidebar width is managed by Obsidian itself and is not touched by this plugin: drag it to the far left to collapse (native behavior), and it expands back to the width it had before.',
'无法访问 vault':'Cannot access the vault','无法解码该图片':'Could not decode that image','清理失败：':'Cleanup failed: ','失败：':'Failed: ',
}}
REGEX = {'dsh-frosted': [
 (r"^当前主题：(.*)。请切换到 DSH_Frosted 才能看到玻璃。$", r'Current theme: $1. Switch to DSH_Frosted to see the glass.'),
 (r'^失败：(.*)$', r'Failed: $1'),
 (r'^清理失败：(.*)$', r'Cleanup failed: $1'),
]}
FRAGMENTS = {'dsh-frosted': {'未设置':'(not set)'}}
