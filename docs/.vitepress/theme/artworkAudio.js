export const ARTWORK_AUDIO_EVENT = 'pelican-lab:artwork-audio'

// A running artwork that brings its own sound takes over the site music until it closes.
export function setArtworkAudioActive(active) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(ARTWORK_AUDIO_EVENT, { detail: { active } }))
}
