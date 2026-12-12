// 全屏状态归并的纯函数：组件与 node:test 共用，保证 fullscreenchange 的每个分支都有确定结果。
export const FULLSCREEN_OFF = Object.freeze({ immersive: false, native: false, fallback: false })
export const FULLSCREEN_NATIVE = Object.freeze({ immersive: true, native: true, fallback: false })
export const FULLSCREEN_FALLBACK = Object.freeze({ immersive: true, native: false, fallback: true })

/**
 * 归并一次 fullscreenchange：
 * - 宿主是全屏元素 → 原生全屏，必须清掉兜底标记（连带摘掉捕获 keydown 监听与常驻退出按钮）；
 * - 此前处于原生、现在不是 → 三个标记一起归零，避免兜底标记泄漏到非全屏状态；
 * - 其他元素进出全屏 → 保持现状，不打扰兜底铺满。
 */
export function resolveFullscreenState(current, hostIsFullscreenElement) {
  if (hostIsFullscreenElement) return FULLSCREEN_NATIVE
  if (current.native) return FULLSCREEN_OFF
  return current
}

/** 只在 immersive 真的变化时给出要 emit 的值；标记归并不受 emit 早退影响。 */
export function fullscreenEmission(previous, next) {
  return next.immersive === previous.immersive ? null : next.immersive
}

/** 挂起的进入请求是否已被取消：令牌被后继操作（退出、卸载、换作品）顶掉。 */
export function isCancelledEnter(pendingEnter, pendingToken) {
  return pendingEnter !== undefined && pendingEnter !== pendingToken
}
