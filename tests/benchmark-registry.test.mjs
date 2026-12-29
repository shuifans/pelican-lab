import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BENCHMARKS, SERIES, FEATURED_TRACKS, FEATURED_PICKS, CAT_EXTRA, featuredHref } from '../docs/.vitepress/theme/benchmark-registry.mjs'
import { PELICAN_PROMPT, filterResults, readFilters } from '../docs/.vitepress/theme/pelican.mjs'

const readCatalog = name => JSON.parse(readFileSync(`docs/.vitepress/theme/${name}`, 'utf8'))
const catalog2d = readCatalog('pelican-catalog.json')
const catalog3d = readCatalog('pelican-3d-catalog.json')
const catalogRender = readCatalog('cat-render-catalog.json')

const EXACT_3D_PROMPT = `使用 Three.js 创建一个精致、可交互的 3D 网页场景：一只鹈鹕正在骑自行车。
鹈鹕、自行车、环境、动画、灯光、摄像机和交互均通过程序实现。
鹈鹕需要真实地骑自行车，并具有协调的腿部、脚踏、车轮和身体运动。
不要使用 SVG、2D Canvas、外部 3D 模型或预渲染动画。
最终输出一个可以直接在现代浏览器中运行的完整 HTML 文件。`

test('benchmark registry exposes unique routes and existing catalogs', () => {
  assert.deepEqual(BENCHMARKS.map(benchmark => benchmark.route), [
    '/benchmarks/cat-2d/',
    '/benchmarks/cat-3d/',
    '/benchmarks/cat-motion/',
    '/benchmarks/cat-game/',
    '/benchmarks/cat-toybox/',
    '/benchmarks/cat-music/',
    '/benchmarks/cat-render/',
    '/benchmarks/pelican-2d/',
    '/benchmarks/pelican-3d/',
  ])
  assert.deepEqual(SERIES.map(series => series.id), ['cat', 'pelican'])
  assert.equal(new Set(BENCHMARKS.map(benchmark => benchmark.id)).size, BENCHMARKS.length)
  assert.equal(new Set(BENCHMARKS.map(benchmark => benchmark.route)).size, BENCHMARKS.length)
  for (const benchmark of BENCHMARKS) {
    assert.ok(benchmark.title && benchmark.summary && benchmark.catalog)
    assert.ok(SERIES.some(series => series.id === benchmark.series))
    assert.doesNotThrow(() => readCatalog(benchmark.catalog))
  }
})

test('2D dataset keeps the original prompt and recorded results unchanged', () => {
  assert.equal(catalog2d.prompt, PELICAN_PROMPT)
  assert.ok(catalog2d.results.length > 0)
  assert.ok(catalog2d.batches.length > 0)
})

test('3D dataset preserves the prompt verbatim and records the published runs', () => {
  assert.equal(catalog3d.challengeId, 'pelican-bicycle-3d')
  assert.equal(catalog3d.promptVersion, 'v1')
  assert.equal(catalog3d.prompt, EXACT_3D_PROMPT)
  assert.equal(catalog3d.batches.length, 17)
  assert.equal(catalog3d.results.length, 23)
  assert.deepEqual(catalog3d.results.map(result => `${result.modelId}/${result.reasoningEffort}`).sort(), [
    'deepseek-v4.1-flash-1017/max',
    'deepseek-v4.1-flash-1214/max',
    'gemini4-argon/high',
    'gemini4-carbon/high',
    'gemini4-helium/xhigh',
    'gemini4-hydrogen/xhigh',
    'gemini4-neon/xhigh',
    'gemini4-orchestrator-neon-hydrogen/xhigh',
    'glm-5.4/max',
    'gpt6.2-astra/xhigh',
    'gpt6.2-sol/xhigh',
    'gpt6.3-astra/xhigh',
    'hy4-flash/high',
    'hy4/high',
    'iv-i-flash-invite/xhigh',
    'kimi-k3.1-pro/max',
    'kimi-k3.2-flash/max',
    'mimo-v2.6-pro/high',
    'minimax-m4/max',
    'qaudex-cantus-261120/xhigh',
    'qaudex-ultimate-261206/xhigh',
    'qwen4-max/xhigh',
    'step5/max',
  ])
  assert.equal(new Set(catalog3d.results.map(result => result.id)).size, 23)
  for (const result of catalog3d.results) {
    assert.match(result.artifactPath, /^\/playground\/pelican-3d\/assets\/batch-\d{3}\//)
    assert.ok(result.artifactPath.endsWith('.html.txt'))
    assert.ok(result.thumbnailPath.endsWith('.webp'))
    assert.equal(result.previewKind, 'webgl')
    assert.ok(result.capture?.viewport)
    assert.equal(result.sha256.length, 64)
    if (result.previewArtifactPath) assert.ok(result.previewArtifactPath.endsWith('.preview.html.txt'))
  }
})

test('gallery consumes a dataset prop instead of a hardcoded catalog and pages pass their own data', () => {
  const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
  assert.match(gallery, /defineProps<\{ dataset: Dataset/)
  assert.doesNotMatch(gallery, /import catalog from '\.\.\/pelican-catalog\.json'/)
  const page2d = readFileSync('docs/benchmarks/pelican-2d/index.md', 'utf8')
  assert.match(page2d, /:dataset="catalog"/)
  const page3d = readFileSync('docs/benchmarks/pelican-3d/index.md', 'utf8')
  assert.match(page3d, /:dataset="catalog"/)
  assert.match(page3d, /kind="webgl"/)
})

test('presentation shows three direct tracks and groups all other cats exactly once', () => {
  assert.deepEqual(FEATURED_TRACKS.map(track => track.title), ['鹈鹕骑车2D', '鹈鹕骑车3D', '橘猫Render'])
  assert.deepEqual(CAT_EXTRA.map(track => track.title), [
    '橘猫2D', '橘猫3D', '橘猫Motion', '橘猫Game', '橘猫Toybox', '橘猫MusicToy',
  ])
  assert.deepEqual([...FEATURED_TRACKS, ...CAT_EXTRA].map(t => t.id).sort(), BENCHMARKS.map(t => t.id).sort())
})

test('homepage featured cards showcase the selected model results and link to them filtered', () => {
  const catalogs = {
    'pelican-2d': catalog2d.results,
    'pelican-3d': catalog3d.results,
    'cat-render': catalogRender.results,
  }
  assert.deepEqual(Object.keys(FEATURED_PICKS).sort(), FEATURED_TRACKS.map(track => track.id).sort())
  for (const track of FEATURED_TRACKS) {
    const results = catalogs[track.id]
    const pick = FEATURED_PICKS[track.id]
    const matches = results.filter(result => result.modelId === pick.modelId && result.reasoningEffort === pick.reasoningEffort)
    assert.equal(matches.length, 1, track.id)
    const href = featuredHref(track, matches[0])
    assert.ok(href.startsWith(`${track.route}?`))
    const url = new URL(href, 'https://example.com')
    const filters = readFilters(url.search, results)
    const filtered = filterResults(results, filters)
    assert.deepEqual(filtered.map(result => result.id), [matches[0].id])
  }
})

test('benchmark page headings and metadata use the same name as the navigation', () => {
  for (const track of BENCHMARKS) {
    const page = readFileSync(`docs${track.route}index.md`, 'utf8')
    assert.ok(page.split('\n').includes(`title: ${track.title}`), track.id)
    assert.ok(page.includes(`title="${track.title}"`), track.id)
  }
})
