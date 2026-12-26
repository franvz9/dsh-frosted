#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 UI 本地化代码块与钩子注入 plugins/*/xdb-ai/main.js（幂等）。改字典后重新运行。"""
import io, json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import i18n_dicts as D

ROOT = os.path.join(os.path.dirname(__file__), '..', 'plugin')
BEGIN = '/* ================================ UI i18n'
END = '/* ================================ /UI i18n'

BLOCK = r'''/* ================================ UI i18n（中文为源语言；非中文环境显示英文） ================================ */
/* 生成自 scripts/i18n_dicts.py（scripts/build_i18n.py 注入），勿手改本段 */
const UI_EXACT = __EXACT__;
const UI_REGEX = __REGEX__;
const UI_FRAGMENTS = __FRAGMENTS__;

/**
 * 是否显示英文。优先级：全局 __cpsUiLang = 'en' | 'zh'（强制）→ Obsidian 语言设置
 * （localStorage.language，用户在 Obsidian 里改语言只改这里，系统语言不变）→ moment 语言
 * → 系统语言。中文系一律显示中文。
 */
function uiIsEn() {
  const o = globalThis.__cpsUiLang;
  if (o === 'en' || o === 'zh') return o === 'en';
  try {
    const ls = String(globalThis.localStorage?.getItem('language') ?? '').trim().toLowerCase();
    const ml = String(globalThis.moment?.locale?.() ?? '').trim().toLowerCase();
    const nav = String(globalThis.navigator?.language ?? 'zh').trim().toLowerCase();
    const l = (ls && ls !== 'default' ? ls : '') || (ml || '') || nav || 'zh';
    return !l.startsWith('zh');
  } catch { return false; }
}

/** 翻译一段界面文字。整串精确匹配 → 片段/长键子串 → 正则；没有中文或已是英文时原样返回。 */
function trText(s) {
  if (!uiIsEn() || typeof s !== 'string' || !s || !/[\u4e00-\u9fff]/.test(s)) return s;
  const k = s.trim();
  if (Object.prototype.hasOwnProperty.call(UI_EXACT, k)) return s.replace(k, () => UI_EXACT[k]);
  // ② 片段 / 长键子串（捕获组里的中文也靠它）
  const sub = (t) => {
    for (const [zh, en] of Object.entries(UI_FRAGMENTS)) t = t.split(zh).join(en);
    const keys = Object.keys(UI_EXACT).filter((x) => x.length >= 4 || /[（）：:，,]/.test(x)).sort((a, b) => b.length - a.length);
    for (const zh of keys) if (t.includes(zh)) t = t.split(zh).join(UI_EXACT[zh]);
    return t;
  };
  // ① 整行锚定的正则优先（避免内部的词被片段先替换坏）
  for (const [re, rep] of UI_REGEX) if (re.source.startsWith('^') && re.source.endsWith('$') && re.test(k)) { const r = sub(k.replace(re, rep)); return s.replace(k, () => r); }
  let t = sub(k);
  // ③ 其余（局部锚定）正则
  for (const [re, rep] of UI_REGEX) if (!(re.source.startsWith('^') && re.source.endsWith('$')) && re.test(t)) t = t.replace(re, rep);
  // 已无中文时，全角括号统一为半角（如 “Router table（Global default）” → “Router table (Global default)” ）
  if (!/[\u4e00-\u9fff]/.test(t)) t = t.replace(/（/g, ' (').replace(/）/g, ')').replace(/ {2,}/g, ' ');
  return t === k ? s : s.replace(k, () => t);
}

/** 翻译一棵子树里的文本节点与 placeholder / title / aria-label（不碰 input/textarea 的 value）。 */
function trTree(root) {
  if (!uiIsEn() || !root) return;
  const doc = root.ownerDocument;
  const attrs = (el) => {
    for (const a of ['placeholder', 'title', 'aria-label']) {
      const v = el.getAttribute?.(a);
      if (v) { const t = trText(v); if (t !== v) el.setAttribute(a, t); }
    }
  };
  if (root.nodeType === 1) attrs(root);
  const w = doc.createTreeWalker(root, 5);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { const v = trText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    else attrs(n);
  }
}

/** 立即翻译并持续监听新增/变化的节点，返回取消函数。 */
function trObserve(root) {
  if (!uiIsEn() || !root) return () => {};
  trTree(root);
  const View = root.ownerDocument.defaultView;
  const mo = new View.MutationObserver((recs) => {
    for (const r of recs) {
      if (r.type === 'characterData') {
        if (r.target.nodeType === 3) { const v = trText(r.target.nodeValue); if (v !== r.target.nodeValue) r.target.nodeValue = v; }
      } else for (const n of r.addedNodes) {
        if (n.nodeType === 1 || n.nodeType === 3) trTree(n);
      }
    }
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true });
  return () => mo.disconnect();
}
/* ================================ /UI i18n ================================ */
'''

def block(pid):
    b = BLOCK
    b = b.replace('__EXACT__', json.dumps(D.EXACT[pid], ensure_ascii=False, indent=2))
    b = b.replace('__REGEX__', '[\n' + ''.join(f'  [new RegExp({json.dumps(p)}), {json.dumps(r)}],\n' for p, r in D.REGEX[pid]) + ']')
    b = b.replace('__FRAGMENTS__', json.dumps(D.FRAGMENTS[pid], ensure_ascii=False, indent=2))
    return b

def inject_block(s, pid):
    b = block(pid)
    if BEGIN in s:
        a = s.index(BEGIN); e = s.index(END)
        e = s.index('\n', e) + 1
        return s[:a] + b + s[e:]
    anchor = "const { Plugin } = require('@obsidian-components/ai-api');\n"
    assert s.count(anchor) == 1
    return s.replace(anchor, anchor + '\n' + b)

def method_span(s, sig):
    a = s.index(sig); i = s.index('{', a); depth = 0
    for j in range(i, len(s)):
        c = s[j]
        if c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return a, j
    raise SystemExit('unbalanced ' + sig)

def hook_render(s, line):
    a, j = method_span(s, '  renderSettings(container) {')
    if 'trObserve(container)' in s[a:j]: return s  # 幂等
    return s[:j] + line + s[j:]

def rep(s, a, b, n=1):
    if b in s and s.count(a) == 0: return s  # 幂等：已替换过
    assert s.count(a) == n, (a[:60], s.count(a)); return s.replace(a, b)

pid = 'dsh-frosted'
p = os.path.join(ROOT, 'xdb-ai', 'main.js')
s = io.open(p, encoding='utf-8').read()
s = inject_block(s, pid)
s = hook_render(s, "\n    // 界面本地化：渲染后翻译并持续监听变化\n    this.trRelease?.();\n    this.trRelease = trObserve(container);\n")
io.open(p, 'w', encoding='utf-8').write(s)
print('injected', pid)
