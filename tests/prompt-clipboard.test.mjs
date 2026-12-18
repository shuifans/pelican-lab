import test from 'node:test'
import assert from 'node:assert/strict'
import { copyBenchmarkPrompt, copyReferenceImage } from '../docs/.vitepress/theme/prompt-clipboard.mjs'

const url = 'https://example.com/pelican-lab/benchmarks/cat-render/reference-v1.png'
const prompt = '画一只橘猫 <3 & yarn\n换行'
const png = { type: 'image/png', size: 8 }

function mockClipboard(t, { writeError = false, imageError = false, unsupported = false } = {}) {
  const writes = []
  const texts = []
  const fetches = []
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const originalFetch = globalThis.fetch
  globalThis.fetch = async requested => {
    fetches.push(requested)
    return { ok: !imageError, blob: async () => png }
  }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    clipboard: {
      ...(unsupported ? {} : { async write(items) {
        if (writeError) throw new Error('Denied')
        for (const item of items) {
          writes.push(Object.fromEntries(await Promise.all(Object.entries(item.types).map(async ([k, v]) => [k, await v]))))
        }
      } }),
      async writeText(text) { texts.push(text) },
    },
  } })
  globalThis.ClipboardItem = class { constructor(types) { this.types = types } }
  globalThis.FileReader = class {
    readAsDataURL(blob) {
      this.result = 'data:' + blob.type + ';base64,' + 'iVBORw0KGgo='
      this.onload()
    }
  }
  t.after(() => {
    Object.defineProperty(globalThis, 'navigator', originalNavigator)
    globalThis.fetch = originalFetch
    delete globalThis.ClipboardItem
    delete globalThis.FileReader
  })
  return { writes, texts, fetches }
}

test('prompt + original PNG are copied as a single item, with HTML and unaltered plain text', async t => {
  const { writes, texts, fetches } = mockClipboard(t)
  assert.equal(await copyBenchmarkPrompt(prompt, url), 'rich')
  assert.deepEqual(fetches, [url])
  assert.deepEqual(texts, [])
  assert.equal(writes.length, 1)
  const item = writes[0]
  assert.equal(await item['text/plain'].text(), prompt)
  assert.equal(await item['text/html'].text(), '<p>画一只橘猫 &lt;3 &amp; yarn<br>换行</p><p><img alt="参考图" src="data:image/png;base64,iVBORw0KGgo="></p>')
  assert.equal(item['image/png'], png)
})

for (const options of [{ writeError: true }, { imageError: true }, { unsupported: true }]) {
  test('fallback copies prompt and absolute link: ' + Object.keys(options)[0], async t => {
    const { writes, texts } = mockClipboard(t, options)
    assert.equal(await copyBenchmarkPrompt(prompt, url), 'link')
    assert.deepEqual(writes, [])
    assert.deepEqual(texts, [prompt + '\n\n参考图 / Reference image: ' + url])
  })
}

test('other benchmarks copy just the unchanged prompt', async t => {
  const { writes, texts, fetches } = mockClipboard(t)
  assert.equal(await copyBenchmarkPrompt(prompt), 'text')
  assert.deepEqual(texts, [prompt])
  assert.deepEqual(writes, [])
  assert.deepEqual(fetches, [])
})

test('image-only copy writes PNG and does not send text', async t => {
  const { writes, texts } = mockClipboard(t)
  await copyReferenceImage(url)
  assert.deepEqual(Object.keys(writes[0]), ['image/png'])
  assert.equal(writes[0]['image/png'], png)
  assert.deepEqual(texts, [])
})
