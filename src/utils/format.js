/**
 * Render Genshin talent scaling strings like "Skill DMG|{param1:P}"
 * with the numeric values from `values` (paramList).
 *
 * Format codes seen in the data:
 *   P    -> percentage  (0.5 -> 50%)
 *   F0/F1/F2/F3 -> fixed decimals
 *   I    -> integer
 *   X    -> integer (approx)
 */
export function formatParam(template, values) {
  if (!template) return ''
  return template.replace(/\{param(\d+):?([A-Za-z0-9]*)\}/g, (_, idx, fmt) => {
    const value = values?.[Number(idx) - 1]
    if (value === undefined || value === null) return '—'
    switch (fmt) {
      case 'P':
      case 'p':
        return `${trimNum(value * 100)}%`
      case 'F0':
        return String(Math.round(value))
      case 'F1':
        return value.toFixed(1)
      case 'F2':
        return value.toFixed(2)
      case 'F3':
        return value.toFixed(3)
      case 'I':
      case 'X':
      case 'i':
      case 'x':
        return String(Math.round(value))
      default:
        return trimNum(value)
    }
  })
}

function trimNum(n) {
  return String(Math.round(n * 1000) / 1000)
}

export const ELEMENT_COLORS = {
  Pyro: '#ff5b5b',
  Hydro: '#4ba3ff',
  Anemo: '#47e5c1',
  Electro: '#b06bff',
  Dendro: '#82d944',
  Cryo: '#4fd8e8',
  Geo: '#f0c044',
}

export function stars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity)
}
