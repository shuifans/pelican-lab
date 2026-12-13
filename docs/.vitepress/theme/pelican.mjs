export const PELICAN_PROMPT = '创建一个HTML，内容是SVG绘制一个鹈鹕骑自行车的2D动画。'
// `default` is a recorded product setting, sorted after the none-to-max scale.
export const EFFORT_ORDER = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'default']
// 固定族顺序：先命中的族在前，未命中的模型归入 others 并排最后。
export const MODEL_FAMILIES = ['claude', 'gpt', 'gemini', 'kimi', 'glm', 'minimax', 'qwen', 'step', 'mimo', 'others']
export const SORT_MODES = ['recent', 'model', 'family']
export const DEFAULT_SORT = 'recent'
export const CAPTURE_VIEWPORT = { width: 1280, height: 800 }

export function modelFamily(modelId) {
  const id = String(modelId ?? '').toLowerCase()
  return MODEL_FAMILIES.find(family => family !== 'others' && id.startsWith(family)) || 'others'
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
// 每一档都有确定的兜底链，排序结果稳定可复现。
const COMPARATORS = {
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
  // 默认排序不占 URL；只有显式选了另外两档才写 sort。
  if (state.sort === 'model' || state.sort === 'family') next.searchParams.set('sort', state.sort)
  else next.searchParams.delete('sort')
  return next.pathname + next.search + next.hash
}

// The archive stays byte-for-byte intact. Only the sandboxed preview gets this policy.
export const PREVIEW_ESCAPE_MESSAGE = 'pelican-preview-escape'
export function previewDocument(html) {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer">`
  // 兜底铺满时焦点可能留在 iframe 里，父文档收不到 keydown：只转发 Esc，不拦截作品自己的按键处理。
  const bridge = `<script>addEventListener('keydown', function (event) { if (event.key === 'Escape') parent.postMessage({ type: '${PREVIEW_ESCAPE_MESSAGE}' }, '*') }, true)</script>`
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, head => head + meta + bridge)
  return `<!doctype html><head>${meta}${bridge}</head>${html}`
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
