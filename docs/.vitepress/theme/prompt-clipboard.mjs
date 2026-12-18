async function loadPng(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Reference image unavailable')
  const image = await response.blob()
  if (image.type !== 'image/png' || !image.size) throw new Error('Reference image must be PNG')
  return image
}

export function copyReferenceImage(url) {
  if (!globalThis.ClipboardItem || !navigator.clipboard?.write) throw new Error('Image clipboard unavailable')
  const image = loadPng(url)
  void image.catch(() => {}) // The browser may reject before it consumes the representation.
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
}
