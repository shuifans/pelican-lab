import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { PELICAN_PROMPT, parsePelicanFilename, filterResults, readFilters, writeFilters, previewDocument, fetchOriginal, modelFamily, modelChoices, MODEL_FAMILIES, MODEL_RELEASE_DATES } from '../docs/.vitepress/theme/pelican.mjs'

const sample = [
  { id: 'a', modelId: 'gpt6-sol', reasoningEffort: 'xhigh', importedAt: '2026-09-26T01:00:00Z' },
  { id: 'b', modelId: 'gpt6-sol', reasoningEffort: 'medium', importedAt: '2026-09-25T01:00:00Z' },
  { id: 'c', modelId: 'qwen3.8-max', reasoningEffort: 'xhigh', importedAt: '2026-09-24T01:00:00Z' },
  { id: 'd', modelId: 'gpt6-sol', reasoningEffort: 'medium', importedAt: '2026-09-27T01:00:00Z' },
]

test('filename parser preserves model suffixes and rejects missing or unsupported effort', () => {
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qwen3.8-max-xhigh.html'), { modelId: 'qwen3.8-max', reasoningEffort: 'xhigh' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-deepseek-v4.1-flash-max.html'), { modelId: 'deepseek-v4.1-flash', reasoningEffort: 'max' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-deepseek-v4.1-flash-1017-max.html'), { modelId: 'deepseek-v4.1-flash-1017', reasoningEffort: 'max' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-fast-261019-default.html'), { modelId: 'qaudex-fast-261019', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-efficient-261019-default.html'), { modelId: 'qaudex-efficient-261019', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-ultimate-261019-xhigh.html'), { modelId: 'qaudex-ultimate-261019', reasoningEffort: 'xhigh' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-mimo-v2.6-pro-default.html'), { modelId: 'mimo-v2.6-pro', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-step5-preview-high.html'), { modelId: 'step5-preview', reasoningEffort: 'high' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-minimax-m3.1-flash-default.html'), { modelId: 'minimax-m3.1-flash', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-deepseek-v4-pro-0813-max.html'), { modelId: 'deepseek-v4-pro-0813', reasoningEffort: 'max' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-kimi-k2.8-preview-max.html'), { modelId: 'kimi-k2.8-preview', reasoningEffort: 'max' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-kimi-k3.1-pro-max.html'), { modelId: 'kimi-k3.1-pro', reasoningEffort: 'max' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qwenwork-pro-20261105-default.html'), { modelId: 'qwenwork-pro-20261105', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qwenwork-standard-20261105-default.html'), { modelId: 'qwenwork-standard-20261105', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qwenwork-ultra-20261105-default.html'), { modelId: 'qwenwork-ultra-20261105', reasoningEffort: 'default' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-cantus-261019-xhigh.html'), { modelId: 'qaudex-cantus-261019', reasoningEffort: 'xhigh' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-sonus-261019-xhigh.html'), { modelId: 'qaudex-sonus-261019', reasoningEffort: 'xhigh' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-qaudex-cantus-261117-xhigh.html'), { modelId: 'qaudex-cantus-261117', reasoningEffort: 'xhigh' })
  assert.deepEqual(parsePelicanFilename('pelican-bicycle-gpt6.1-terra-max.html'), { modelId: 'gpt6.1-terra', reasoningEffort: 'max' })
  assert.throws(() => parsePelicanFilename('pelican-bicycle-qaudex-ultimate-xhigh-1019.html'))
  assert.throws(() => parsePelicanFilename('pelican-bicycle-mimo-v2.6-pro.html'))
  assert.throws(() => parsePelicanFilename('pelican-bicycle-minimax-m3.1-flash.html'))
  assert.throws(() => parsePelicanFilename('pelican-bicycle-gpt6-sol.html'))
  assert.throws(() => parsePelicanFilename('pelican-bicycle-gpt6-sol-unknown.html'))
})

test('multi-select uses OR within dimensions, AND across dimensions and preserves repeated runs', () => {
  const before = structuredClone(sample)
  assert.deepEqual(filterResults(sample, { models: ['gpt6-sol'], efforts: ['medium'] }).map(result => result.id), ['d', 'b'])
  assert.deepEqual(filterResults(sample, { models: ['gpt6-sol'], efforts: ['medium'], sort: 'model' }).map(result => result.id), ['d', 'b'])
  assert.equal(filterResults(sample, { models: ['gpt6-sol', 'qwen3.8-max'], efforts: ['medium', 'xhigh'] }).length, 4)
  assert.equal(filterResults(sample, { models: ['qwen3.8-max'], efforts: ['medium'] }).length, 0)
  // 默认档是「模型发布时间倒序」：新发布的模型排最前，同模型按 effort 与收录时间兜底。
  assert.deepEqual(filterResults(sample).map(result => result.id), ['d', 'b', 'a', 'c'])
  assert.deepEqual(filterResults(sample, { sort: 'release' }).map(result => result.id), ['d', 'b', 'a', 'c'])
  // 「最近收录」仍是显式可选档。
  assert.deepEqual(filterResults(sample, { sort: 'recent' }).map(result => result.id), ['d', 'a', 'b', 'c'])
  // 「名称与 effort 升序」仍是显式可选档。
  assert.deepEqual(filterResults(sample, { sort: 'model' }).map(result => result.id), ['d', 'b', 'a', 'c'])
  assert.deepEqual(sample, before)
})

test('shared filters survive reload with Pages base and preserve unrelated URL state', () => {
  const next = writeFilters('https://example.com/pelican-lab/playground/pelican/?campaign=demo#works', { models: ['gpt6-sol', 'qwen3.8-max'], efforts: ['xhigh'], sort: 'model' })
  assert.ok(next.startsWith('/pelican-lab/playground/pelican/?'))
  const url = new URL(next, 'https://example.com')
  assert.equal(url.searchParams.get('campaign'), 'demo')
  assert.equal(url.hash, '#works')
  assert.equal(url.searchParams.get('sort'), 'model')
  assert.deepEqual(readFilters(url.search, sample), { models: ['gpt6-sol', 'qwen3.8-max'], efforts: ['xhigh'], sort: 'model' })
  assert.deepEqual(readFilters('?model=invalid,gpt6-sol,gpt6-sol&effort=invalid&sort=invalid', sample), { models: ['gpt6-sol'], efforts: [], sort: 'release' })
  assert.equal(writeFilters(url.href, { models: [], efforts: [], sort: 'release' }), '/pelican-lab/playground/pelican/?campaign=demo#works')
  assert.equal(
    writeFilters('https://example.com/pelican-lab/?campaign=demo#works', { models: ['gpt6-sol'], efforts: [], sort: 'release' }),
    '/pelican-lab/?campaign=demo&model=gpt6-sol#works',
  )
})

test('sort state round-trips only for explicit modes and defaults to model release date', () => {
  for (const mode of ['recent', 'model', 'family']) {
    const written = writeFilters('https://example.com/pelican-lab/benchmarks/pelican-2d/', { models: [], efforts: [], sort: mode })
    assert.equal(new URL(written, 'https://example.com').searchParams.get('sort'), mode)
    assert.equal(readFilters(new URL(written, 'https://example.com').search, sample).sort, mode)
  }
  // 默认排序不占 URL，旧链接里的 ?sort=recent 继续有效。
  assert.equal(writeFilters('https://example.com/pelican-lab/benchmarks/pelican-2d/?sort=model', { models: [], efforts: [], sort: 'release' }), '/pelican-lab/benchmarks/pelican-2d/')
  assert.equal(readFilters('', sample).sort, 'release')
  assert.equal(readFilters('?sort=recent', sample).sort, 'recent')
  assert.equal(readFilters('?sort=model', sample).sort, 'model')
  assert.equal(readFilters('?sort=family', sample).sort, 'family')
  assert.equal(readFilters('?sort=RECENT', sample).sort, 'release')
  assert.equal(readFilters('?sort=', sample).sort, 'release')
})

test('model release sort places newest models first and covers every published model', () => {
  assert.deepEqual(new Set(Object.keys(MODEL_RELEASE_DATES)).size, Object.keys(MODEL_RELEASE_DATES).length)
  for (const name of ['pelican-catalog.json', 'pelican-3d-catalog.json', 'cat-2d-catalog.json', 'cat-3d-catalog.json', 'cat-game-catalog.json', 'cat-motion-catalog.json', 'cat-music-catalog.json', 'cat-render-catalog.json', 'cat-toybox-catalog.json']) {
    const catalog = JSON.parse(readFileSync(`docs/.vitepress/theme/${name}`, 'utf8'))
    for (const result of catalog.results) assert.ok(MODEL_RELEASE_DATES[result.modelId], `${name}: ${result.modelId} 缺少发布时间`)
  }
  const releaseSample = [
    { id: 'old', modelId: 'kimi-k3', reasoningEffort: 'max', importedAt: '2026-12-01T00:00:00Z' },
    { id: 'newest', modelId: 'iv-i-flash-invite', reasoningEffort: 'xhigh', importedAt: '2026-01-01T00:00:00Z' },
    { id: 'same-a', modelId: 'gpt6-sol', reasoningEffort: 'low', importedAt: '2026-09-22T00:00:00Z' },
    { id: 'same-b', modelId: 'gpt6-luna', reasoningEffort: 'low', importedAt: '2026-09-22T00:00:00Z' },
    { id: 'mid', modelId: 'gemini4-helium', reasoningEffort: 'high', importedAt: '2026-12-18T00:00:00Z' },
    { id: 'unknown', modelId: 'future-model', reasoningEffort: 'low', importedAt: '2026-12-29T00:00:00Z' },
  ]
  // 同日按 modelId 升序兜底；未登记发布时间的模型排在最旧一侧。
  assert.deepEqual(filterResults(releaseSample).map(result => result.id), ['newest', 'mid', 'same-b', 'same-a', 'old', 'unknown'])
  const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
  assert.match(gallery, /<option value="release">模型发布时间倒序<\/option>/)
})

test('family sort groups by fixed family order, newest first inside a family, others last', () => {
  assert.deepEqual(MODEL_FAMILIES, ['claude', 'gpt', 'gemini', 'kimi', 'glm', 'minimax', 'qwen', 'step', 'mimo', 'others'])
  assert.equal(modelFamily('qwenwork-pro-20261105'), 'qwen')
  assert.equal(modelFamily('Claude-Opus5.5'), 'claude')
  assert.equal(modelFamily('QODUCK'), 'others')
  assert.equal(modelFamily('deepseek-v4.1-flash-1017'), 'others')
  const familySample = [
    { id: 'c1', modelId: 'claude-opus5.5', reasoningEffort: 'low', importedAt: '2026-09-10T00:00:00Z', modelLabel: 'GPT 名称不参与判定' },
    { id: 'c2', modelId: 'claude-haiku5.5', reasoningEffort: 'low', importedAt: '2026-09-20T00:00:00Z', modelLabel: 'GPT 名称不参与判定' },
    { id: 'g1', modelId: 'gpt6-sol', reasoningEffort: 'low', importedAt: '2026-09-05T00:00:00Z' },
    { id: 'g2', modelId: 'gpt6-astra', reasoningEffort: 'low', importedAt: '2026-09-25T00:00:00Z' },
    { id: 'ge1', modelId: 'gemini4-neon', reasoningEffort: 'low', importedAt: '2026-09-02T00:00:00Z' },
    { id: 'k1', modelId: 'kimi-k3.1-pro', reasoningEffort: 'low', importedAt: '2026-09-03T00:00:00Z' },
    { id: 'gl1', modelId: 'glm-5.4', reasoningEffort: 'low', importedAt: '2026-09-04T00:00:00Z' },
    { id: 'm1', modelId: 'minimax-m4', reasoningEffort: 'low', importedAt: '2026-09-06T00:00:00Z' },
    { id: 'q1', modelId: 'qwen4-max', reasoningEffort: 'low', importedAt: '2026-09-07T00:00:00Z' },
    { id: 'q2', modelId: 'qwenwork-pro-20261105', reasoningEffort: 'low', importedAt: '2026-09-30T00:00:00Z' },
    { id: 's1', modelId: 'step5-preview', reasoningEffort: 'low', importedAt: '2026-09-08T00:00:00Z' },
    { id: 'mi1', modelId: 'mimo-v2.6-pro', reasoningEffort: 'low', importedAt: '2026-09-09T00:00:00Z' },
    { id: 'o1', modelId: 'deepseek-v4.1-flash-1017', reasoningEffort: 'low', importedAt: '2026-10-01T00:00:00Z' },
    { id: 'o2', modelId: 'qoduck', reasoningEffort: 'low', importedAt: '2026-09-01T00:00:00Z' },
    { id: 'o3', modelId: 'grok4.7', reasoningEffort: 'low', importedAt: '2026-09-15T00:00:00Z' },
    { id: 'o4', modelId: 'hy4', reasoningEffort: 'medium', importedAt: '2026-09-12T00:00:00Z' },
    { id: 'o5', modelId: 'hy4', reasoningEffort: 'low', importedAt: '2026-09-12T00:00:00Z' },
    { id: 'o6', modelId: 'hy4-flash', reasoningEffort: 'max', importedAt: '2026-09-12T00:00:00Z' },
  ]
  const before = structuredClone(familySample)
  const ordered = filterResults(familySample, { sort: 'family' }).map(result => result.id)
  assert.deepEqual(ordered, ['c2', 'c1', 'g2', 'g1', 'ge1', 'k1', 'gl1', 'm1', 'q2', 'q1', 's1', 'mi1', 'o1', 'o3', 'o5', 'o4', 'o6', 'o2'])
  // 未命中任何族的模型整体排在最后，族内仍按收录时间倒序。
  const othersStart = ordered.indexOf('o1')
  assert.equal(ordered.slice(othersStart).length, familySample.filter(result => modelFamily(result.modelId) === 'others').length)
  assert.ok(ordered.indexOf('q2') < ordered.indexOf('q1'))
  assert.deepEqual(familySample, before)
})

test('model filter options display latest model labels while keying by model id', () => {
  const choices = modelChoices([
    { id: 'a', modelId: 'deepseek-flash', modelLabel: 'DeepSeek-Flash', importedAt: '2026-12-01T00:00:00Z' },
    { id: 'b', modelId: 'deepseek-flash', modelLabel: 'DeepSeek-v4.1-Flash-1017', importedAt: '2026-12-14T00:00:00Z' },
    { id: 'c', modelId: 'qwen4-max', modelLabel: 'qwen4-max', importedAt: '2026-12-15T00:00:00Z' },
  ])
  assert.deepEqual(choices, [
    { id: 'deepseek-flash', label: 'DeepSeek-v4.1-Flash-1017' },
    { id: 'qwen4-max', label: 'qwen4-max' },
  ])
  const catalog = JSON.parse(readFileSync('docs/.vitepress/theme/cat-render-catalog.json', 'utf8'))
  assert.equal(modelChoices(catalog.results).find(choice => choice.id === 'deepseek-v4.1-flash-1017')?.label, 'deepseek-v4.1-flash-1017')
  const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
  assert.match(gallery, /\{\{ modelName\(model\) \}\}/)
})

test('name comparison order groups full model names and sorts effort from low to max across batches', () => {
  const models = ['gpt6.1-sol', 'gpt6-sol', 'gpt6-astra']
  const modelEfforts = [
    ['gpt6.1-sol', ['high', 'medium', 'xhigh']],
    ['gpt6-sol', ['max', 'xhigh', 'high', 'medium']],
    ['gpt6-astra', ['high', 'xhigh', 'medium']],
  ]
  const mixedBatches = modelEfforts.flatMap(([modelId, efforts]) => efforts.map((reasoningEffort, index) => ({
    id: `${modelId}-${reasoningEffort}`, modelId, reasoningEffort,
    importedAt: index % 2 ? '2026-09-26T00:00:00Z' : '2026-09-30T00:00:00Z',
  })))
  const results = filterResults(mixedBatches, { models, sort: 'model' })
  assert.deepEqual(results.map(result => `${result.modelId}/${result.reasoningEffort}`), [
    'gpt6-astra/medium', 'gpt6-astra/high', 'gpt6-astra/xhigh',
    'gpt6-sol/medium', 'gpt6-sol/high', 'gpt6-sol/xhigh', 'gpt6-sol/max',
    'gpt6.1-sol/medium', 'gpt6.1-sol/high', 'gpt6.1-sol/xhigh',
  ])
  const unordered = ['max', 'xhigh', 'high', 'low', 'medium'].map((reasoningEffort, index) => ({
    id: `${index}`, modelId: 'example-model', reasoningEffort,
    importedAt: `2026-10-0${index + 1}T00:00:00Z`,
  }))
  assert.deepEqual(filterResults(unordered, { sort: 'model' }).map(result => result.reasoningEffort), ['low', 'medium', 'high', 'xhigh', 'max'])
  const withDefault = ['default', 'max', 'medium'].map((reasoningEffort, index) => ({
    id: `default-${index}`, modelId: 'example-model', reasoningEffort,
    importedAt: `2026-10-1${index}T00:00:00Z`,
  }))
  assert.deepEqual(filterResults(withDefault, { sort: 'model' }).map(result => result.reasoningEffort), ['medium', 'max', 'default'])
})

test('preview policy precedes executable content while original output remains intact', () => {
  const original = '<!doctype html><HTML><HEAD><script>document.body.dataset.test = 1</script></HEAD><body><svg></svg></body></HTML>'
  const preview = previewDocument(original)
  assert.ok(preview.indexOf('Content-Security-Policy') < preview.indexOf('<script>'))
  assert.ok(preview.endsWith(original.slice(original.indexOf('<script>'))))
  assert.match(preview, /connect-src 'none'/)
  assert.match(preview, /frame-src 'none'/)
  const component = readFileSync('docs/.vitepress/theme/components/PelicanPreview.vue', 'utf8')
  assert.match(component, /sandbox="allow-scripts"/)
  assert.doesNotMatch(component, /allow-same-origin|v-html/)
})

test('webgl preview accepts a self-contained HTML scene without SVG while 2D still requires SVG', async () => {
  const html = '<!doctype html><html><body><canvas></canvas></body></html>'
  const url = `data:text/html,${encodeURIComponent(html)}`
  await assert.doesNotReject(fetchOriginal(url, { kind: 'webgl' }))
  await assert.rejects(fetchOriginal(url))
})

test('published catalog preserves every original hash, prompt, unique run and real cover', () => {
  const catalog = JSON.parse(readFileSync('docs/.vitepress/theme/pelican-catalog.json', 'utf8'))
  assert.equal(catalog.prompt, '创建一个HTML，内容是SVG绘制一个鹈鹕骑自行车的2D动画。')
  assert.equal(catalog.prompt, PELICAN_PROMPT)
  assert.equal(new Set(catalog.results.map(result => result.id)).size, catalog.results.length)
  for (const result of catalog.results) {
    assert.deepEqual(parsePelicanFilename(result.sourceFilename), { modelId: result.modelId, reasoningEffort: result.reasoningEffort })
    assert.ok(result.artifactPath.endsWith('.html.txt'))
    const source = readFileSync('docs/public' + result.artifactPath)
    assert.equal(createHash('sha256').update(source).digest('hex'), result.sha256)
    assert.ok(existsSync('docs/public' + result.thumbnailPath), `${result.id}: missing cover`)
    const cover = readFileSync('docs/public' + result.thumbnailPath)
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP')
    assert.ok(result.capture?.viewport && result.previewViewport.height >= 800)
  }
})


test('offline dependency preview preserves the original animation and download source', () => {
  const catalog = JSON.parse(readFileSync('docs/.vitepress/theme/pelican-catalog.json', 'utf8'))
  const result = catalog.results.find(result => result.modelId === 'gemini3.8-flash' && result.reasoningEffort === 'high')
  assert.ok(result?.previewArtifactPath)
  const original = readFileSync('docs/public' + result.artifactPath, 'utf8')
  const preview = readFileSync('docs/public' + result.previewArtifactPath, 'utf8')
  const dependency = /<script src="https:\/\/www.gstatic.com\/antigravity\/web\/dev\/tailwindcss.min.js"><\/script>/
  const localStyle = /<style data-preview-dependency="tailwind">[\s\S]*?<\/style>/
  assert.match(original, dependency)
  assert.match(preview, localStyle)
  assert.equal(preview.replace(localStyle, ''), original.replace(dependency, ''))
  assert.doesNotMatch(preview, /<script[^>]+src\s*=/i)
  assert.match(previewDocument(preview), /connect-src 'none'/)
})
