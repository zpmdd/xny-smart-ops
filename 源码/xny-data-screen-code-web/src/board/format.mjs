import Big from 'big.js'

export function cleanLabel(text) {
  return String(text || '')
    .replace(/<sub>2<\/sub>/gi, '₂')
    .replace(/<[^>]*>/g, '')
}

export function displayUnit(unit) {
  return { kw: 'kW', mw: 'MW', kwh: 'kWh', kvar: 'kvar', hz: 'Hz', mpa: 'MPa' }[String(unit || '').toLowerCase()] || unit || ''
}

// Only change presentation. Retain the source number, unit and status for inspection.
export function reading(value, unit = '', decimals = 2, compact = false) {
  const raw = String(value == null ? '' : value).trim()
  const plain = unit && raw.endsWith(unit) ? raw.slice(0, -unit.length).trim() : raw.replace(/%$/, '').trim()
  const number = plain.replace(/^(?=[+-]?\d{1,3}(,\d{3})+(\.\d+)?$).+$/, (v) => v.replace(/,/g, '')).replace(/^\+/, '')
  const missing = !raw || ['—', '--', '-', 'null', 'undefined'].includes(raw)
  if (missing || !/^-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(number) || !Number.isFinite(Number(number))) {
    return { text: missing ? '—' : raw, title: missing ? '暂无读数' : raw, unit: '', valid: false }
  }
  let n = new Big(number)
  let u = /%$/.test(raw) ? '%' : unit
  const title = raw + (u && !raw.endsWith(u) ? ' ' + u : '')
  u = displayUnit(u)
  if (compact && u === '万kWh' && n.abs().lt(1) && !n.eq(0)) {
    n = n.times(10000)
    u = 'kWh'
    if (n.eq(n.round(0))) decimals = 0
  }
  const rounded = n.round(decimals, 1)
  const tiny = rounded.eq(0) && !n.eq(0)
  const [whole, part] = (tiny ? new Big(10).pow(-decimals) : rounded).toFixed(decimals).split('.')
  const sign = tiny ? (n.lt(0) ? '> −' : '< ') : ''
  const text = sign + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return { text, fraction: part ? '.' + part : '', title, unit: u, valid: true, value: rounded.toString(), tiny, decimals }
}

export function change(now, previous) {
  if (!previous?.valid || !now.valid || previous.unit !== now.unit || previous.tiny || now.tiny) return null
  const delta = new Big(now.value).minus(previous.value)
  if (delta.eq(0)) return null
  return {
    down: delta.lt(0),
    text:
      (delta.gt(0) ? '+' : '−') + delta.abs().toFixed(Math.max(now.decimals, previous.decimals)) + (now.unit === '%' ? ' 个百分点' : ''),
  }
}
export const projectRoute = (p) => (p.station ? p.path : { path: p.path, query: { id: p.id, projectName: p.projectName } })
export function locate({ x, y, rect, kind, width, height, bounds }) {
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
  const { left, right, top, bottom } = bounds
  const roomAbove = rect.top - top - 16,
    roomBelow = bottom - rect.bottom - 16
  let side, px, py
  if (kind === 'model' || Math.max(roomAbove, roomBelow) < height) {
    const toRight = right - rect.right >= width + 16 && (rect.left - left < width + 16 || x < (left + right) / 2)
    side = toRight ? 'right' : 'left'
    px = toRight ? rect.right + 16 : rect.left - width - 16
    py = y - height * 0.44
  } else {
    const below = roomBelow >= height && (roomAbove < height || y < (top + bottom) / 2)
    side = below ? 'below' : 'above'
    px = x - width / 2
    py = below ? rect.bottom + 16 : rect.top - height - 16
  }
  px = Math.round(clamp(px, left, right - width))
  py = Math.round(clamp(py, top, bottom - height))
  return {
    side,
    style: {
      left: px + 'px',
      top: py + 'px',
      '--arrow-x': clamp(x - px, 22, width - 22) + 'px',
      '--arrow-y': clamp(y - py, 22, height - 22) + 'px',
    },
  }
}
