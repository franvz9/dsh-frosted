const { Plugin } = require('@obsidian-components/ai-api');

/* ================================ UI i18n（中文为源语言；非中文环境显示英文） ================================ */
/* 生成自 scripts/i18n_dicts.py（scripts/build_i18n.py 注入），勿手改本段 */
const UI_EXACT = {
  "启用毛玻璃": "Enable frosted glass",
  "顶部品牌横幅": "Brand banner at the top of the sidebar",
  "品牌名称": "Brand name",
  "头像": "Avatar",
  "选择图片…": "Choose image…",
  "恢复默认": "Reset to default",
  "使用默认图标": "Using the default icon",
  "处理中…": "Processing…",
  "清理中…": "Cleaning up…",
  "已更新": "Updated",
  "右侧栏也改用玻璃": "Frost the right sidebar as well",
  "窗口 vibrancy（透出桌面，仅 macOS；改完需重启 Obsidian）": "Window vibrancy (shows the desktop through the window; macOS only; restart Obsidian after changing)",
  "原生材质跟随主题（深色主题配深色玻璃；关闭后系统浅色+深色主题会让侧栏发灰）": "Native material follows the theme (dark theme gets dark glass; turn off if you prefer the system appearance, which can make the sidebar look grey with a dark theme)",
  "玻璃视觉由主题 DSH_Frosted 绘制；本插件只负责开关、窗口材质与品牌横幅。": "The glass look is drawn by the DSH_Frosted theme; this plugin only handles the switches, the window material and the brand banner.",
  "当前主题：DSH_Frosted（已就绪）": "Current theme: DSH_Frosted (ready)",
  "侧栏宽度由 Obsidian 自己管理，本插件不介入：拖拽到最左侧由原生逻辑折叠，展开时恢复到你折叠前的宽度。": "Sidebar width is managed by Obsidian itself and is not touched by this plugin: drag it to the far left to collapse (native behavior), and it expands back to the width it had before.",
  "无法访问 vault": "Cannot access the vault",
  "无法解码该图片": "Could not decode that image",
  "清理失败：": "Cleanup failed: ",
  "失败：": "Failed: "
};
const UI_REGEX = [
  [new RegExp("^\u5f53\u524d\u4e3b\u9898\uff1a(.*)\u3002\u8bf7\u5207\u6362\u5230 DSH_Frosted \u624d\u80fd\u770b\u5230\u73bb\u7483\u3002$"), "Current theme: $1. Switch to DSH_Frosted to see the glass."],
  [new RegExp("^\u5931\u8d25\uff1a(.*)$"), "Failed: $1"],
  [new RegExp("^\u6e05\u7406\u5931\u8d25\uff1a(.*)$"), "Cleanup failed: $1"],
];
const UI_FRAGMENTS = {
  "未设置": "(not set)"
};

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

/*
 * dsh-frosted —— DSH_Frosted 主题的配套极简插件
 *
 * 只做 CSS 做不到的三件事：
 *   1. window vibrancy（透出桌面）——要调 Obsidian 的 customCss.setTranslucency()
 *   2. 左侧栏顶部品牌横幅（头像 + 名字）——要往 DOM 插元素
 *   3. 玻璃总开关（body.fsb-off 类）——要 JS 加类名
 *
 * 玻璃视觉本身（着色、双段晕染、发丝线、--fsb-* 变量）全部由主题绘制。
 */

const CLASS_OFF = 'fsb-off';
const CLASS_RIGHT = 'fsb-right';

const BRAND_CLASS = 'frosted-sidebar-brand';
const BRAND_AVATAR_CLASS = 'frosted-sidebar-brand-avatar';
const BRAND_NAME_CLASS = 'frosted-sidebar-brand-name';
const BRAND_FLAG = 'data-dsh-frosted-brand';
const SHIFT_PROP = '--frosted-sidebar-shift';
const SYNC_DELAY = 150;

const DEFAULT_TITLE = 'Obsidian';

/** 输出尺寸：横幅头像显示 26px，按 4x 视网膜留出余量。 */
const AVATAR_SIZE = 128;
/** 输出格式：WebP 体积最小，且 Obsidian(Electron) 完全支持。 */
const AVATAR_MIME = 'image/webp';
const AVATAR_EXT = 'webp';
const AVATAR_QUALITY = 0.92;

/** 头像缺失时的兜底：一枚相机线稿（沿用原插件的视觉）。 */
const FALLBACK_AVATAR =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><g fill="none" stroke="#1f2024" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 11.5h4l1.6-2.5h6.8l1.6 2.5h4a2 2 0 0 1 2 2V24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V13.5a2 2 0 0 1 2-2Z"/><circle cx="15.5" cy="18.5" r="4"/></g></svg>'
  );

const DEFAULTS = Object.freeze({
  enabled: true,
  right: false,
  brand: true,
  vibrancy: true,
  syncNativeTheme: true,
  brandTitle: DEFAULT_TITLE,
  avatar: '',
});

function normalize(raw) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const bool = (v, fb) => (typeof v === 'boolean' ? v : fb);
  return {
    enabled: bool(d.enabled, DEFAULTS.enabled),
    right: bool(d.right, DEFAULTS.right),
    brand: bool(d.brand, DEFAULTS.brand),
    vibrancy: bool(d.vibrancy, DEFAULTS.vibrancy),
    syncNativeTheme: bool(d.syncNativeTheme, DEFAULTS.syncNativeTheme),
    brandTitle:
      typeof d.brandTitle === 'string' && d.brandTitle.trim()
        ? d.brandTitle.trim()
        : DEFAULTS.brandTitle,
    avatar: typeof d.avatar === 'string' ? d.avatar.trim() : DEFAULTS.avatar,
  };
}

let liveInstances = 0;

exports.default = class DshFrostedPlugin extends Plugin {
  constructor(...args) {
    super(...args);
    this.settings = { ...DEFAULTS };
    this.doc = undefined;
    this.appRef = undefined;
    this.brandEl = undefined;
    this.brandAvatar = undefined;
    this.avatarUrl = undefined;
    this.observer = undefined;
    this.observerTarget = undefined;
    this.syncTimer = undefined;
    this.saveTimer = undefined;
    this.nativeThemeRef = undefined;
    this.nativeThemeWas = undefined;
    this.bodyObserver = undefined;
    this.bodyObserverTarget = undefined;
    this.mediaQuery = undefined;
    this.mediaQueryListener = undefined;
    this.configListener = undefined;
    this.configRef = undefined;
  }

  /**
   * 头像存放目录（vault 相对路径）：跟随本插件自己所在的目录 + /assets，不写死任何路径。
   * 包目录来自 Components 的 pluginManager（文档约定的取法：api.app.pluginManager.get(id).path，
   * 形如 "vault:/<dir>"）。取不到时退回到 vault 根下的 dsh-frosted/assets。
   */
  async avatarDir() {
    try {
      const id = this.api?.manifest?.id;
      const info = await this.api?.app?.pluginManager?.get?.(id);
      let dir = String(info?.path ?? '').replace(/\\/g, '/');
      if (dir.startsWith('vault:/')) dir = dir.slice('vault:/'.length);
      else {
        const base = String(this.app?.vault?.adapter?.basePath ?? '').replace(/[\\/]+$/, '');
        if (base && dir.startsWith(base + '/')) dir = dir.slice(base.length + 1);
      }
      dir = dir.replace(/^\/+|\/+$/g, '');
      return (dir || 'dsh-frosted') + '/assets';
    } catch {
      return 'dsh-frosted/assets';
    }
  }

  /** 借来的 obsidianApp 句柄。必须缓存：onDisposing 阶段 api.getService 会抛。 */
  get app() {
    if (!this.appRef) {
      try {
        this.appRef = this.api.getService('obsidianApp');
      } catch {
        this.appRef = undefined;
      }
    }
    return this.appRef;
  }

  ensureDocument() {
    if (this.doc?.body) return this.doc;
    const container = this.app?.workspace?.containerEl;
    const doc = container?.ownerDocument ?? globalThis.document;
    this.doc = doc?.body ? doc : undefined;
    return this.doc;
  }

  async onResolving() {
    try {
      const stored = await this.api.readData();
      this.settings = normalize(stored);
    } catch {
      this.settings = { ...DEFAULTS };
    }
    liveInstances += 1;
    await this.loadAvatar();
    this.api.signal.throwIfAborted();
    this.apply();
    this.observeTheme();
    this.mountSettings();
  }

  onApplicationReady() {
    this.ensureDocument();
    this.apply();
    this.observeTheme();
    this.scheduleSync();
  }

  /* ---- 玻璃开关与变量 ------------------------------------------------ */

  apply() {
    const body = this.ensureDocument()?.body;
    if (!body) return;
    const s = this.settings;
    body.classList.toggle(CLASS_OFF, !s.enabled);
    body.classList.toggle(CLASS_RIGHT, s.right);
    this.syncTranslucency();
    this.syncNativeTheme();
  }

  /** window vibrancy：开=让系统材质生效；关=回到接管前的值。 */
  syncTranslucency() {
    const customCss = this.app?.customCss;
    if (!customCss || typeof customCss.setTranslucency !== 'function') return false;

    const current = this.readTranslucency();
    if (this.settings.translucencyWas === undefined) {
      this.settings.translucencyWas = current;
      this.scheduleSave();
    }
    const desired =
      this.settings.enabled && this.settings.vibrancy
        ? true
        : this.settings.translucencyWas === true;
    if (current === desired) return true;
    try {
      customCss.setTranslucency(desired);
      this.translucencyNow = desired;
      return true;
    } catch {
      return false;
    }
  }

  /* ---- 原生材质跟随 Obsidian 主题 ------------------------------------
   *
   * macOS 的侧栏毛玻璃是窗口级 NSVisualEffectView（Obsidian 调
   * win.setVibrancy('sidebar')），它由系统外观（NSAppearance）决定，而系统外观
   * 跟随 Electron 的 nativeTheme.themeSource，不是跟随 body 上的 theme-dark 类。
   *
   * Obsidian 自己从不写 themeSource（obsidian.asar 里只有读），所以：
   *   系统浅色 + 应用深色 → 页面变深、材质仍是浅色的，侧栏被压成一块灰板。
   *
   * DSH NEXT 与 ZCode 都靠主进程 nativeTheme.themeSource 解决，这里做同一件事。
   */

  /** 拿到 Electron 的 nativeTheme；拿不到（移动端/非 Electron）返回 undefined。 */
  get nativeTheme() {
    if (this.nativeThemeRef) return this.nativeThemeRef;
    try {
      const win = this.ensureDocument()?.defaultView ?? globalThis;
      const nt = win?.electron?.remote?.nativeTheme;
      if (nt && typeof nt === 'object' && typeof nt.themeSource === 'string') {
        this.nativeThemeRef = nt;
      }
    } catch {
      /* 忽略：拿不到就当作不支持 */
    }
    return this.nativeThemeRef;
  }

  /** 由 Obsidian 当前主题推出应有的原生外观。 */
  desiredNativeTheme() {
    let pref;
    try {
      pref = this.app?.vault?.getConfig?.('theme');
    } catch {
      pref = undefined;
    }
    // system：交给系统，OS 切换时电子自己跟；其余按实际生效的配色推导，
    // 这样第三方主题（可能自带深/浅变体）也能被正确识别。
    if (!pref || pref === 'system') return 'system';
    // 其余（含第三方主题名）一律以 body 上实际生效的配色为准。
    // 不要拿配置值猜：Obsidian 内置主题名里 obsidian 是深色、moonstone 是浅色，
    // 硬编码容易反过来。
    const body = this.ensureDocument()?.body;
    if (body?.classList.contains('theme-dark')) return 'dark';
    if (body?.classList.contains('theme-light')) return 'light';
    return 'system';
  }

  /** 把 nativeTheme.themeSource 对齐到 Obsidian 主题；开关关闭时还原接管前的值。 */
  syncNativeTheme() {
    const nt = this.nativeTheme;
    if (!nt) return false;

    const active = this.settings.enabled && this.settings.syncNativeTheme;
    if (!active) {
      // 只在确实接管过、且当前值与最初不同时才还原，避免写到别人的值上
      if (
        typeof this.nativeThemeWas === 'string' &&
        nt.themeSource !== this.nativeThemeWas
      ) {
        try {
          nt.themeSource = this.nativeThemeWas;
        } catch {
          return false;
        }
      }
      return true;
    }

    if (typeof this.nativeThemeWas !== 'string') {
      this.nativeThemeWas = nt.themeSource;
    }
    const desired = this.desiredNativeTheme();
    if (nt.themeSource === desired) return true;
    try {
      nt.themeSource = desired;
      return true;
    } catch {
      return false;
    }
  }

  /** 监听 body 的 theme-dark / theme-light 变化，主题一变就重算原生外观。 */
  observeTheme() {
    const doc = this.ensureDocument();
    const body = doc?.body;
    const win = doc?.defaultView;
    if (!body || !win) return;
    if (this.bodyObserver && this.bodyObserverTarget === body) {
      this.syncNativeTheme();
      return;
    }
    this.disconnectThemeObserver();

    const Obs = win.MutationObserver;
    if (typeof Obs === 'function') {
      this.bodyObserver = new Obs(() => this.syncNativeTheme());
      this.bodyObserver.observe(body, { attributes: true, attributeFilter: ['class'] });
      this.bodyObserverTarget = body;
    }

    // 主题设为「跟随系统」时，OS 外观变化也要重新核对一次
    if (typeof win.matchMedia === 'function') {
      try {
        this.mediaQuery = win.matchMedia('(prefers-color-scheme: dark)');
        this.mediaQueryListener = () => this.syncNativeTheme();
        this.mediaQuery.addEventListener?.('change', this.mediaQueryListener);
      } catch {
        /* 忽略 */
      }
    }

    // 外观设置（theme）变更必须单独听：从「强制深色」切回「跟随系统」时，
    // body 的类名可能暂不变（原生材质还停在深色），光靠 class 观察器接不住。
    try {
      const vault = this.app?.vault;
      if (vault && typeof vault.on === 'function' && !this.configListener) {
        this.configListener = (key) => {
          if (key === 'theme') this.syncNativeTheme();
        };
        this.configRef = vault.on('config-changed', this.configListener);
      }
    } catch {
      /* 忽略 */
    }

    this.syncNativeTheme();
  }

  disconnectThemeObserver() {
    this.bodyObserver?.disconnect();
    this.bodyObserver = undefined;
    this.bodyObserverTarget = undefined;
    try {
      if (this.mediaQuery && this.mediaQueryListener) {
        this.mediaQuery.removeEventListener?.('change', this.mediaQueryListener);
      }
      this.configRef?.();
    } catch {
      /* 忽略 */
    }
    this.configRef = undefined;
    this.configListener = undefined;
    this.mediaQuery = undefined;
    this.mediaQueryListener = undefined;
  }

  /**
   * 读取当前 translucency 状态。
   * 注意：Obsidian 只提供 setTranslucency/enableTranslucency/disableTranslucency，
   * 没有 getTranslucency。这里以持久化的 appearance.json 为准（内存里维护副本），
   * 避免依赖不存在的 API 或不可靠的 DOM 类名。
   */
  readTranslucency() {
    if (typeof this.translucencyNow === 'boolean') return this.translucencyNow;
    const app = this.app;
    const v = app?.customCss?.getTranslucency?.();
    if (typeof v === 'boolean') {
      this.translucencyNow = v;
      return v;
    }
    return Boolean(this.settings?.translucencyWas);
  }

  /* ---- 品牌横幅 ------------------------------------------------------ */

  /**
   * 解析当前头像的资源 URL。
   * 用 vault.adapter.getResourcePath 把 vault 相对路径转成 app:// 可访问地址。
   * 注意：加 &v=时间戳 避免换了图但浏览器命中旧缓存。
   */
  async loadAvatar() {
    const path = this.settings.avatar;
    if (!path) {
      this.avatarUrl = FALLBACK_AVATAR;
      return;
    }
    try {
      const adapter = this.app?.vault?.adapter;
      if (!adapter) {
        this.avatarUrl = FALLBACK_AVATAR;
        return;
      }
      const exists =
        typeof adapter.exists === 'function' ? await adapter.exists(path) : true;
      if (!exists) {
        this.avatarUrl = FALLBACK_AVATAR;
        return;
      }
      const base = adapter.getResourcePath(path);
      // 加版本号强制刷新缓存（换头像后立即生效的关键）
      this.avatarUrl = `${base}${base.includes('?') ? '&' : '?'}v=${this.avatarStamp ?? 0}`;
    } catch {
      this.avatarUrl = FALLBACK_AVATAR;
    }
  }

  /* ---- 头像导入：选择文件 → 裁方形 → 转 WebP → 写入 vault ---------- */

  /** 弹出系统文件选择框。仅桌面端可用（需要 input[type=file]）。 */
  pickImageFile() {
    return new Promise((resolve) => {
      const doc = this.ensureDocument() ?? globalThis.document;
      const input = doc.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';
      let settled = false;
      const done = (file) => {
        if (settled) return;
        settled = true;
        input.remove();
        resolve(file ?? null);
      };
      input.addEventListener('change', () => done(input.files?.[0] ?? null));
      // 用户取消时 change 不触发；挂一次 window focus 兜底
      const view = doc.defaultView;
      const onFocus = () => {
        setTimeout(() => {
          if (!input.files || input.files.length === 0) done(null);
        }, 500);
      };
      view?.addEventListener('focus', onFocus, { once: true });
      doc.body.appendChild(input);
      input.click();
    });
  }

  /**
   * 把任意图片处理成 AVATAR_SIZE 的正方形 WebP：
   *   · 居中裁剪成正方形（cover 语义，不变形）
   *   · 缩放到 AVATAR_SIZE
   *   · canvas 支持 webp 时输出 webp，否则回退 jpeg
   * 返回 { data: ArrayBuffer, ext, mime }。
   */
  async processImage(file) {
    const doc = this.ensureDocument() ?? globalThis.document;
    const view = doc.defaultView ?? globalThis;

    const bitmap = await this.readImageBitmap(file, view);
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;

    const canvas = doc.createElement('canvas');
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    bitmap.close?.();

    // 优先 WebP；不支持时回退 JPEG
    let dataUrl = canvas.toDataURL(AVATAR_MIME, AVATAR_QUALITY);
    let mime = AVATAR_MIME;
    let ext = AVATAR_EXT;
    if (!dataUrl.startsWith(`data:${AVATAR_MIME}`)) {
      mime = 'image/jpeg';
      ext = 'jpg';
      dataUrl = canvas.toDataURL(mime, AVATAR_QUALITY);
    }

    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    const binary = view.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return { data: bytes.buffer, ext, mime };
  }

  /** 读文件为 ImageBitmap；不支持时回退到 Image + ObjectURL。 */
  async readImageBitmap(file, view) {
    if (typeof view.createImageBitmap === 'function') {
      try {
        return await view.createImageBitmap(file);
      } catch {
        /* 回退 */
      }
    }
    const url = view.URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new view.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('无法解码该图片'));
        el.src = url;
      });
      // 统一成「有 width/height/close」的形状，便于上层复用
      return {
        width: img.naturalWidth,
        height: img.naturalHeight,
        __img: img,
        close() {},
      };
    } finally {
      setTimeout(() => view.URL.revokeObjectURL(url), 1000);
    }
  }

  /**
   * 删除 assets 目录下所有可能存在的头像文件（webp/jpg/jpeg/png）。
   * 抽成方法：导入时清旧文件、恢复默认时清文件，都走这里，避免逻辑分叉。
   * 注意 remove 是永久删除（不进废纸篓）——头像为小文件且有原图可重选，
   * 这样处理可避免 .trash 里堆积无声垃圾。
   */
  async removeAvatarFiles() {
    const adapter = this.app?.vault?.adapter;
    if (!adapter) return;
    const dir = await this.avatarDir();
    for (const ext of ['webp', 'jpg', 'jpeg', 'png']) {
      const rel = `${dir}/avatar.${ext}`;
      try {
        if (await adapter.exists(rel)) await adapter.remove(rel);
      } catch {
        /* 忽略：可能被其他进程占用 */
      }
    }
  }

  /**
   * 完整导入流程：
   *   选择文件 → 处理 → 写入 <插件目录>/assets/avatar.webp → 更新设置 → 立即刷新横幅
   */
  async importAvatar() {
    const file = await this.pickImageFile();
    if (!file) return { cancelled: true };

    const adapter = this.app?.vault?.adapter;
    if (!adapter) return { error: '无法访问 vault' };

    const { data, ext } = await this.processImage(file);

    // 清理旧头像（扩展名可能不同，避免残留）
    await this.removeAvatarFiles();

    try {
      const dir = await this.avatarDir();
      if (!(await adapter.exists(dir))) {
        await adapter.mkdir(dir, true);
      }
    } catch {
      /* 已存在 */
    }

    const rel = `${await this.avatarDir()}/avatar.${ext}`;
    await adapter.writeBinary(rel, data);

    // 版本号 +1 让 URL 变化，绕过缓存
    this.avatarStamp = (this.avatarStamp ?? 0) + 1;
    this.settings.avatar = rel;
    this.scheduleSave();

    await this.loadAvatar();
    this.paintBrand();

    return { ok: true, path: rel };
  }

  scheduleSync() {
    if (this.syncTimer !== undefined) return;
    this.syncTimer = setTimeout(() => {
      this.syncTimer = undefined;
      this.syncBanner();
    }, SYNC_DELAY);
  }

  syncBanner() {
    const doc = this.ensureDocument();
    if (!doc?.body) return;

    const split = doc.querySelector('.workspace-split.mod-left-split');
    if (!split || !this.settings.brand) {
      this.removeBanner();
      return;
    }
    const tabs =
      split.querySelector('.workspace-tabs.mod-top') ?? split.querySelector('.workspace-tabs');
    if (!tabs) return;

    // 清掉可能由旧实例残留的同标记元素，避免重载后出现两条横幅
    for (const stale of doc.querySelectorAll(`[${BRAND_FLAG}]`)) {
      if (stale !== this.brandEl) stale.remove();
    }

    const brand = this.brandEl?.ownerDocument === doc ? this.brandEl : this.createBanner(doc);
    const header = tabs.querySelector(':scope > .workspace-tab-header-container');
    let desiredNext =
      header?.parentElement === tabs ? header.nextElementSibling : tabs.firstElementChild ?? null;
    if (desiredNext === brand) desiredNext = brand.nextElementSibling ?? null;
    if (brand.parentElement !== tabs || brand.nextElementSibling !== desiredNext) {
      if (desiredNext) tabs.insertBefore(brand, desiredNext);
      else tabs.append(brand);
    }
    this.alignBanner(brand, doc);
    this.observe(split);
  }

  createBanner(doc) {
    const row = doc.createElement('div');
    row.className = BRAND_CLASS;
    row.setAttribute(BRAND_FLAG, '');

    const avatar = doc.createElement('span');
    avatar.className = BRAND_AVATAR_CLASS;
    avatar.setAttribute('role', 'img');

    const name = doc.createElement('span');
    name.className = BRAND_NAME_CLASS;
    name.textContent = this.settings.brandTitle;

    row.append(avatar, name);
    this.brandEl = row;
    this.brandAvatar = avatar;
    this.paintBrand();
    return row;
  }

  paintBrand() {
    const row = this.brandEl;
    const avatar = this.brandAvatar;
    if (!row || !avatar) return;
    const url = this.avatarUrl ?? FALLBACK_AVATAR;
    avatar.style.backgroundImage = url ? `url("${url}")` : 'none';
    const name = row.querySelector(`.${BRAND_NAME_CLASS}`);
    if (name) name.textContent = this.settings.brandTitle;
  }

  /** 横幅按「功能区条 + 本列」整体居中，需让出一个条宽。 */
  alignBanner(row, doc) {
    let shift = 0;
    const ribbon = doc.querySelector('.workspace-ribbon.mod-primary');
    const body = doc.body;
    if (ribbon && body && !body.classList.contains('is-mobile')) {
      const view = doc.defaultView;
      const style = view?.getComputedStyle(ribbon);
      const width = ribbon.getBoundingClientRect().width;
      if (style?.display !== 'none' && width > 0) shift = Math.round(width);
    }
    row.style.setProperty(SHIFT_PROP, `${shift}px`);
  }

  removeBanner() {
    // 注意：这里不能在 disposed 时提前返回——重载流程正是先 dispose 再新建，
    // 早退会导致残留横幅与新实例的横幅并存。
    try {
      this.brandEl?.remove();
    } catch {
      /* ignore */
    }
    this.brandEl = undefined;
    this.brandAvatar = undefined;
  }

  observe(split) {
    const win = split?.ownerDocument?.defaultView;
    const Obs = win?.MutationObserver;
    if (typeof Obs !== 'function') return;
    if (this.observer && this.observerTarget === split) return;
    this.disconnectObserver();
    this.observer = new Obs(() => this.scheduleSync());
    this.observer.observe(split, { childList: true, subtree: true });
    this.observerTarget = split;
  }

  disconnectObserver() {
    if (this.syncTimer !== undefined) {
      clearTimeout(this.syncTimer);
      this.syncTimer = undefined;
    }
    this.observer?.disconnect();
    this.observer = undefined;
    this.observerTarget = undefined;
  }

  /* ---- 设置更新与持久化 ---------------------------------------------- */

  update(patch) {
    this.settings = normalize({ ...this.settings, ...patch });
    this.apply();
    if ('brand' in patch || 'brandTitle' in patch || 'avatar' in patch) {
      void this.loadAvatar().then(() => {
        this.paintBrand();
        this.syncBanner();
      });
    }
    this.scheduleSave();
  }

  scheduleSave() {
    if (this.saveTimer !== undefined) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = undefined;
      // translucencyWas 是内部状态，需要保留
      const { translucencyWas, ...rest } = this.settings;
      void this.api.writeData({ ...rest, translucencyWas }).catch(() => {});
    }, 250);
  }

  /* ---- 设置界面 ------------------------------------------------------ */

  mountSettings() {
    const plugin = this;
    // Components 新版 API：setSettingsView 已移除，改为注册到设置面板（外部插件分组）。
    // 返回的释放函数由框架在插件卸载时自动调用；这里保存只为重复挂载时先释放旧的。
    this.settingsRelease?.();
    this.settingsRelease = this.api.settingsPanel.registerItem({
      groupId: 'external-plugins',
      renderer: class {
        async mount(container) {
          this.container = container;
          // 打开设置前重新校验头像文件是否存在（可能被外部删除或同步改动），
          // 避免显示一张已经不存在的图
          try {
            await plugin.loadAvatar();
            plugin.paintBrand();
          } catch {
            /* 忽略：下面照常渲染 */
          }
          if (!this.container) return; // 期间被卸载
          plugin.renderSettings(container);
        }
        unmount() {
          if (this.container) {
            this.container.textContent = '';
            this.container = undefined;
          }
        }
      },
    });;
  }

  renderSettings(container) {
    const doc = container.ownerDocument;
    container.textContent = '';
    const root = doc.createElement('div');
    root.className = 'dsh-frosted-settings';

    const hint = doc.createElement('p');
    hint.className = 'dsh-frosted-hint';
    hint.textContent =
      '玻璃视觉由主题 DSH_Frosted 绘制；本插件只负责开关、窗口材质与品牌横幅。';
    root.append(hint);

    const themeName = this.app?.customCss?.theme;
    const themeInfo = doc.createElement('p');
    themeInfo.className = 'dsh-frosted-theme';
    themeInfo.textContent =
      themeName === 'DSH_Frosted'
        ? '当前主题：DSH_Frosted（已就绪）'
        : `当前主题：${themeName ?? '未设置'}。请切换到 DSH_Frosted 才能看到玻璃。`;
    root.append(themeInfo);

    const toggle = (label, key) => {
      const row = doc.createElement('label');
      row.className = 'dsh-frosted-toggle';
      const box = doc.createElement('input');
      box.type = 'checkbox';
      box.checked = Boolean(this.settings[key]);
      box.addEventListener('change', () => this.update({ [key]: box.checked }));
      const span = doc.createElement('span');
      span.textContent = label;
      row.append(box, span);
      root.append(row);
    };

    toggle('启用毛玻璃', 'enabled');
    toggle('窗口 vibrancy（透出桌面，仅 macOS；改完需重启 Obsidian）', 'vibrancy');
    toggle(
      '原生材质跟随主题（深色主题配深色玻璃；关闭后系统浅色+深色主题会让侧栏发灰）',
      'syncNativeTheme'
    );
    toggle('右侧栏也改用玻璃', 'right');
    toggle('顶部品牌横幅', 'brand');

    // 品牌名
    const nameRow = doc.createElement('div');
    nameRow.className = 'dsh-frosted-row';
    const nameLabel = doc.createElement('span');
    nameLabel.className = 'dsh-frosted-label';
    nameLabel.textContent = '品牌名称';
    const nameInput = doc.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'dsh-frosted-input';
    nameInput.value = this.settings.brandTitle;
    nameInput.addEventListener('input', () => {
      this.settings.brandTitle = nameInput.value;
      this.paintBrand();
      this.scheduleSave();
    });
    nameRow.append(nameLabel, nameInput);
    root.append(nameRow);

    // ---- 头像：预览 + 选择文件 + 清除 ----
    const avRow = doc.createElement('div');
    avRow.className = 'dsh-frosted-avatar-row';

    const preview = doc.createElement('span');
    preview.className = 'dsh-frosted-avatar-preview';
    if (this.avatarUrl) preview.style.backgroundImage = `url("${this.avatarUrl}")`;

    const avActions = doc.createElement('div');
    avActions.className = 'dsh-frosted-avatar-actions';

    const avLabel = doc.createElement('span');
    avLabel.className = 'dsh-frosted-avatar-title';
    avLabel.textContent = '头像';

    const pickBtn = doc.createElement('button');
    pickBtn.type = 'button';
    pickBtn.className = 'dsh-frosted-button';
    pickBtn.textContent = '选择图片…';

    const clearBtn = doc.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'dsh-frosted-button';
    clearBtn.textContent = '恢复默认';
    clearBtn.disabled = !this.settings.avatar;

    const status = doc.createElement('span');
    status.className = 'dsh-frosted-avatar-status';
    status.textContent = this.settings.avatar ? '' : '使用默认图标';

    pickBtn.addEventListener('click', async () => {
      pickBtn.disabled = true;
      status.textContent = '处理中…';
      try {
        const result = await this.importAvatar();
        if (result?.cancelled) {
          status.textContent = this.settings.avatar ? '' : '使用默认图标';
        } else if (result?.error) {
          status.textContent = `失败：${result.error}`;
        } else {
          status.textContent = '已更新';
          preview.style.backgroundImage = this.avatarUrl ? `url("${this.avatarUrl}")` : 'none';
          clearBtn.disabled = false;
        }
      } catch (err) {
        status.textContent = `失败：${err?.message ?? err}`;
      } finally {
        pickBtn.disabled = false;
      }
    });

    clearBtn.addEventListener('click', async () => {
      clearBtn.disabled = true;
      status.textContent = '清理中…';
      try {
        // ① 真正删除文件，不留孤儿
        await this.removeAvatarFiles();
        // ② 清空引用
        this.settings.avatar = '';
        this.avatarStamp = (this.avatarStamp ?? 0) + 1;
        this.scheduleSave();
        // ③ 重解析 → 走到 FALLBACK_AVATAR
        await this.loadAvatar();
        this.paintBrand();
        preview.style.backgroundImage = '';
        status.textContent = '使用默认图标';
      } catch (err) {
        status.textContent = `清理失败：${err?.message ?? err}`;
        clearBtn.disabled = false;
      }
    });

    avActions.append(avLabel);
    const btnRow = doc.createElement('div');
    btnRow.className = 'dsh-frosted-avatar-buttons';
    btnRow.append(pickBtn, clearBtn);
    avActions.append(btnRow, status);

    avRow.append(preview, avActions);
    root.append(avRow);

    const tip = doc.createElement('p');
    tip.className = 'dsh-frosted-hint';
    tip.textContent =
      '侧栏宽度由 Obsidian 自己管理，本插件不介入：拖拽到最左侧由原生逻辑折叠，展开时恢复到你折叠前的宽度。';
    root.append(tip);

    container.append(root);
  
    // 界面本地化：渲染后翻译并持续监听变化
    this.trRelease?.();
    this.trRelease = trObserve(container);
}

  onDisposing() {
    this.disposed = true;
    this.disconnectObserver();
    this.disconnectThemeObserver();
    // 归还 nativeTheme，别把原生外观留在接管值上
    try {
      const nt = this.nativeThemeRef;
      if (
        nt &&
        typeof this.nativeThemeWas === 'string' &&
        nt.themeSource !== this.nativeThemeWas
      ) {
        nt.themeSource = this.nativeThemeWas;
      }
    } catch {
      /* ignore */
    }
    if (this.saveTimer !== undefined) {
      clearTimeout(this.saveTimer);
      this.saveTimer = undefined;
    }
    this.removeBanner();
    // 归还 translucency
    try {
      const customCss = this.app?.customCss;
      if (customCss && typeof customCss.setTranslucency === 'function') {
        const was = this.settings.translucencyWas;
        if (typeof was === 'boolean' && this.readTranslucency() !== was) {
          customCss.setTranslucency(was);
        }
      }
    } catch {
      /* ignore */
    }
    const body = this.doc?.body;
    if (body) body.classList.remove(CLASS_OFF, CLASS_RIGHT);
    liveInstances = Math.max(0, liveInstances - 1);
    this.doc = undefined;
    this.appRef = undefined;
  }
};
