import { COLS, ROW } from '@/app/_shared/sections/content'

function edges(trackList) {
  const sizes = trackList
    .split(' ')
    .map(parseFloat)
    .filter((n) => !Number.isNaN(n))
  const out = [0]
  for (const size of sizes) out.push(out[out.length - 1] + size)
  return out
}

// Reads the rendered tracks, so it stays right under the preview's zoom and
// when content has stretched some rows.
export function gridMetrics(grid) {
  const rect = grid.getBoundingClientRect()
  const cs = getComputedStyle(grid)
  const colEdges = edges(cs.gridTemplateColumns)
  const rowEdges = edges(cs.gridTemplateRows)
  const width = colEdges[colEdges.length - 1] || 1
  return { rect, ratio: rect.width / width, colEdges, rowEdges, colUnit: width / COLS }
}

export function toLocal(m, clientX, clientY) {
  return { x: (clientX - m.rect.left) / m.ratio, y: (clientY - m.rect.top) / m.ratio }
}

export function cellAt(edgeList, v, unit) {
  if (v <= 0) return 0
  const last = edgeList[edgeList.length - 1]
  if (v >= last) return edgeList.length - 1 + Math.floor((v - last) / unit)
  for (let i = 0; i < edgeList.length - 1; i++) if (v < edgeList[i + 1]) return i
  return edgeList.length - 1
}

export function nearestLine(edgeList, v, unit) {
  const last = edgeList[edgeList.length - 1]
  if (v > last) return edgeList.length - 1 + Math.round((v - last) / unit)
  let best = 0
  for (let i = 1; i < edgeList.length; i++) if (Math.abs(edgeList[i] - v) < Math.abs(edgeList[best] - v)) best = i
  return best
}

export function pointCell(m, clientX, clientY) {
  const p = toLocal(m, clientX, clientY)
  return {
    col: Math.max(0, Math.min(COLS - 1, cellAt(m.colEdges, p.x, m.colUnit))),
    row: Math.max(0, cellAt(m.rowEdges, p.y, ROW)),
    p,
  }
}

export function gridHeight(m) {
  return m.rowEdges[m.rowEdges.length - 1]
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
