import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PREVIEW_ESCAPE_MESSAGE, PREVIEW_RENDER_ERROR_MESSAGE, previewDocument } from '../docs/.vitepress/theme/pelican.mjs'
import { FULLSCREEN_FALLBACK, FULLSCREEN_NATIVE, FULLSCREEN_OFF, fullscreenEmission, isCancelledEnter, resolveFullscreenState } from '../docs/.vitepress/theme/previewFullscreen.mjs'

const preview = readFileSync('docs/.vitepress/theme/components/PelicanPreview.vue', 'utf8')
const gallery = readFileSync('docs/.vitepress/theme/components/PelicanGallery.vue', 'utf8')
const previewScript = preview.slice(0, preview.indexOf('</script>'))
const previewUnmount = previewScript.slice(previewScript.indexOf('onBeforeUnmount'))
const galleryUnmount = gallery.slice(gallery.indexOf('onBeforeUnmount'))
const cardUsage = gallery.slice(gallery.indexOf('class="card-preview"'), gallery.indexOf('</article>'))
const toolbar = gallery.slice(gallery.indexOf('class="detail-toolbar"'), gallery.indexOf('class="detail-info"'))

// 断言只看真实代码：先剥掉注释，避免「断言到注释」或被注释里的词误伤。
const stripComments = source => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
// 取出一个函数的真实函数体，限定断言范围。
const body = (source, signature) => {
  const start = source.indexOf(signature)
  assert.ok(start >= 0, `缺少 ${signature}`)
  const end = source.indexOf('\n}\n', start)
  assert.ok(end > start, `无法定位 ${signature} 的函数体结尾`)
  return stripComments(source.slice(start, end))
}

test('预览沙箱与 iframe 权限不变，切换全屏不重建 iframe', () => {
  assert.match(preview, /sandbox="allow-scripts"/)
  assert.doesNotMatch(preview, /allow-same-origin|v-html/)
  assert.match(preview, /:allow="kind === 'webgl' \? 'fullscreen' : undefined"/)
  assert.match(preview, /:allowfullscreen="kind === 'webgl' \|\| undefined"/)
  assert.match(preview, /<iframe v-if="srcdoc" ref="frame" :key="source"/)
  assert.match(preview, /:style="fixedViewport \? frameStyle : undefined"/)
})

test('普通作品全屏铺满；WebGL 保持固定绘图视口', () => {
  assert.match(preview, /\.pelican-preview\.is-fullscreen \{[^}]*position: fixed; inset: 0;[^}]*aspect-ratio: auto;[^}]*background: #000;/)
  assert.match(preview, /\.pelican-preview\.is-fullscreen\.is-fallback \{ width: 100vw; height: 100dvh; \}/)
  assert.match(preview, /\.pelican-preview\.is-fullscreen:not\(\.fixed-viewport\) iframe \{ inset: 0; width: 100%; height: 100%; transform: none; \}/)
  assert.match(previewScript, /props\.kind === 'webgl' \|\| !\(props\.fit \|\| immersive\.value\)/)
  assert.match(gallery, /\.detail-stage :deep\(\.pelican-preview\.is-fullscreen\) \{ max-height: none; \}/)
})

test('预览对外暴露全屏接口并回传状态', () => {
  assert.match(previewScript, /defineExpose\(\{ toggleFullscreen, enterFullscreen, exitFullscreen \}\)/)
  assert.match(previewScript, /const emit = defineEmits<\{ ready: \[\]; error: \[\]; fullscreenchange: \[active: boolean\] \}>\(\)/)
  assert.match(previewScript, /const HINT_MS = 2500/)
  assert.match(previewScript, /if \(immersive\.value \|\| props\.passive \|\| !host\.value\) return/)
  assert.doesNotMatch(cardUsage, /fullscreen|全屏/)
})

test('requestFullscreen 紧跟用户手势，挂起期间被取消时立刻退出原生全屏', () => {
  const enter = body(previewScript, 'async function enterFullscreen(')
  const call = enter.indexOf('await element.requestFullscreen()')
  assert.ok(call > 0, '缺少 requestFullscreen 调用')
  assert.doesNotMatch(enter.slice(0, call), /\bawait\b/, 'requestFullscreen 之前不得有 await')
  assert.match(enter, /const token = \+\+pendingToken/)
  assert.match(enter, /if \(typeof element\.requestFullscreen !== 'function'\) \{ enterFallback\(\); return \}/)
  assert.match(enter, /pendingEnter = token/)
  assert.match(enter, /if \(token !== pendingToken\) \{\s*if \(document\.fullscreenElement === element\) void document\.exitFullscreen\(\)\.catch\(\(\) => \{\}\)\s*return\s*\}/)
  assert.match(enter, /catch \{\s*if \(token !== pendingToken\) return\s*\}/)
  // 令牌失效时保留标记，交给 fullscreenchange 的闸门处理浏览器晚到的进入事件。
  assert.match(enter, /if \(pendingEnter === token && token === pendingToken\) pendingEnter = undefined/)
  assert.match(body(previewScript, 'function exitFullscreen('), /\+\+pendingToken/)
  assert.match(body(previewScript, 'async function load('), /\+\+pendingToken/)
  assert.match(previewUnmount, /\+\+pendingToken/)
})

test('状态归并永远执行，退出路径摘掉捕获阶段的 keydown 监听', () => {
  const apply = body(previewScript, 'function applyState(')
  assert.match(apply, /if \(next\.fallback !== previous\.fallback\) \{/)
  assert.match(apply, /document\.addEventListener\('keydown', onEscape, true\)/)
  assert.match(apply, /document\.removeEventListener\('keydown', onEscape, true\)/)
  assert.match(apply, /nativeFullscreen\.value = next\.native/)
  assert.match(apply, /immersive\.value = next\.immersive/)
  assert.match(apply, /const emission = fullscreenEmission\(previous, next\)/)
  assert.match(apply, /if \(emission !== null\) emit\('fullscreenchange', emission\)/)
  const exit = body(previewScript, 'function exitFullscreen(')
  assert.match(exit, /document\.exitFullscreen\(\)/)
  assert.match(exit, /applyState\(FULLSCREEN_OFF\)/)
  // fullscreenchange 常规路径不再有会跳过归并的早退；唯一的早退只服务于「已取消的进入」。
  const change = body(previewScript, 'function onFullscreenChange(')
  assert.match(change, /const hostIsFullscreen = document\.fullscreenElement === host\.value/)
  assert.match(change, /if \(hostIsFullscreen && isCancelledEnter\(pendingEnter, pendingToken\)\) \{\s*void document\.exitFullscreen\(\)\.catch\(\(\) => \{\}\)\s*return\s*\}/)
  assert.match(change, /if \(!hostIsFullscreen && isCancelledEnter\(pendingEnter, pendingToken\)\) pendingEnter = undefined/)
  assert.match(change, /applyState\(resolveFullscreenState\(currentState\(\), hostIsFullscreen\)\)/)
  assert.equal((change.match(/return/g) || []).length, 1, 'fullscreenchange 只允许「已取消的进入」这一处早退')
})

test('只接受兜底铺满期间、来自本 iframe 的 Esc 转发消息', () => {
  const message = body(previewScript, 'function onMessage(')
  assert.match(message, /event\.source !== frame\.value\.contentWindow \|\| event\.origin !== 'null'/)
  assert.match(message, /if \(fallbackFullscreen\.value && event\.data\?\.type === PREVIEW_ESCAPE_MESSAGE\) exitFullscreen\(\)/)
  assert.match(message, /exitFullscreen\(\)/)
  assert.match(previewScript, /window\.addEventListener\('message', onMessage\)/)
  assert.match(previewUnmount, /window\.removeEventListener\('message', onMessage\)/)
  // 父文档有焦点时仍然靠捕获阶段监听。
  const escape = body(previewScript, 'function onEscape(')
  assert.match(escape, /if \(event\.key !== 'Escape' \|\| !fallbackFullscreen\.value\) return/)
  assert.match(escape, /event\.preventDefault\(\)/)
  assert.match(escape, /exitFullscreen\(\)/)
})

test('原生和兜底全屏均有退出按钮；触屏不显示 Esc 提示', () => {
  assert.match(previewScript, /pointerQuery = window\.matchMedia\('\(hover: none\) and \(pointer: coarse\)'\)/)
  assert.match(previewScript, /coarsePointer\.value = pointerQuery\.matches/)
  assert.match(previewScript, /pointerQuery\.addEventListener\?\.\('change', onPointerChange\)/)
  assert.match(previewUnmount, /pointerQuery\?\.removeEventListener\?\.\('change', onPointerChange\)/)
  assert.match(preview, /<p v-if="nativeFullscreen && hintVisible && !coarsePointer" class="fullscreen-hint" role="status">按 Esc 退出全屏<\/p>/)
  assert.match(preview, /<button v-if="fallbackFullscreen \|\| nativeFullscreen" type="button" class="fullscreen-exit" @click="exitFullscreen">退出全屏<\/button>/)
  assert.match(preview, /\.fullscreen-hint \{ pointer-events: none;/)
  assert.match(preview, /@media \(max-width: 699px\) \{ \.fullscreen-hint, \.fullscreen-exit \{ padding: 8px 13px; min-height: 44px; \} \}/)
})

test('预览卸载时退出全屏并移除全部监听', () => {
  assert.match(previewUnmount, /document\.removeEventListener\('fullscreenchange', onFullscreenChange\)/)
  assert.match(previewUnmount, /document\.removeEventListener\('keydown', onEscape, true\)/)
  assert.match(previewUnmount, /window\.removeEventListener\('message', onMessage\)/)
  assert.match(previewUnmount, /clearHint\(\)/)
  assert.match(previewUnmount, /document\.exitFullscreen\(\)/)
})

test('弹窗在全屏或铺满期间只退出全屏，Esc 不连带关闭', () => {
  const onCancel = body(gallery, 'function onCancel(')
  assert.match(onCancel, /if \(!fullscreenActive\.value && Date\.now\(\) >= cancelGuardUntil\) return/)
  assert.match(onCancel, /event\.preventDefault\(\)/)
  assert.match(onCancel, /leaveFullscreen\(\)/)
  const reset = body(gallery, 'function resetFullscreen(')
  assert.match(reset, /if \(!fullscreenActive\.value\) return/)
  assert.match(reset, /cancelGuardUntil = Date\.now\(\) \+ 400/)
  assert.match(reset, /fullscreenActive\.value = false/)
  assert.match(reset, /fitWindow\.value = fitBeforeFullscreen/)
  const leave = body(gallery, 'function leaveFullscreen(')
  assert.match(leave, /preview\.value\?\.exitFullscreen\(\)/)
  assert.match(leave, /resetFullscreen\(\)/)
})

test('工具栏提供全屏开关，关闭、切换、隐藏页面与卸载都会退出全屏', () => {
  assert.match(gallery, /@cancel="onCancel"/)
  assert.match(gallery, /@fullscreenchange="onPreviewFullscreen"/)
  assert.match(toolbar, /:aria-pressed="fitWindow" :disabled="fullscreenActive"/)
  assert.match(toolbar, /ref="fullscreenButton" class="quiet-button" type="button" :aria-pressed="fullscreenActive" @click="toggleFullscreen">\{\{ fullscreenActive \? '退出全屏' : '全屏' \}\}/)
  assert.match(toolbar, /适应窗口/)
  const toggle = body(gallery, 'function toggleFullscreen(')
  assert.match(toggle, /fitBeforeFullscreen = fitWindow\.value/)
  assert.match(toggle, /preview\.value\?\.toggleFullscreen\(\)/)
  const onPreview = body(gallery, 'function onPreviewFullscreen(')
  assert.match(onPreview, /nextTick\(\(\) => fullscreenButton\.value\?\.focus\(\)\)/)
  assert.match(gallery, /function closeDetail\(\) \{ leaveFullscreen\(\); dialog\.value\?\.close\(\) \}/)
  assert.match(gallery, /function onClose\(\) \{\s*leaveFullscreen\(\)/)
  assert.match(gallery, /function stepDetail\(step: number\) \{[\s\S]*?leaveFullscreen\(\)\s*detail\.value = next/)
  assert.match(gallery, /watch\(pageVisible, visible => \{ if \(!visible\) leaveFullscreen\(\) \}\)/)
  assert.match(galleryUnmount, /leaveFullscreen\(\)/)
})

test('previewDocument 在 CSP 之后、作品脚本之前注入 Esc 桥接脚本，策略与原文尾部不变', () => {
  assert.equal(PREVIEW_ESCAPE_MESSAGE, 'pelican-preview-escape')
  const original = '<!doctype html><html><head><title>猫</title></head><body><script>window.__art = 1</script></body></html>'
  const preview = previewDocument(original)
  const csp = preview.indexOf('Content-Security-Policy')
  const bridgeStart = preview.indexOf('<script>addEventListener')
  const bridgeEnd = preview.indexOf('</script>', bridgeStart)
  const artwork = preview.indexOf('<script>window.__art = 1')
  assert.ok(csp >= 0 && bridgeStart > csp, 'CSP 必须先于桥接脚本')
  assert.ok(artwork > bridgeEnd, '桥接脚本必须先于作品脚本')
  assert.ok(preview.endsWith(original.slice(original.indexOf('<script>window.__art = 1'))), '原文尾部必须保持不变')
  assert.match(preview, /default-src 'none'; script-src 'unsafe-inline'/)
  assert.match(preview, /connect-src 'none'/)
  assert.match(preview, /frame-src 'none'/)
  assert.match(preview, /object-src 'none'/)
  assert.doesNotMatch(preview, /media-src/)
  // 没有 <head> 的文档同样先注入策略与桥接。
  const headless = previewDocument('<body><script>window.__art = 2</script></body>')
  assert.ok(headless.indexOf('Content-Security-Policy') < headless.indexOf('<script>addEventListener'))
  assert.ok(headless.indexOf('<script>addEventListener') < headless.indexOf('<script>window.__art = 2'))
})

test('注入的桥接脚本在捕获阶段只转发 Esc，不拦截作品自己的按键处理', () => {
  const preview = previewDocument('<html><head></head><body><script>window.__art = 1</script></body></html>')
  const start = preview.indexOf('<script>addEventListener')
  const source = preview.slice(start + '<script>'.length, preview.indexOf('</script>', start))
  const listeners = []
  const posted = []
  new Function('addEventListener', 'parent', source)(
    (type, handler, capture) => listeners.push({ type, handler, capture }),
    { postMessage: (data, origin) => posted.push({ data, origin }) },
  )
  assert.equal(listeners.length, 1)
  assert.deepEqual({ type: listeners[0].type, capture: listeners[0].capture }, { type: 'keydown', capture: true })

  const escape = { key: 'Escape', prevented: false, stopped: false, preventDefault() { this.prevented = true }, stopPropagation() { this.stopped = true } }
  listeners[0].handler(escape)
  assert.deepEqual(posted, [{ data: { type: 'pelican-preview-escape' }, origin: '*' }])
  assert.deepEqual({ prevented: escape.prevented, stopped: escape.stopped }, { prevented: false, stopped: false })

  const other = { key: 'a', prevented: false, stopped: false, preventDefault() { this.prevented = true }, stopPropagation() { this.stopped = true } }
  listeners[0].handler(other)
  assert.equal(posted.length, 1, '其他按键不转发')
  assert.deepEqual({ prevented: other.prevented, stopped: other.stopped }, { prevented: false, stopped: false })
})

test('fullscreenchange 归并：原生生效清兜底，原生结束全部归零，其他元素不动兜底', () => {
  const idle = { immersive: false, native: false, fallback: false }
  const fallback = { immersive: true, native: false, fallback: true }
  const native = { immersive: true, native: true, fallback: false }

  // 兜底期间宿主变成全屏元素：兜底标记必须清掉（连带摘掉捕获监听与常驻按钮）。
  assert.deepEqual(resolveFullscreenState(fallback, true), FULLSCREEN_NATIVE)
  // 兜底期间其他元素进出全屏：保持现状。
  assert.deepEqual(resolveFullscreenState(fallback, false), fallback)
  assert.deepEqual(resolveFullscreenState(idle, false), idle)
  // 原生结束：三个标记一起归零。
  assert.deepEqual(resolveFullscreenState(native, false), FULLSCREEN_OFF)
  // 兜底 → 原生 → 结束：不会留下兜底标记。
  const merged = resolveFullscreenState(fallback, true)
  assert.deepEqual(resolveFullscreenState(merged, false), FULLSCREEN_OFF)
  assert.deepEqual(FULLSCREEN_FALLBACK, { immersive: true, native: false, fallback: true })
})

test('只有 immersive 真的变化时才给出要 emit 的值', () => {
  assert.equal(fullscreenEmission({ immersive: false }, { immersive: true }), true)
  assert.equal(fullscreenEmission({ immersive: true }, { immersive: false }), false)
  assert.equal(fullscreenEmission({ immersive: true, native: false, fallback: true }, FULLSCREEN_NATIVE), null)
  assert.equal(fullscreenEmission({ immersive: false, native: false, fallback: false }, FULLSCREEN_OFF), null)
  assert.equal(fullscreenEmission(FULLSCREEN_NATIVE, FULLSCREEN_OFF), false)
})

test('挂起的进入是否已被取消：只看令牌是否被后继操作顶掉', () => {
  // 没有挂起的进入：任何 token 都不算取消。
  assert.equal(isCancelledEnter(undefined, 0), false)
  assert.equal(isCancelledEnter(undefined, 7), false)
  // 令牌仍是最新：进入有效。
  assert.equal(isCancelledEnter(3, 3), false)
  // 退出、卸载或换作品顶掉了令牌：进入作废。
  assert.equal(isCancelledEnter(3, 4), true)
  assert.equal(isCancelledEnter(1, 9), true)
})

test('详情预览监听真实的启动和 WebGL 故障，不放开沙箱或修改原文', () => {
  const original = '<html><head></head><body><canvas></canvas></body></html>'
  const monitored = previewDocument(original, { monitorRendering: true })
  assert.ok(!previewDocument(original).includes(PREVIEW_RENDER_ERROR_MESSAGE))
  assert.match(monitored, /webglcontextlost/)
  assert.match(monitored, /graphicsRequested && !graphicsAvailable/)
  assert.match(monitored, /connect-src 'none'/)
  assert.ok(monitored.endsWith('</head><body><canvas></canvas></body></html>'))
  assert.match(preview, /v-if="loading \|\| failed"/)
  assert.match(gallery, /:poster="detail.thumbnailPath"/)
})

test('预览注入画布尺寸自愈守卫：位于桥接之后、作品脚本之前，原文不变', () => {
  const original = '<!doctype html><html><head><title>猫</title></head><body><canvas></canvas><script>window.__art = 1</script></body></html>'
  const preview = previewDocument(original)
  const bridgeStart = preview.indexOf('<script>addEventListener')
  const guardStart = preview.indexOf('<script>(() => {')
  const artwork = preview.indexOf('<script>window.__art = 1')
  assert.ok(bridgeStart >= 0 && guardStart > bridgeStart && artwork > guardStart)
  assert.ok(preview.endsWith(original.slice(original.indexOf('<canvas>'))))
})

test('自愈守卫只在画布塌缩到极小缓冲但 CSS 尺寸正常时补发一次 resize', () => {
  const preview = previewDocument('<html><head></head><body><canvas></canvas></body></html>')
  const start = preview.indexOf('<script>(() => {')
  const source = preview.slice(start + '<script>'.length, preview.indexOf('</script>', start))

  function runGuard(canvases) {
    let resizeCount = 0
    let roCallback = null
    let roTarget = null
    const rafQueue = []
    const timers = []
    const listeners = {}
    const win = {
      dispatchEvent: event => {
        assert.equal(event.type, 'resize')
        resizeCount++
        for (const c of canvases) {
          if (c.onResize) c.onResize(c)
        }
        return true
      },
    }
    const flushRaf = () => {
      const jobs = rafQueue.splice(0)
      for (const job of jobs) job()
    }
    const flushTimers = () => {
      for (const fn of timers.splice(0)) fn()
      flushRaf()
    }
    class FakeEvent { constructor(type) { this.type = type } }
    new Function('window', 'document', 'addEventListener', 'ResizeObserver', 'requestAnimationFrame', 'Event', 'setTimeout', source)(
      win,
      { documentElement: { tagName: 'HTML' }, querySelectorAll: () => canvases },
      (type, fn) => { (listeners[type] ||= []).push(fn) },
      class { constructor(cb) { roCallback = cb } observe(target) { roTarget = target } },
      job => { rafQueue.push(job) },
      FakeEvent,
      fn => { timers.push(fn) },
    )
    return {
      get resizeCount() { return resizeCount },
      triggerRO() { assert.ok(roTarget, '必须观察根元素'); roCallback() },
      flushRaf,
      flushTimers,
    }
  }

  // 初始 clientWidth=0 时作品只监听 window.resize，把自己设成 1×1。
  const stuckCanvas = {
    width: 1, height: 1, clientWidth: 0, clientHeight: 0,
    onResize(c) { c.width = Math.max(1, Math.round(c.clientWidth * 1.5)); c.height = Math.max(1, Math.round(c.clientHeight * 1.5)) },
  }
  const guard = runGuard([stuckCanvas])
  // 仍在 0 尺寸布局阶段：不抢跑派发，避免又算回 1×1。
  guard.triggerRO()
  guard.flushRaf()
  assert.equal(guard.resizeCount, 0)
  assert.equal(stuckCanvas.width, 1)

  // 布局完成后 CSS 尺寸恢复但浏览器未再发 window.resize：守卫补发并恢复到 1920×1200。
  stuckCanvas.clientWidth = 1280
  stuckCanvas.clientHeight = 800
  guard.triggerRO()
  guard.flushRaf()
  assert.equal(guard.resizeCount, 1)
  assert.equal(stuckCanvas.width, 1920)
  assert.equal(stuckCanvas.height, 1200)

  // 恢复后再次观察与延时复查：幂等，不重复派发、不循环。
  guard.triggerRO()
  guard.flushRaf()
  guard.flushTimers()
  assert.equal(guard.resizeCount, 1)

  // 布局恢复时连 ResizeObserver 都没触发（极端合并）：有界延时复查兜底恢复。
  const silentCanvas = {
    width: 1, height: 1, clientWidth: 0, clientHeight: 0,
    onResize(c) { c.width = Math.max(1, Math.round(c.clientWidth * 1.5)); c.height = Math.max(1, Math.round(c.clientHeight * 1.5)) },
  }
  const silentGuard = runGuard([silentCanvas])
  silentCanvas.clientWidth = 1280
  silentCanvas.clientHeight = 800
  silentGuard.flushTimers()
  assert.equal(silentGuard.resizeCount, 1)
  assert.equal(silentCanvas.width, 1920)

  // 故意用低内部分辨率或 1×1 CSS 画布的作品不受影响。
  const fixedPixelArt = { width: 320, height: 240, clientWidth: 640, clientHeight: 480 }
  const tinyArt = { width: 1, height: 1, clientWidth: 2, clientHeight: 2 }
  const safeGuard = runGuard([fixedPixelArt, tinyArt])
  safeGuard.triggerRO()
  safeGuard.flushRaf()
  safeGuard.flushTimers()
  assert.equal(safeGuard.resizeCount, 0)
})
