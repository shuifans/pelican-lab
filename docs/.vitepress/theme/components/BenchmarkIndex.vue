<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { BENCHMARKS, CAT_FEATURED, CAT_EXTRA, PELICAN_HISTORY, SERIES } from '../benchmark-registry.mjs'
import catalog2d from '../pelican-catalog.json'
import catalog3d from '../pelican-3d-catalog.json'
import cat2d from '../cat-2d-catalog.json'
import cat3d from '../cat-3d-catalog.json'
import catMotion from '../cat-motion-catalog.json'
import catGame from '../cat-game-catalog.json'
import catToybox from '../cat-toybox-catalog.json'
import catMusic from '../cat-music-catalog.json'
import catRender from '../cat-render-catalog.json'

const catalogs: Record<string, { results: any[] }> = {
  'pelican-2d': catalog2d,
  'pelican-3d': catalog3d,
  'cat-2d': cat2d,
  'cat-3d': cat3d,
  'cat-motion': catMotion,
  'cat-game': catGame,
  'cat-toybox': catToybox,
  'cat-music': catMusic,
  'cat-render': catRender,
}

const cards = computed(() => BENCHMARKS.map(benchmark => {
  const results = catalogs[benchmark.id]?.results ?? []
  const latest = results.reduce((current: any, result: any) =>
    !current || result.importedAt > current.importedAt ? result : current, null)
  return {
    ...benchmark,
    count: results.length,
    models: new Set(results.map((result: any) => result.modelId)).size,
    latest,
  }
}))
const catSeries = SERIES.find(series => series.id === 'cat')!
const byTrack = (tracks: typeof BENCHMARKS) => tracks.map(track => cards.value.find(card => card.id === track.id)!)
const featured = computed(() => byTrack(CAT_FEATURED))
const disclosures = computed(() => [
  { title: '更多橘猫', hint: '物理互动与音乐玩具', entries: byTrack(CAT_EXTRA) },
  { title: '鹈鹕骑车', hint: '历史测试 · 2D 与 3D', entries: byTrack(PELICAN_HISTORY) },
])
const totalResults = computed(() => cards.value.reduce((total, card) => total + card.count, 0))

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  if (!['model', 'effort', 'sort'].some(key => params.has(key))) return
  const target = new URL(withBase('/benchmarks/pelican-2d/'), window.location.origin)
  target.search = window.location.search
  target.hash = window.location.hash
  window.location.replace(target.href)
})
</script>

<template>
  <main class="benchmark-index" aria-labelledby="benchmark-title">
    <header class="index-heading">
      <p class="eyebrow">PELICAN LAB</p>
      <h1 id="benchmark-title">同一道题，看看模型怎么答。</h1>
      <p class="index-intro">每个测试集独立收录同一道提示词下的模型作品，保留原始 HTML，并按模型与 reasoning effort 展示。结果仅作观察，不代表模型综合能力排名。</p>
      <p class="index-meta">{{ BENCHMARKS.length }} 个测试集 <span>·</span> {{ totalResults }} 个已收录作品 <span>·</span> <a :href="withBase('/methodology/')">记录说明</a></p>
    </header>

    <section class="series" aria-labelledby="series-cat">
      <header class="series-heading">
        <p class="eyebrow">{{ catSeries.english }}</p>
        <h2 id="series-cat">{{ catSeries.title }}</h2>
        <p class="series-note">{{ catSeries.summary }}</p>
      </header>

      <div class="benchmark-grid">
        <article v-for="card in featured" :key="card.id" class="benchmark-card">
          <a class="card-link" :href="withBase(card.route)" :aria-label="`${card.title}：${card.count} 个作品`">
            <div class="card-visual" :class="{ 'is-empty': !card.count }">
              <img v-if="card.latest" :src="withBase(card.latest.thumbnailPath)" :alt="`${card.latest.modelLabel} · ${card.latest.reasoningEffort} 的作品截图`" width="1280" height="800" loading="eager" decoding="async" />
              <div v-else class="track-mark" :class="{ 'is-long': card.mark.length > 2 }" aria-hidden="true"><span>{{ card.mark }}</span><small>{{ card.markNote }}</small></div>
              <div class="card-chips"><span class="card-type">{{ card.type }}</span><span v-if="card.id === 'cat-2d' || card.id === 'cat-3d'" class="card-group">常跑</span></div>
            </div>
            <div class="card-body">
              <p class="card-kicker">{{ card.english }}</p>
              <h3>{{ card.title }}</h3>
              <p class="card-summary">{{ card.summary }}</p>
              <dl class="card-stats">
                <div><dt>作品</dt><dd>{{ card.count }}</dd></div>
                <div><dt>模型</dt><dd>{{ card.models }}</dd></div>
                <div><dt>状态</dt><dd>{{ card.status }}</dd></div>
              </dl>
              <span class="card-action">{{ card.count ? '查看作品' : '查看题目' }} <span class="vpi-arrow-right" aria-hidden="true"></span></span>
            </div>
          </a>
        </article>
      </div>
    </section>

    <section class="archive-links" aria-label="专项与历史测试">
      <details v-for="group in disclosures" :key="group.title">
        <summary><span>{{ group.title }}</span><small>{{ group.hint }}</small></summary>
        <ul>
          <li v-for="entry in group.entries" :key="entry.id">
            <a :href="withBase(entry.route)">{{ entry.title }} <small>{{ entry.count }} 个作品</small></a>
          </li>
        </ul>
      </details>
    </section>

    <footer class="index-footer">
      <p>同一条提示词，各自的想象力。</p>
      <p>作品按收录文件标注模型与 effort；同名档位不代表相同计算预算。原始 HTML 按字节保留并可下载。</p>
    </footer>
  </main>
</template>

<style scoped>
.benchmark-index { max-width: 1120px; margin: 0 auto; padding: 40px 32px 64px; color: var(--coast-ink); }
.eyebrow { margin: 0 0 14px; color: var(--coast-muted); font-size: 10px; letter-spacing: .18em; line-height: 1.6; }
h1 { margin: 0 0 18px; font-size: clamp(34px, 4.6vw, 54px); font-weight: 600; letter-spacing: .025em; line-height: 1.3; }
.index-intro { max-width: 720px; margin: 0; color: var(--coast-muted); font-size: 15px; line-height: 2; }
.index-meta { margin: 20px 0 0; color: var(--coast-muted); font-size: 12px; }
.index-meta span { padding: 0 7px; }
.index-meta a { color: var(--coast-accent); text-decoration: underline; text-underline-offset: 4px; }
.series { margin-top: 48px; }
.series-heading { display: grid; gap: 4px; margin-bottom: 20px; }
.series-heading .eyebrow { margin: 0; }
.series-heading h2 { margin: 0; font-size: 26px; font-weight: 600; letter-spacing: .02em; line-height: 1.4; }
.series-note { max-width: 720px; margin: 4px 0 0; color: var(--coast-muted); font-size: 13px; line-height: 1.9; }
.benchmark-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 20px; }
.benchmark-card { min-width: 0; grid-column: span 2; }
.benchmark-card:nth-child(-n+2) { grid-column: span 3; }
.card-link { display: flex; flex-direction: column; height: 100%; border: 1px solid var(--coast-line); border-radius: 16px; background: var(--coast-card); overflow: hidden; color: inherit; text-decoration: none; transition: border-color .18s, transform .18s; }
.card-link:hover { border-color: var(--coast-accent); transform: translateY(-2px); }
.card-link:focus-visible { outline: 3px solid var(--coast-focus); outline-offset: 4px; }
.card-visual { position: relative; aspect-ratio: 16 / 10; background: var(--coast-wash); overflow: hidden; }
.card-visual img { display: block; width: 100%; height: 100%; object-fit: contain; }
.card-chips { position: absolute; left: 14px; bottom: 14px; display: flex; gap: 6px; }
.card-type, .card-group { padding: 3px 10px; border-radius: 99px; border: 1px solid var(--coast-line); background: var(--coast-card); color: var(--coast-muted); font-size: 10px; letter-spacing: .04em; }
.card-group { color: var(--coast-accent); }
.track-mark { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; height: 100%; background: repeating-linear-gradient(0deg, transparent 0 31px, var(--coast-line) 31px 32px), repeating-linear-gradient(90deg, transparent 0 31px, var(--coast-line) 31px 32px), var(--coast-wash); color: var(--coast-accent); }
.track-mark span { font-size: clamp(46px, 7vw, 72px); font-weight: 600; letter-spacing: .06em; line-height: 1; }
.track-mark.is-long span { font-size: clamp(24px, 3.4vw, 36px); letter-spacing: .14em; }
.track-mark small { color: var(--coast-muted); font-size: 9px; letter-spacing: .18em; }
.card-body { display: flex; flex-direction: column; flex: 1; padding: 20px 20px 18px; }
.card-kicker { margin: 0 0 7px; color: var(--coast-muted); font-size: 9px; letter-spacing: .14em; }
.card-body h3 { margin: 0 0 10px; font-size: 24px; font-weight: 550; letter-spacing: .02em; line-height: 1.4; }
.card-summary { margin: 0; color: var(--coast-muted); font-size: 13px; line-height: 1.95; }
.card-stats { display: flex; flex-wrap: wrap; gap: 22px; margin: 18px 0 16px; padding: 14px 0 0; border-top: 1px solid var(--coast-line); }
.card-stats div { display: grid; gap: 2px; }
.card-stats dt { color: var(--coast-muted); font-size: 10px; }
.card-stats dd { margin: 0; font-size: 14px; font-weight: 550; }
.card-action { display: inline-flex; align-items: center; gap: 8px; margin-top: auto; color: var(--coast-accent); font-size: 12px; font-weight: 550; }
.archive-links { display: grid; gap: 12px; margin-top: 28px; }
.archive-links details { border: 1px solid var(--coast-line); border-radius: 12px; background: var(--coast-card); }
.archive-links summary { cursor: pointer; padding: 14px 16px; font-weight: 600; }
.archive-links summary small { margin-left: 12px; font-weight: 400; }
.archive-links small { color: var(--coast-muted); font-size: 12px; }
.archive-links ul { display: flex; gap: 8px 24px; flex-wrap: wrap; list-style: none; padding: 0 16px 14px; margin: 0; }
.archive-links a { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; color: var(--coast-accent); text-decoration: underline; text-underline-offset: 3px; }
.archive-links :is(summary, a):focus-visible { outline: 2px solid var(--coast-focus); outline-offset: 3px; }
.index-footer { display: flex; justify-content: space-between; gap: 24px; margin-top: 44px; padding-top: 22px; border-top: 1px solid var(--coast-line); color: var(--coast-muted); font-size: 12px; line-height: 1.9; }
.index-footer p { margin: 0; }
.index-footer p:first-child { color: var(--coast-ink); font-size: 14px; }
.index-footer p:last-child { text-align: right; }
.index-footer a { color: var(--coast-accent); text-decoration: underline; text-underline-offset: 4px; }
@media (max-width: 760px) {
  .benchmark-index { padding: 28px 20px 44px; }
  .benchmark-grid { grid-template-columns: 1fr; gap: 16px; }
  .benchmark-card, .benchmark-card:nth-child(-n+2) { grid-column: auto; }
  .index-intro { font-size: 14px; }
  .series { margin-top: 36px; }
  .series-heading h2 { font-size: 22px; }
  .index-footer { display: block; }
  .index-footer p:last-child { margin-top: 8px; text-align: left; }
}
@media (prefers-reduced-motion: reduce) { .card-link { transition: none; } .card-link:hover { transform: none; } }
</style>
