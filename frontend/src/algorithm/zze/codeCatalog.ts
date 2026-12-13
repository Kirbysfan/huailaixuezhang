/**
 * 编码字典：校验四角编码是否属于《全编码体系》，并为读错的数字给出纠正候选
 *
 * 规则：
 * - i ∈ 1..7，(i,j,k) 必须是体系内真实存在的观测点
 * - l 为扩展位，当前恒 0；非 0 视为“扩展编码”，允许但给出提示
 * - 家长端 / 学校端各一套字典；本端查不到但另一端有时给出提示而非报错
 */
import { PARENT_CATALOG, SCHOOL_CATALOG } from './codeCatalog.data'
import type { FourCorner, StatsSide } from './types'
import { DIM_META } from './codec'

export interface CatalogPoint {
  k: number
  text: string
}
export interface CatalogIndicator {
  j: number
  name: string
  points: CatalogPoint[]
}
export interface CatalogDim {
  i: number
  name: string
  focus: string
  indicators: CatalogIndicator[]
}

export function catalogOf(side: StatsSide): CatalogDim[] {
  return side === 'family' ? PARENT_CATALOG : SCHOOL_CATALOG
}

function index(cat: CatalogDim[]): Map<string, { dim: CatalogDim; ind: CatalogIndicator; pt: CatalogPoint }> {
  const m = new Map<string, { dim: CatalogDim; ind: CatalogIndicator; pt: CatalogPoint }>()
  for (const dim of cat) {
    for (const ind of dim.indicators) {
      for (const pt of ind.points) m.set(`${dim.i}-${ind.j}-${pt.k}`, { dim, ind, pt })
    }
  }
  return m
}

const INDEX: Record<StatsSide, ReturnType<typeof index>> = {
  family: index(PARENT_CATALOG),
  school: index(SCHOOL_CATALOG),
}

export interface CodeLookup {
  dimName: string
  indicatorName: string
  pointText: string
}

/** 查 i-j-k 的名称；查不到返回 null */
export function lookupCode(side: StatsSide, c: Pick<FourCorner, 'i' | 'j' | 'k'>): CodeLookup | null {
  const hit = INDEX[side].get(`${c.i}-${c.j}-${c.k}`)
  if (!hit) return null
  // 维度名统一用七维全称（格物…体育、美育、劳育），与《使用说明书》《盖印技术标准》及页面其余位置一致；
  // 字典原文（体 / 美 / 劳）保持与《全编码体系规则》逐字一致，不改数据
  const full = DIM_META.find((d) => d.i === hit.dim.i)?.name || hit.dim.name
  return { dimName: full, indicatorName: hit.ind.name, pointText: hit.pt.text }
}

/** 数字识别中常见的混淆对（手写 / 拍照） */
const CONFUSABLE: Record<number, number[]> = {
  0: [6, 8, 9],
  1: [7, 4],
  2: [7, 3],
  3: [8, 5, 2],
  4: [9, 1],
  5: [6, 3],
  6: [5, 0, 8],
  7: [1, 2],
  8: [3, 0, 6, 9],
  9: [4, 8, 0],
}

export interface CodeCheck {
  /** 是否为体系内合法编码 */
  valid: boolean
  /** 合法时的名称 */
  info: CodeLookup | null
  /** 本端不合法但另一端存在 */
  existsInOtherSide: boolean
  /** 不合法时的纠正候选（只改 1 位且为易混数字的合法编码） */
  suggestions: (FourCorner & { info: CodeLookup; changed: 'i' | 'j' | 'k' })[]
  issues: string[]
}

export function checkCode(side: StatsSide, c: FourCorner): CodeCheck {
  const issues: string[] = []
  const info = lookupCode(side, c)
  const other: StatsSide = side === 'family' ? 'school' : 'family'
  const existsInOtherSide = !info && !!lookupCode(other, c)
  if (!(c.i >= 1 && c.i <= 7)) issues.push(`一级维度 i=${c.i} 超出 1–7`)
  if (!(c.l >= 0 && c.l <= 9)) issues.push(`扩展位 l=${c.l} 超出 0–9`)
  if (c.l !== 0) issues.push(`扩展位 l=${c.l}（当前体系扩展位均为 0，请确认）`)

  const suggestions: CodeCheck['suggestions'] = []
  if (!info) {
    issues.push(
      existsInOtherSide
        ? `编码 ${c.i}-${c.j}-${c.k} 属于${side === 'family' ? '学校' : '家庭'}端体系，不在本端`
        : `编码 ${c.i}-${c.j}-${c.k} 不在编码体系内`,
    )
    for (const pos of ['i', 'j', 'k'] as const) {
      for (const alt of CONFUSABLE[c[pos]] || []) {
        const cand = { ...c, [pos]: alt }
        const hit = lookupCode(side, cand)
        if (hit) suggestions.push({ ...cand, info: hit, changed: pos })
      }
    }
  }
  return { valid: !!info && c.i >= 1 && c.i <= 7, info, existsInOtherSide, suggestions, issues }
}
