import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BENCHMARKS } from '../docs/.vitepress/theme/benchmark-registry.mjs'

export const CAT_SIZE_LIMIT = 300 * 1024

// Namespace declarations are markup, not network requests.
const NAMESPACE_HOSTS = ['www.w3.org', 'schemas.android.com', 'xml.org']

const BLOCKED = [
  { rule: 'media-tag', label: '内嵌音视频标签', pattern: /<\s*(?:video|audio)\b/i },
  { rule: 'data-media', label: '内嵌音视频 data URI', pattern: /data:(?:video|audio)\//i },
  { rule: 'data-image', label: '内嵌位图 data URI', pattern: /data:image\/(?:png|jpe?g|webp|gif)/i },
  { rule: 'fetch', label: 'fetch 请求', pattern: /\bfetch\s*\(/ },
  { rule: 'xhr', label: 'XMLHttpRequest 请求', pattern: /XMLHttpRequest/ },
  { rule: 'websocket', label: 'WebSocket 连接', pattern: /WebSocket/ },
]

const URL_PATTERN = /https?:\/\/[^\s"'`)<>\\]+/gi
// Only a URL in a loading position is a proven external request; anything else is a lead for review.
const LOADING_CONTEXT = /(?:src|href|srcset|action|poster|data|xlink:href)\s*=\s*["']?\s*$|url\(\s*["']?\s*$|@import\s+(?:url\(\s*)?["']?\s*$|(?:from|import)\s*\(?\s*["']\s*$|new\s+(?:Worker|SharedWorker)\s*\(\s*["']?\s*$/i

const isNamespace = url => NAMESPACE_HOSTS.includes(new URL(url).hostname)

export function scanCatWork(html, { bytes = Buffer.byteLength(html) } = {}) {
  const violations = []
  const warnings = []
  for (const { rule, label, pattern } of BLOCKED) {
    const match = pattern.exec(html)
    if (match) violations.push({ rule, label, sample: match[0].trim() })
  }
  for (const match of html.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.,;)]+$/, '')
    try {
      if (isNamespace(url)) continue
    } catch { /* A malformed URL still needs a human look. */ }
    const context = html.slice(Math.max(0, match.index - 64), match.index)
    if (LOADING_CONTEXT.test(context)) violations.push({ rule: 'external-resource', label: '外部资源外链', sample: url })
    else warnings.push({ rule: 'url-text', label: '出现外链文本，需人工复核', sample: url })
  }
  if (bytes > CAT_SIZE_LIMIT) warnings.push({ rule: 'size', label: `单文件体积超过 ${CAT_SIZE_LIMIT / 1024} KB，需人工复核`, sample: `${Math.round(bytes / 1024)} KB` })
  return { violations, warnings }
}

function readCatalog(name) {
  return JSON.parse(readFileSync(new URL(`../docs/.vitepress/theme/${name}`, import.meta.url), 'utf8'))
}

function main() {
  const catBenchmarks = BENCHMARKS.filter(benchmark => benchmark.series === 'cat')
  const problems = []
  let scanned = 0

  for (const benchmark of catBenchmarks) {
    const catalog = readCatalog(benchmark.catalog)
    if (!catalog.challengeId || !catalog.prompt?.trim() || !catalog.promptEn?.trim()) problems.push(`${benchmark.id}：目录缺少题目标识或中英文提示词`)
    if (!Array.isArray(catalog.batches) || !Array.isArray(catalog.results)) problems.push(`${benchmark.id}：目录结构不正确`)
    for (const result of catalog.results) {
      for (const path of [result.artifactPath, result.previewArtifactPath].filter(Boolean)) {
        const source = readFileSync(new URL('../docs/public' + path, import.meta.url))
        const { violations, warnings } = scanCatWork(source.toString('utf8'), { bytes: source.byteLength })
        scanned += 1
        for (const warning of warnings) console.warn(`[警告] ${benchmark.id} · ${result.id} · ${warning.label}：${warning.sample}`)
        for (const violation of violations) problems.push(`${benchmark.id} · ${result.id} · ${violation.label}：${violation.sample}`)
      }
    }
  }

  if (problems.length) throw new Error(`橘猫赛道静态体检未通过：\n${problems.join('\n')}`)
  console.log(`橘猫赛道静态体检通过：${catBenchmarks.length} 个赛道，${scanned} 份作品。`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
