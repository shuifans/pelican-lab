<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { fetchOriginal, previewDocument, PREVIEW_ESCAPE_MESSAGE, PREVIEW_RENDER_ERROR_MESSAGE } from '../pelican.mjs'
import { FULLSCREEN_FALLBACK, FULLSCREEN_NATIVE, FULLSCREEN_OFF, fullscreenEmission, isCancelledEnter, resolveFullscreenState } from '../previewFullscreen.mjs'

const props = defineProps<{ source: string; title: string; fit?: boolean; passive?: boolean; poster?: string; kind?: 'svg' | 'webgl' | 'html'; viewport?: { width: number; height: number } }>()
const emit = defineEmits<{ ready: []; error: []; fullscreenchange: [active: boolean] }>()
const host = ref<HTMLElement>()
const frame = ref<HTMLIFrameElement>()
const srcdoc = ref('')
const loading = ref(true)
const failed = ref(false)
const failureMessage = ref('预览未能加载')
const size = ref({ width: 0, height: 0 })
// 3D 全屏保留设计视口，避免切换时扩大绘图缓冲区并重建渲染资源。
const immersive = ref(false)
const nativeFullscreen = ref(false)
const fallbackFullscreen = ref(false)
const hintVisible = ref(false)
const coarsePointer = ref(false)
const HINT_MS = 2500
const fixedViewport = computed(() => props.kind === 'webgl' || !(props.fit || immersive.value))
const frameStyle = computed(() => {
  const viewport = props.viewport || { width: 1280, height: 800 }
  const scale = Math.min(size.value.width / viewport.width, size.value.height / viewport.height)
  return { width: `${viewport.width}px`, height: `${viewport.height}px`, transform: `scale(${scale})`, left: `${(size.value.width - viewport.width * scale) / 2}px`, top: `${(size.value.height - viewport.height * scale) / 2}px` }
})
let resize: ResizeObserver | undefined
let request: AbortController | undefined
let timeout: ReturnType<typeof setTimeout> | undefined
let hintTimer: ReturnType<typeof setTimeout> | undefined
let pointerQuery: MediaQueryList | undefined
let generation = 0
let pendingToken = 0
let pendingEnter: number | undefined

async function load() {
  const current = ++generation
  ++pendingToken
  request?.abort()
  clearTimeout(timeout)
  request = new AbortController()
  srcdoc.value = ''
  loading.value = true
  failed.value = false
  failureMessage.value = '预览未能加载'
  const timeoutMs = props.kind === 'webgl' ? 30000 : 15000
  timeout = setTimeout(() => { request?.abort(); if (current === generation) fail() }, timeoutMs)
  try {
    const html = await fetchOriginal(withBase(props.source), { signal: request.signal, kind: props.kind })
    if (current === generation) srcdoc.value = previewDocument(html, { monitorRendering: !props.passive })
  } catch {
    if (current === generation) fail()
  }
}
function ready() { clearTimeout(timeout); loading.value = false; emit('ready') }
function fail(message = '预览未能加载') {
  clearTimeout(timeout)
  if (failed.value) return
  failureMessage.value = message
  failed.value = true
  loading.value = false
  srcdoc.value = ''
  emit('error')
}

function clearHint() { clearTimeout(hintTimer); hintVisible.value = false }
function showHint() { clearHint(); hintVisible.value = true; hintTimer = setTimeout(() => { hintVisible.value = false }, HINT_MS) }
function currentState() { return { immersive: immersive.value, native: nativeFullscreen.value, fallback: fallbackFullscreen.value } }
// 标记归并永远执行，只有 emit 会因为状态没变而跳过。
function applyState(next: { immersive: boolean; native: boolean; fallback: boolean }) {
  const previous = currentState()
  if (next.fallback !== previous.fallback) {
    fallbackFullscreen.value = next.fallback
    if (next.fallback) document.addEventListener('keydown', onEscape, true)
    else document.removeEventListener('keydown', onEscape, true)
  }
  nativeFullscreen.value = next.native
  immersive.value = next.immersive
  if (!next.immersive) clearHint()
  const emission = fullscreenEmission(previous, next)
  if (emission !== null) emit('fullscreenchange', emission)
}
// 原生全屏由浏览器自己响应 Esc，这里只负责把状态归并回来。
function onFullscreenChange() {
  const hostIsFullscreen = document.fullscreenElement === host.value
  // 挂起的进入已被取消（退出、卸载或换作品）：宿主即使短暂成为全屏元素也不认，立刻退出且不上报。
  if (hostIsFullscreen && isCancelledEnter(pendingEnter, pendingToken)) {
    void document.exitFullscreen().catch(() => {})
    return
  }
  if (!hostIsFullscreen && isCancelledEnter(pendingEnter, pendingToken)) pendingEnter = undefined
  applyState(resolveFullscreenState(currentState(), hostIsFullscreen))
}
// 兜底铺满时焦点停在 iframe 里时父文档收不到 keydown：父文档有焦点时走这里，iframe 有焦点时走 onMessage。
function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !fallbackFullscreen.value) return
  event.preventDefault()
  event.stopPropagation()
  exitFullscreen()
}
// 预览文档转发来的 Esc：只认兜底铺满期间、来自本 iframe 的那一类消息。
function onMessage(event: MessageEvent) {
  if (!frame.value || event.source !== frame.value.contentWindow || event.origin !== 'null') return
  if (event.data?.type === PREVIEW_RENDER_ERROR_MESSAGE && !props.passive) {
    fail(event.data.reason === 'graphics' ? '浏览器未能启动 3D 渲染。可尝试开启硬件加速后重试。' : '作品运行时出错，无法显示交互预览。')
    return
  }
  if (fallbackFullscreen.value && event.data?.type === PREVIEW_ESCAPE_MESSAGE) exitFullscreen()
}
function onPointerChange(event: MediaQueryListEvent) { coarsePointer.value = event.matches }
function enterFallback() { applyState(FULLSCREEN_FALLBACK) }
async function enterFullscreen() {
  if (immersive.value || props.passive || !host.value) return
  const element = host.value
  const token = ++pendingToken
  if (typeof element.requestFullscreen !== 'function') { enterFallback(); return }
  pendingEnter = token
  try {
    // 必须紧跟用户手势发起，这里之前不能有任何异步等待。
    await element.requestFullscreen()
    // 等待期间若已退出、卸载或换了作品：宿主仍成为全屏元素时立刻退出，且不再进入全屏。
    if (token !== pendingToken) {
      if (document.fullscreenElement === element) void document.exitFullscreen().catch(() => {})
      return
    }
    if (document.fullscreenElement === element) { showHint(); applyState(FULLSCREEN_NATIVE); return }
  } catch {
    if (token !== pendingToken) return
  } finally {
    // 令牌失效时保留标记：浏览器可能晚一步才派发「进入全屏」的 fullscreenchange。
    if (pendingEnter === token && token === pendingToken) pendingEnter = undefined
  }
  enterFallback()
}
function exitFullscreen() {
  clearHint()
  ++pendingToken
  if (host.value && document.fullscreenElement === host.value) void document.exitFullscreen().catch(() => {})
  applyState(FULLSCREEN_OFF)
}
function toggleFullscreen() { if (immersive.value) exitFullscreen(); else void enterFullscreen() }
defineExpose({ toggleFullscreen, enterFullscreen, exitFullscreen })

onMounted(() => {
  resize = new ResizeObserver(entries => { size.value = { width: entries[0].contentRect.width, height: entries[0].contentRect.height } })
  if (host.value) resize.observe(host.value)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  window.addEventListener('message', onMessage)
  if (typeof window.matchMedia === 'function') {
    pointerQuery = window.matchMedia('(hover: none) and (pointer: coarse)')
    coarsePointer.value = pointerQuery.matches
    pointerQuery.addEventListener?.('change', onPointerChange)
  }
  load()
})
watch(() => props.source, load)
onBeforeUnmount(() => {
  ++generation; ++pendingToken; request?.abort(); clearTimeout(timeout); resize?.disconnect()
  clearHint()
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  document.removeEventListener('keydown', onEscape, true)
  window.removeEventListener('message', onMessage)
  pointerQuery?.removeEventListener?.('change', onPointerChange)
  if (host.value && document.fullscreenElement === host.value) void document.exitFullscreen().catch(() => {})
})
</script>

<template>
  <div ref="host" class="pelican-preview" :class="{ 'fit-window': fit, 'is-fullscreen': immersive, 'is-fallback': fallbackFullscreen, 'fixed-viewport': fixedViewport }" :aria-busy="loading">
    <iframe v-if="srcdoc" ref="frame" :key="source" :srcdoc="srcdoc" :title="title" :tabindex="passive ? -1 : undefined" :aria-hidden="passive ? true : undefined" sandbox="allow-scripts" :allow="kind === 'webgl' ? 'fullscreen' : undefined" :allowfullscreen="kind === 'webgl' || undefined" referrerpolicy="no-referrer" :style="fixedViewport ? frameStyle : undefined" @load="ready" @error="fail()"></iframe>
    <div v-if="loading || failed" class="preview-message" :role="failed ? 'alert' : 'status'">
      <img v-if="poster" class="preview-poster" :src="withBase(poster)" alt="" />
      <div class="preview-message-text">
        <span>{{ failed ? failureMessage : '正在打开作品…' }}</span>
        <small v-if="poster">当前显示作品截图</small>
        <button v-if="failed" type="button" @click="load">重新尝试</button>
      </div>
    </div>
    <p v-if="nativeFullscreen && hintVisible && !coarsePointer" class="fullscreen-hint" role="status">按 Esc 退出全屏</p>
    <button v-if="fallbackFullscreen || nativeFullscreen" type="button" class="fullscreen-exit" @click="exitFullscreen">退出全屏</button>
  </div>
</template>

<style scoped>
.pelican-preview { position: relative; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; background: var(--coast-wash); }
iframe { position: absolute; display: block; width: 1280px; height: 800px; border: 0; transform-origin: top left; color-scheme: light; }
.fit-window { aspect-ratio: auto; height: min(68vh, 800px); min-height: 360px; }
.fit-window:not(.fixed-viewport) iframe { width: 100%; height: 100%; }
.pelican-preview.is-fullscreen { position: fixed; inset: 0; z-index: 1000; width: 100%; height: 100%; max-width: none; max-height: none; min-height: 0; aspect-ratio: auto; border-radius: 0; background: #000; }
.pelican-preview.is-fullscreen.is-fallback { width: 100vw; height: 100dvh; }
.pelican-preview.is-fullscreen:not(.fixed-viewport) iframe { inset: 0; width: 100%; height: 100%; transform: none; }
.fullscreen-hint, .fullscreen-exit { position: absolute; z-index: 2; top: 16px; right: 16px; display: inline-flex; align-items: center; justify-content: center; margin: 0; padding: 9px 15px; min-height: 40px; border-radius: 99px; background: var(--coast-ink); color: var(--coast-page); font-size: 13px; white-space: nowrap; box-shadow: var(--coast-shadow); }
.fullscreen-hint { pointer-events: none; right: 120px; }
.fullscreen-exit { border: 1px solid var(--coast-line); cursor: pointer; }
@media (max-width: 699px) { .fullscreen-hint, .fullscreen-exit { padding: 8px 13px; min-height: 44px; } }
.preview-message { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 14px; background: var(--coast-card); color: var(--coast-muted); font-size: 14px; }
.preview-poster { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.preview-message-text { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; max-width: calc(100% - 32px); padding: 12px 18px; border-radius: 12px; background: var(--coast-card); text-align: center; }
.preview-message button { padding: 8px 16px; border: 1px solid var(--coast-line); border-radius: 20px; cursor: pointer; color: var(--coast-accent); }
</style>
