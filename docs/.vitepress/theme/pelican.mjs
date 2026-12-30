export const PELICAN_PROMPT = '创建一个HTML，内容是SVG绘制一个鹈鹕骑自行车的2D动画。'
// `default` is a recorded product setting, sorted after the none-to-max scale.
export const EFFORT_ORDER = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'default']
// 固定族顺序：先命中的族在前，未命中的模型归入 others 并排最后。
export const MODEL_FAMILIES = ['claude', 'gpt', 'gemini', 'kimi', 'glm', 'minimax', 'qwen', 'step', 'mimo', 'others']
// 已发布模型的公开发布时间（YYYY-MM-DD），用于「模型发布时间」排序；未登记的新模型排在最旧一侧。
export const MODEL_RELEASE_DATES = {
  'claude-fable-5.1': '2026-09-01',
  'claude-fable-5.2': '2026-11-09',
  'claude-haiku5.5': '2026-10-07',
  'claude-opus5.5': '2026-09-22',
  'claude-sonnet5.5': '2026-09-28',
  'deepseek-flash': '2026-10-17',
  'deepseek-flash-1214': '2026-12-14',
  'deepseek-v4-pro-0813': '2026-08-13',
  'deepseek-v4.1-flash-0731': '2026-09-10',
  'deepseek-v4.1-flash-1017': '2026-10-17',
  'deepseek-v4.1-flash-1214': '2026-12-14',
  'gemini3.8-flash': '2026-09-02',
  'gemini4-argon': '2026-10-13',
  'gemini4-carbon': '2026-11-10',
  'gemini4-helium': '2026-12-18',
  'gemini4-hydrogen': '2026-11-12',
  'gemini4-neon': '2026-11-18',
  'gemini4-orchestrator-neon-hydrogen': '2026-11-18',
  'glm-5.3': '2026-08-14',
  'glm-5.3-flash': '2026-08-26',
  'glm-5.4': '2026-11-24',
  'gpt6-astra': '2026-09-03',
  'gpt6-luna': '2026-09-22',
  'gpt6-sol': '2026-09-22',
  'gpt6.1-sol': '2026-09-29',
  'gpt6.1-terra': '2026-10-26',
  'gpt6.2-astra': '2026-11-17',
  'gpt6.2-sol': '2026-11-17',
  'gpt6.3-astra': '2026-12-11',
  'grok4.6': '2026-08-12',
  'grok4.7': '2026-09-21',
  'hy4': '2026-11-04',
  'hy4-flash': '2026-11-16',
  'iv-i-flash-invite': '2026-12-29',
  'kimi-k2.8-preview': '2026-09-11',
  'kimi-k3': '2026-07-16',
  'kimi-k3.1-pro': '2026-10-24',
  'kimi-k3.2-flash': '2026-12-22',
  'mimo-v2.6-pro': '2026-09-22',
  'minimax-m3.1-flash': '2026-10-19',
  'minimax-m4': '2026-12-03',
  'qaudex-cantus-261117': '2026-11-17',
  'qaudex-cantus-261120': '2026-11-20',
  'qaudex-sonus-261019': '2026-10-19',
  'qaudex-ultimate-261019': '2026-10-19',
  'qaudex-ultimate-261206': '2026-12-06',
  'qoduck': '2026-11-07',
  'qwen3.8-flash': '2026-08-26',
  'qwen3.8-max': '2026-09-02',
  'qwen4-max': '2026-11-16',
  'step5': '2026-12-01',
  'step5-preview': '2026-09-20',
}
export const SORT_MODES = ['release', 'recent', 'model', 'family']
export const DEFAULT_SORT = 'release'
export const CAPTURE_VIEWPORT = { width: 1280, height: 800 }

export function modelFamily(modelId) {
  const id = String(modelId ?? '').toLowerCase()
  return MODEL_FAMILIES.find(family => family !== 'others' && id.startsWith(family)) || 'others'
}

// 筛选项按 modelId 去重，显示名取该模型最近收录记录的 modelLabel。
export function modelChoices(results) {
  const latest = new Map()
  for (const result of results) {
    const previous = latest.get(result.modelId)
    if (!previous || result.importedAt >= previous.importedAt) latest.set(result.modelId, { id: result.modelId, label: result.modelLabel || result.modelId, importedAt: result.importedAt })
  }
  return [...latest.values()]
    .sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }) || a.id.localeCompare(b.id))
    .map(({ id, label }) => ({ id, label }))
}

export function parsePelicanFilename(filename) {
  const match = /^pelican-bicycle-(.+)-([a-z]+)\.html$/.exec(filename)
  if (!match || !EFFORT_ORDER.includes(match[2])) throw new Error(`无法识别模型或 reasoning effort：${filename}`)
  return { modelId: match[1], reasoningEffort: match[2] }
}

const byModelId = (a, b) => a.modelId.localeCompare(b.modelId, 'en', { numeric: true })
const byEffort = (a, b) => EFFORT_ORDER.indexOf(a.reasoningEffort) - EFFORT_ORDER.indexOf(b.reasoningEffort)
const byImportedDesc = (a, b) => b.importedAt.localeCompare(a.importedAt)
const byId = (a, b) => a.id.localeCompare(b.id)
const byFamily = (a, b) => MODEL_FAMILIES.indexOf(modelFamily(a.modelId)) - MODEL_FAMILIES.indexOf(modelFamily(b.modelId))
const byReleaseDesc = (a, b) => (MODEL_RELEASE_DATES[b.modelId] || '').localeCompare(MODEL_RELEASE_DATES[a.modelId] || '')
// 每一档都有确定的兜底链，排序结果稳定可复现。
const COMPARATORS = {
  release: (a, b) => byReleaseDesc(a, b) || byModelId(a, b) || byEffort(a, b) || byImportedDesc(a, b) || byId(a, b),
  recent: (a, b) => byImportedDesc(a, b) || byModelId(a, b) || byEffort(a, b) || byImportedDesc(a, b) || byId(a, b),
  model: (a, b) => byModelId(a, b) || byEffort(a, b) || byImportedDesc(a, b) || byId(a, b),
  family: (a, b) => byFamily(a, b) || byImportedDesc(a, b) || byModelId(a, b) || byEffort(a, b) || byId(a, b),
}

export function filterResults(results, { models = [], efforts = [], sort = DEFAULT_SORT } = {}) {
  const filtered = results.filter(result => (!models.length || models.includes(result.modelId)) &&
    (!efforts.length || efforts.includes(result.reasoningEffort)))
  // 只排序 filter 出来的新数组，入参保持原样。
  return filtered.sort(COMPARATORS[sort] || COMPARATORS[DEFAULT_SORT])
}

export function readFilters(search, results) {
  const params = new URLSearchParams(search)
  const knownModels = new Set(results.map(result => result.modelId))
  const knownEfforts = new Set(results.map(result => result.reasoningEffort))
  const selected = (key, known) => [...new Set((params.get(key) || '').split(',').filter(value => known.has(value)))]
  const sort = params.get('sort')
  return {
    models: selected('model', knownModels),
    efforts: selected('effort', knownEfforts),
    sort: SORT_MODES.includes(sort) ? sort : DEFAULT_SORT,
  }
}

export function writeFilters(url, state) {
  const next = new URL(url)
  for (const [key, values] of [['model', state.models], ['effort', state.efforts]]) {
    if (values.length) next.searchParams.set(key, [...values].sort().join(','))
    else next.searchParams.delete(key)
  }
  // 默认排序不占 URL；只有显式选了另外几档才写 sort。
  if (state.sort !== DEFAULT_SORT && SORT_MODES.includes(state.sort)) next.searchParams.set('sort', state.sort)
  else next.searchParams.delete('sort')
  return next.pathname + next.search + next.hash
}

// The archive stays byte-for-byte intact. Only the sandboxed preview gets this policy.
export const PREVIEW_ESCAPE_MESSAGE = 'pelican-preview-escape'
export const PREVIEW_RENDER_ERROR_MESSAGE = 'pelican-preview-render-error'
export function previewDocument(html, { monitorRendering = false } = {}) {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer">`
  // 兜底铺满时焦点可能留在 iframe 里，父文档收不到 keydown：只转发 Esc，不拦截作品自己的按键处理。
  const bridge = `<script>addEventListener('keydown', function (event) { if (event.key === 'Escape') parent.postMessage({ type: '${PREVIEW_ESCAPE_MESSAGE}' }, '*') }, true)</script>`
  // 只在 window.resize 时重算画布的作品，若 srcdoc 早于布局执行会把画布设为 1×1，后续 resize 又可能被合并；
  // 用布局后的 ResizeObserver 回调在画布塌缩但 CSS 尺寸正常时补发一次 resize，不改归档原文。
  const resizeGuard = `<script>(() => {
    let scheduled = false;
    const check = () => {
      scheduled = false;
      for (const canvas of document.querySelectorAll('canvas')) {
        if ((canvas.width <= 2 || canvas.height <= 2) && canvas.clientWidth > 8 && canvas.clientHeight > 8) {
          window.dispatchEvent(new Event('resize'));
          return;
        }
      }
    };
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(check);
    };
    addEventListener('load', schedule);
    new ResizeObserver(schedule).observe(document.documentElement);
    setTimeout(schedule, 120);
    setTimeout(schedule, 500);
    setTimeout(schedule, 1500);
  })()</script>`
  // iframe load only confirms document loading. Report startup exceptions and actual
  // WebGL context failures without granting the artwork storage or network access.
  const monitor = monitorRendering ? `<script>(() => {
    const report = reason => parent.postMessage({ type: '${PREVIEW_RENDER_ERROR_MESSAGE}', reason }, '*');
    let started = false;
    let graphicsRequested = false;
    let graphicsAvailable = false;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      if (!/^webgl2?$|^experimental-webgl$/.test(type)) return getContext.call(this, type, ...options);
      graphicsRequested = true;
      const context = getContext.call(this, type, ...options);
      if (context) graphicsAvailable = true;
      else if (started && !graphicsAvailable) setTimeout(() => { if (!graphicsAvailable) report('graphics') }, 0);
      return context;
    };
    addEventListener('load', () => {
      started = true;
      if (graphicsRequested && !graphicsAvailable) report('graphics');
    }, { once: true });
    addEventListener('error', event => { if (!started && event instanceof ErrorEvent) report('script') });
    addEventListener('unhandledrejection', () => { if (!started) report('script') });
    addEventListener('webglcontextlost', () => report('graphics'), true);
  })()</script>` : ''
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, head => head + meta + bridge + resizeGuard + monitor)
  return `<!doctype html><head>${meta}${bridge}${resizeGuard}${monitor}</head>${html}`
}

// `svg` is the recorded 2D rule; `webgl` and `html` accept any self-contained document.
export async function fetchOriginal(path, { signal, kind = 'svg' } = {}) {
  const response = await fetch(path, { signal, credentials: 'omit' })
  if (!response.ok) throw new Error('原始作品暂时无法加载')
  const html = await response.text()
  if (!/<html\b/i.test(html)) throw new Error('作品文件格式不正确')
  if (kind === 'svg' && !/<svg\b/i.test(html)) throw new Error('作品文件格式不正确')
  return html
}
