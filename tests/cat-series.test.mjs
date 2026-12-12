import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { BENCHMARKS } from '../docs/.vitepress/theme/benchmark-registry.mjs'
import { fetchOriginal, previewDocument } from '../docs/.vitepress/theme/pelican.mjs'

const readCatalog = name => JSON.parse(readFileSync(`docs/.vitepress/theme/${name}`, 'utf8'))

const CAT_TRACKS = [
  {
    id: 'cat-2d',
    group: '核心',
    status: '收录中',
    audio: false,
    cards: 'live',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时渲染一只橘猫追逐玩耍毛线球的 2D 动画。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders a 2D animation of an orange cat chasing and playing with a ball of yarn purely in code.',
  },
  {
    id: 'cat-3d',
    group: '核心',
    status: '收录中',
    audio: false,
    cards: 'cover',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时渲染一只橘猫追逐玩耍毛线球的可交互 3D 场景。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders an interactive 3D scene of an orange cat chasing and playing with a ball of yarn purely in code.',
  },
  {
    id: 'cat-motion',
    group: '核心',
    status: '收录中',
    audio: true,
    cards: 'cover',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时渲染画面并合成声音，制作一部 30 秒的创意短片，主题是「一只橘猫玩毛线球」，包含完整的镜头节奏、背景音乐和音效。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders visuals and synthesizes audio purely in code to produce a 30-second creative short film about "an orange cat playing with a ball of yarn," complete with camera pacing, background music, and sound effects.',
  },
  {
    id: 'cat-game',
    group: '扩展',
    status: '筹备中',
    audio: true,
    cards: 'cover',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时生成画面与音效，制作一款以「橘猫与毛线球」为主题的可玩迷你游戏。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that generates visuals and sound effects purely in code for a playable mini-game themed around "an orange cat and a ball of yarn."',
  },
  {
    id: 'cat-toybox',
    group: '扩展',
    status: '筹备中',
    audio: false,
    cards: 'cover',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时渲染并模拟物理效果，制作一个「橘猫与毛线球」主题的互动小玩具，让用户可以用鼠标逗猫、抛掷或拉扯毛线球。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders visuals and simulates physics purely in code for an interactive toy themed around "an orange cat and a ball of yarn," allowing users to tease the cat, toss, or pull the yarn with the mouse.',
  },
  {
    id: 'cat-music',
    group: '扩展',
    status: '筹备中',
    audio: true,
    cards: 'cover',
    prompt: '创建一个不依赖外部资源的单文件 HTML，用纯代码实时渲染画面并合成声音，制作一个「橘猫与毛线球」主题的音乐互动玩具，通过与橘猫和毛线球交互来实时演奏音乐并驱动画面律动。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders visuals and synthesizes audio purely in code for an interactive musical toy themed around "an orange cat and a ball of yarn," where interacting with them plays music and drives the visuals in real time.',
  },
  {
    id: 'cat-render',
    group: '扩展',
    status: '筹备中',
    audio: false,
    cards: 'cover',
    multimodal: true,
    prompt: '创建一个不依赖外部资源的单文件 HTML，根据提供的参考图，用纯代码实时渲染一个可交互的 3D 场景，还原参考图中的橘猫、毛线球、空间构图与复杂光影质感。',
    promptEn: 'Create a self-contained single-file HTML with no external dependencies that renders an interactive 3D scene purely in code from the reference image, recreating the orange cat, yarn ball, composition, and complex lighting.',
  },
]

test('cat series keeps every prompt verbatim and every recorded run well-formed', () => {
  assert.deepEqual(BENCHMARKS.filter(benchmark => benchmark.series === 'cat').map(benchmark => benchmark.id), CAT_TRACKS.map(track => track.id))
  for (const track of CAT_TRACKS) {
    const benchmark = BENCHMARKS.find(entry => entry.id === track.id)
    assert.equal(benchmark.group, track.group)
    assert.equal(benchmark.status, track.status)
    assert.equal(benchmark.audio, track.audio)
    assert.equal(benchmark.cards, track.cards)
    assert.equal(Boolean(benchmark.multimodal), Boolean(track.multimodal))
    const catalog = readCatalog(benchmark.catalog)
    assert.equal(catalog.prompt, track.prompt)
    assert.equal(catalog.promptEn, track.promptEn)
    assert.ok(Array.isArray(catalog.results))
    for (const result of catalog.results) {
      assert.equal(result.challengeId, catalog.challengeId)
      assert.equal(result.promptVersion, catalog.promptVersion)
      assert.equal(result.sha256.length, 64)
      assert.ok(catalog.batches.some(batch => batch.id === result.batchId))
    }
  }
})

test('the render track ships one reference image that is only an input', () => {
  const catalog = readCatalog('cat-render-catalog.json')
  assert.ok(catalog.referenceImage?.startsWith('/benchmarks/cat-render/'))
  const image = readFileSync('docs/public' + catalog.referenceImage)
  assert.equal(createHash('sha256').update(image).digest('hex'), catalog.referenceImageSha256)
  assert.equal(image.toString('ascii', 1, 4), 'PNG')
  const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
  assert.match(gallery, /catalog\.referenceImage/)
  for (const track of CAT_TRACKS.filter(entry => !entry.multimodal)) {
    assert.equal(readCatalog(`${track.id}-catalog.json`).referenceImage, undefined)
  }
})

test('every cat track has its own page wired to its catalog and preview policy', () => {
  for (const track of CAT_TRACKS) {
    const page = `docs/benchmarks/${track.id}/index.md`
    assert.ok(existsSync(page), `${track.id}: missing page`)
    const source = readFileSync(page, 'utf8')
    assert.match(source, new RegExp(`import catalog from '\\.\\./\\.\\./\\.vitepress/theme/${track.id}-catalog\\.json'`))
    assert.match(source, /:dataset="catalog"/)
    if (track.cards === 'cover') assert.match(source, /cards="cover"/)
    if (track.audio) assert.match(source, /\saudio\s*\/>/)
  }
})

test('gallery offers the pending empty state with the prompt still copyable', () => {
  const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
  assert.match(gallery, /待收录首个作品/)
  assert.match(gallery, /v-else-if="hasResults"/)
  assert.match(gallery, /catalog\.promptEn/)
  assert.match(gallery, /点击画面或播放按钮解锁作品声音/)
  assert.match(gallery, /setArtworkAudioActive\(true\)/)
  assert.match(gallery, /setArtworkAudioActive\(false\)/)
})

test('preview sandbox keeps the page offline and leaves media synthesis to Web Audio', () => {
  const policy = previewDocument('<html><head></head><body></body></html>')
  assert.match(policy, /default-src 'none'/)
  assert.match(policy, /connect-src 'none'/)
  assert.doesNotMatch(policy, /media-src/)
  const component = readFileSync('docs/.vitepress/theme/components/PelicanPreview.vue', 'utf8')
  assert.match(component, /sandbox="allow-scripts"/)
  assert.doesNotMatch(component, /allow-same-origin/)
})

test('cat 2D accepts any self-contained document while the recorded 2D track still requires SVG', async () => {
  const url = `data:text/html,${encodeURIComponent('<!doctype html><html><body><canvas></canvas></body></html>')}`
  await assert.doesNotReject(fetchOriginal(url, { kind: 'html' }))
  await assert.rejects(fetchOriginal(url))
})
