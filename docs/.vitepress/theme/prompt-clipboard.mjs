function escapeHtml(text) {
  return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

async function loadPng(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Reference image unavailable')
  const image = await response.blob()
  if (image.type !== 'image/png' || !image.size) throw new Error('Reference image must be PNG')
  return image
}

function asDataUrl(image) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(image)
  })
}

export function copyReferenceImage(url) {
  if (!globalThis.ClipboardItem || !navigator.clipboard?.write) throw new Error('Image clipboard unavailable')
  const image = loadPng(url)
  void image.catch(() => {}) // The browser may reject before it consumes the representation.
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
}

export async function copyBenchmarkPrompt(text, referenceUrl) {
  if (!referenceUrl) {
    await navigator.clipboard.writeText(text)
    return 'text'
  }

  try {
    if (!globalThis.ClipboardItem || !navigator.clipboard?.write) throw new Error('Rich clipboard unavailable')
    const image = loadPng(referenceUrl)
    const html = image.then(asDataUrl).then(dataUrl => new Blob([
      '<p>' + escapeHtml(text).replace(/\r?\n/g, '<br>') + '</p>' +
      '<p><img alt="参考图" src="' + dataUrl + '"></p>',
    ], { type: 'text/html' }))

    void html.catch(() => {}) // Also handle an early clipboard rejection.

    // One item with several representations. Call write within the click
    // gesture; Safari can reject if the image is awaited before calling it.
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': html,
      'text/plain': new Blob([text], { type: 'text/plain' }),
      'image/png': image,
    })])
    return 'rich'
  } catch {
    await navigator.clipboard.writeText(text + '\n\n参考图 / Reference image: ' + referenceUrl)
    return 'link'
  }
}
