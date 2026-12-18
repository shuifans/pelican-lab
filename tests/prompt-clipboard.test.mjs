import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { copyReferenceImage } from '../docs/.vitepress/theme/prompt-clipboard.mjs'

const url = 'https://example.com/pelican-lab/benchmarks/cat-render/reference-v1.png'
const png = new Blob(['sample PNG'], { type: 'image/png' })

function mockClipboard(t, response) {
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const item = Object.getOwnPropertyDescriptor(globalThis, 'ClipboardItem')
  const originalFetch = globalThis.fetch
  const requests = []
  const writes = []
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    clipboard: { async write(items) {
      const value = items[0].types
      writes.push(Object.fromEntries(await Promise.all(Object.entries(value).map(async ([type, data]) => [type, await data]))))
    } },
  } })
  globalThis.ClipboardItem = class { constructor(types) { this.types = types } }
  globalThis.fetch = async requested => { requests.push(requested); return response }
  t.after(() => {
    Object.defineProperty(globalThis, 'navigator', nav)
    if (item) Object.defineProperty(globalThis, 'ClipboardItem', item)
    else delete globalThis.ClipboardItem
    globalThis.fetch = originalFetch
  })
  return { requests, writes }
}

test('reference copy writes only the benchmark PNG', async t => {
  const { requests, writes } = mockClipboard(t, { ok: true, blob: async () => png })
  await copyReferenceImage(url)
  assert.deepEqual(requests, [url])
  assert.deepEqual(writes, [{ 'image/png': png }])
})

test('image fetch failures must surface instead of reporting a copy', async t => {
  const { writes } = mockClipboard(t, { ok: false })
  await assert.rejects(copyReferenceImage(url), /unavailable/)
  assert.deepEqual(writes, [])
})

test('gallery uses a plain-text copy action and a distinct reference-image action', () => {
  const gallery = readFileSync(new URL('../docs/.vitepress/theme/components/PelicanGallery.vue', import.meta.url), 'utf8')
  assert.match(gallery, /await navigator\.clipboard\.writeText\(text\)/)
  assert.match(gallery, /await copyReferenceImage\(url\)/)
  assert.equal((gallery.match(/@click="copyPrompt"/g) ?? []).length, 3)
  assert.equal((gallery.match(/@click="copyImage"/g) ?? []).length, 2)
  assert.ok(gallery.includes('return copy(catalog.prompt, copyLabel)'))
  assert.doesNotMatch(gallery, /复制提示词＋参考图|已复制图文|提示词复制语言|promptLanguage/)
})
