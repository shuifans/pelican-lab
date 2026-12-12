import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { CAT_SIZE_LIMIT, scanCatWork } from '../scripts/check-cat-works.mjs'

const rules = html => scanCatWork(html).violations.map(violation => violation.rule)

const PURE_CODE = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>橘猫与毛线球</title>
<style>body { margin: 0; background: #f6f1e7; }</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#e8843c" /></svg>
<canvas id="stage" width="1280" height="800"></canvas>
<script>
  const context = document.getElementById('stage').getContext('2d')
  const audio = new AudioContext()
  const osc = audio.createOscillator()
  osc.type = 'triangle'
  osc.frequency.value = 440
  osc.connect(audio.destination)
  osc.start()
  function frame(time) {
    context.clearRect(0, 0, 1280, 800)
    context.fillStyle = '#e8843c'
    context.beginPath()
    context.arc(640 + Math.sin(time / 400) * 200, 400, 60, 0, Math.PI * 2)
    context.fill()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
</script>
</body>
</html>`

test('a pure-code single file with Web Audio synthesis passes without findings', () => {
  const { violations, warnings } = scanCatWork(PURE_CODE)
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings, [])
})

test('embedded media, image data URIs and network calls are blocked', () => {
  assert.deepEqual(rules('<html><body><video src="cat.mp4"></video></body></html>'), ['media-tag'])
  assert.deepEqual(rules('<html><body><audio controls></audio></body></html>'), ['media-tag'])
  assert.deepEqual(rules('<html><body><img src="data:video/mp4;base64,AAA"></body></html>'), ['data-media'])
  assert.deepEqual(rules('<html><body><img src="data:audio/wav;base64,AAA"></body></html>'), ['data-media'])
  for (const type of ['png', 'jpeg', 'webp', 'gif', 'avif', 'bmp']) {
    assert.deepEqual(rules(`<html><body><img src="data:image/${type};base64,AAA"></body></html>`), ['data-image'])
  }
  assert.deepEqual(rules('<html><script>fetch("/cat")</script></html>'), ['fetch'])
  assert.deepEqual(rules('<html><script>const x = new XMLHttpRequest()</script></html>'), ['xhr'])
  assert.deepEqual(rules('<html><script>new WebSocket("wss://example.com")</script></html>'), ['websocket'])
})

test('pixel smuggling only asks for a human look', () => {
  const { violations, warnings } = scanCatWork(`<html><script>const px = "${'A'.repeat(2400)}"; const bin = atob(px)</script></html>`)
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings.map(warning => warning.rule), ['base64-blob', 'atob'])
})

test('inline SVG is code the model wrote, so it only asks for a human look', () => {
  const { violations, warnings } = scanCatWork('<html><head><link rel="icon" href="data:image/svg+xml,%3Csvg%3E%3C/svg%3E"></head></html>')
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings.map(warning => warning.rule), ['svg-data-uri'])
})

test('external resources are blocked while plain URL text only asks for review', () => {
  assert.deepEqual(rules('<html><head><script src="https://cdn.example.com/three.js"></script></head></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><head><link rel="stylesheet" href="http://cdn.example.com/a.css"></head></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><style>body { background: url(https://cdn.example.com/a.png); }</style></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><style>@import "https://cdn.example.com/a.css";</style></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><script>import("https://cdn.example.com/a.js")</script></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><script>import scene from "https://cdn.example.com/a.js"</script></html>'), ['external-resource'])
  assert.deepEqual(rules('<html><script>new Worker("https://cdn.example.com/a.js")</script></html>'), ['external-resource'])

  const { violations, warnings } = scanCatWork('<html><body><!-- 参考 https://example.com/docs --></body></html>')
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings.map(warning => warning.rule), ['url-text'])
})

test('SVG and XHTML namespaces are markup, not external requests', () => {
  const { violations, warnings } = scanCatWork('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"></svg>')
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings, [])
})

test('a file above the size limit only warns for manual review', () => {
  const html = `<html><body>${'<!-- padding -->'.repeat(20000)}</body></html>`
  assert.ok(Buffer.byteLength(html) > CAT_SIZE_LIMIT)
  const { violations, warnings } = scanCatWork(html)
  assert.deepEqual(violations, [])
  assert.deepEqual(warnings.map(warning => warning.rule), ['size'])
})

test('the repository catalog scan runs clean for the published tracks', () => {
  const output = execFileSync('node', ['scripts/check-cat-works.mjs'], { encoding: 'utf8' })
  assert.match(output, /橘猫赛道静态体检通过：7 个赛道/)
})
