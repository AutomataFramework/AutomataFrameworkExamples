import './caption.css'

function makeChip(place: string) {
  const chip = document.createElement('span')
  chip.className = `chip caption ${place}`
  const label = document.createElement('span')
  const value = document.createElement('b')
  chip.append(label, value)
  return { chip, label, value }
}

// HUD values are normally read verbatim from the save. Translate these in the picture
// instead, so a language change never alters the game. The shell replaces the HUD on resume.
export function caption(place: 'goal' | 'map' | 'speaker') {
  let parts: ReturnType<typeof makeChip>
  return (title: string, words: string) => {
    parts ??= makeChip(place)
    const { chip, label, value } = parts
    if (!chip.isConnected) {
      const slot = place === 'speaker' ? '.hud' : '.hud .slot.top-left'
      document.querySelector(slot)?.append(chip)
    }
    if (label.textContent !== title) label.textContent = title
    if (value.textContent !== words) value.textContent = words
  }
}
