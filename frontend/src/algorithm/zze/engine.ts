/**
 * ZZE 当量计算引擎（纯函数，不做任何 IO，可原样搬到后端）
 *
 * 输入：周期 T 内的 Count(C,T) 列表 + 参数
 * 输出：单类型当量 → 阶位内汇总 → 七维 → 显隐双轨 → ZE/XE/DE → ZZE，以及频次 P 与计算过程
 *
 * 公式（《ZZE 核心算法架构》第三部分 · 当量层 / 阶位层 / 轨道层 / 总汇层）：
 *   ZE^sum_C    = Z^cz · 1 · α_C · Count(C,T)
 *   ZEd2^sum_C  = Zd2^cz · 2 · α_C · Count
 *   ZEd3^sum_C  = Zd3^cz · 3 · α_C · Count
 *   ZEyd^sum_C  = Zyd^cz · 0 · α_C · Count          （引导章只计频次）
 *   ZEgj^sum_C  = Zgj^cz · 2 · α_C · Count          （1G 计 2ZE）
 *   XE(dn)^sum_M = X^cz · 倍数 · k1 · α_M · Count
 *   DE(dn)^sum_N = D^cz · 倍数 · k1 · k2 · α_N · Count
 *   ZE^total = Σ 五类；ZE = Σ_C ZE^total_C（XE、DE 同理）
 *   X_ex = i∈{1,2,5,6,7} 的知当量；Y_im = i∈{3,4} 的知当量；ZE = X_ex + Y_im
 *   ZZE = w1·ZE + w2·XE + w3·DE
 * 初值 Z^cz = X^cz = D^cz = 1（恒定）。
 */
import { DIM_META, EXPLICIT_DIMS, cornerKey } from './codec'
import { alphaForCode, alphaForM, alphaForN, defaultParams, mergeParams } from './params'
import { STAMP_TYPE_CODES, stampTypeDef } from './stampTypes'
import type {
  CountRow,
  DimResult,
  StampTypeCode,
  TrackResult,
  ZzeParams,
  ZzeResult,
} from './types'

/** 初值层：恒为 1 */
export const INIT_VALUE = 1

function zeroByType(): Record<StampTypeCode, number> {
  return STAMP_TYPE_CODES.reduce((acc, c) => {
    acc[c] = 0
    return acc
  }, {} as Record<StampTypeCode, number>)
}

/** 浮点修整：避免 0.1+0.2 这类尾数，保留 6 位 */
export function tidy(v: number): number {
  return Math.round(v * 1e6) / 1e6
}

function fmt(v: number): string {
  return String(tidy(v))
}

/** 单行当量：返回该 C 在周期内的当量与公式文本 */
export function rowEquivalent(row: CountRow, p: ZzeParams): { value: number; formula: string } {
  const def = stampTypeDef(row.stampType)
  const mul = def.multiplier
  if (def.cls === 'Z') {
    const a = alphaForCode(p, row)
    const value = INIT_VALUE * mul * a * row.count
    return {
      value,
      formula: `ZE${row.stampType === 'Z' ? '' : row.stampType.slice(1)}^sum(${cornerKey(row)}) = ${INIT_VALUE}·${mul}·α(${fmt(a)})·Count(${row.count}) = ${fmt(value)}`,
    }
  }
  if (def.cls === 'X') {
    const a = alphaForM(p, row.m)
    const value = INIT_VALUE * mul * p.k1 * a * row.count
    return {
      value,
      formula: `${row.stampType.replace('X', 'XE')}^sum(M=${row.m}) = ${INIT_VALUE}·${mul}·k1(${p.k1})·α(${fmt(a)})·Count(${row.count}) = ${fmt(value)}`,
    }
  }
  const a = alphaForN(p, row.n)
  const value = INIT_VALUE * mul * p.k1 * p.k2 * a * row.count
  return {
    value,
    formula: `${row.stampType.replace('D', 'DE')}^sum(N=${row.n}) = ${INIT_VALUE}·${mul}·k1(${p.k1})·k2(${p.k2})·α(${fmt(a)})·Count(${row.count}) = ${fmt(value)}`,
  }
}

export interface ComputeOptions {
  params?: Partial<ZzeParams>
  /** 本周期已记录的进阶行章数（只展示，不计入） */
  promotionRecorded?: number
  /** 是否生成逐行计算过程（量大时可关） */
  withTrace?: boolean
}

export function computeZze(rows: CountRow[], opts: ComputeOptions = {}): ZzeResult {
  const params = mergeParams(defaultParams(), opts.params)
  const withTrace = opts.withTrace !== false
  const byType = zeroByType()
  const countByType = zeroByType()
  const trace: string[] = []

  const dims: DimResult[] = DIM_META.map((d) => ({
    i: d.i,
    short: d.short,
    name: d.name,
    track: d.track,
    value: 0,
    byType: {},
    count: 0,
  }))
  const explicit: TrackResult = { total: 0, byType: {} }
  const implicit: TrackResult = { total: 0, byType: {} }

  // 稳定顺序：章型表顺序 → i,j,k,l → m,n
  const order = new Map(STAMP_TYPE_CODES.map((c, idx) => [c, idx]))
  const sorted = [...rows]
    .filter((r) => r.count > 0)
    .sort(
      (a, b) =>
        (order.get(a.stampType)! - order.get(b.stampType)!) ||
        a.i - b.i || a.j - b.j || a.k - b.k || a.l - b.l || a.m - b.m || a.n - b.n,
    )

  if (withTrace) trace.push('【当量层】单类型当量 = 初值 · 倍数 · (跃迁倍数) · α · Count(C,T)')
  for (const row of sorted) {
    const def = stampTypeDef(row.stampType)
    const { value, formula } = rowEquivalent(row, params)
    byType[row.stampType] += value
    countByType[row.stampType] += row.count
    if (withTrace) trace.push(formula)
    if (def.cls === 'Z') {
      const dim = dims.find((d) => d.i === row.i)
      if (dim) {
        dim.value += value
        dim.count += row.count
        dim.byType[row.stampType] = (dim.byType[row.stampType] || 0) + value
        const track = EXPLICIT_DIMS.includes(row.i) ? explicit : implicit
        track.total += value
        track.byType[row.stampType] = (track.byType[row.stampType] || 0) + value
      }
    }
  }

  const ZE = byType.Z + byType.Zd2 + byType.Zd3 + byType.Zyd + byType.Zgj
  const XE = byType.X + byType.Xd2 + byType.Xd3
  const DE = byType.D + byType.Dd2 + byType.Dd3
  const ZZE = params.w1 * ZE + params.w2 * XE + params.w3 * DE

  if (withTrace) {
    trace.push('【阶位层】')
    trace.push(
      `ZE = ZE^sum(${fmt(byType.Z)}) + ZEd2^sum(${fmt(byType.Zd2)}) + ZEd3^sum(${fmt(byType.Zd3)}) + ZEyd^sum(${fmt(byType.Zyd)}) + ZEgj^sum(${fmt(byType.Zgj)}) = ${fmt(ZE)}`,
    )
    trace.push(`XE = XE^sum(${fmt(byType.X)}) + XEd2^sum(${fmt(byType.Xd2)}) + XEd3^sum(${fmt(byType.Xd3)}) = ${fmt(XE)}`)
    trace.push(`DE = DE^sum(${fmt(byType.D)}) + DEd2^sum(${fmt(byType.Dd2)}) + DEd3^sum(${fmt(byType.Dd3)}) = ${fmt(DE)}`)
    trace.push('【七维】')
    trace.push(dims.map((d) => `ZE^${d.short}=${fmt(d.value)}`).join('，'))
    trace.push('【轨道层】显隐双轨仅针对知当量')
    trace.push(
      `X_ex = 格+致+体+美+劳 = ${[1, 2, 5, 6, 7].map((i) => fmt(dims[i - 1].value)).join(' + ')} = ${fmt(explicit.total)}`,
    )
    trace.push(`Y_im = 诚+正 = ${fmt(dims[2].value)} + ${fmt(dims[3].value)} = ${fmt(implicit.total)}`)
    trace.push('【总汇层】')
    trace.push(
      `ZZE = w1(${params.w1})·ZE(${fmt(ZE)}) + w2(${params.w2})·XE(${fmt(XE)}) + w3(${params.w3})·DE(${fmt(DE)}) = ${fmt(ZZE)}`,
    )
  }

  const p = {
    excellent: countByType.Z,
    outstanding: countByType.Zd2,
    superb: countByType.Zd3,
    guide: countByType.Zyd,
    improve: countByType.Zgj,
    total: countByType.Z + countByType.Zd2 + countByType.Zd3 + countByType.Zyd + countByType.Zgj,
  }
  if (withTrace) {
    trace.push('【看见努力频次 P】')
    trace.push(
      `P = 优秀${p.excellent} + 突出${p.outstanding} + 卓越${p.superb} + 引导${p.guide} + 改进${p.improve} = ${p.total}`,
    )
  }

  // 进阶：每 threshold 枚知章进阶 1 枚行章（系统外奖励，不计入当量）
  // 按「知章枚数」计：二叠 2 枚、三叠 3 枚，引导章 / 改进章各 1 枚（见 stampTypes.pieces）
  const promotionBase = STAMP_TYPE_CODES.reduce(
    (s, c) => s + countByType[c] * stampTypeDef(c).pieces,
    0,
  )
  const promotion = {
    threshold: params.promotionThreshold,
    base: promotionBase,
    earned: Math.floor(promotionBase / Math.max(1, params.promotionThreshold)),
    recorded: opts.promotionRecorded || 0,
  }
  if (withTrace) {
    trace.push('【进阶】知章枚数（二叠 2、三叠 3、引导 1、改进 1）÷ 阈值，不计入当量')
    trace.push(
      `知章枚数 = ${countByType.Z} + ${countByType.Zyd} + ${countByType.Zgj} + ${countByType.Zd2}×2 + ${countByType.Zd3}×3 = ${promotionBase}；应进阶 ⌊${promotionBase}/${promotion.threshold}⌋ = ${promotion.earned} 枚`,
    )
  }

  const round = (v: number) => tidy(v)
  for (const k of STAMP_TYPE_CODES) byType[k] = round(byType[k])
  dims.forEach((d) => {
    d.value = round(d.value)
    Object.keys(d.byType).forEach((k) => {
      d.byType[k as StampTypeCode] = round(d.byType[k as StampTypeCode] || 0)
    })
  })
  explicit.total = round(explicit.total)
  implicit.total = round(implicit.total)

  return {
    ZE: round(ZE),
    XE: round(XE),
    DE: round(DE),
    ZZE: round(ZZE),
    byType,
    countByType,
    dims,
    explicit,
    implicit,
    p,
    promotion,
    params,
    trace,
  }
}

/**
 * 知当量分层运算（文档第五部分）：l → k → j → i，逐层压维
 * 返回四层的汇总表，键分别为 i-j-k、i-j、i，以及总量
 */
export function layeredZe(rows: CountRow[], params?: Partial<ZzeParams>) {
  const p = mergeParams(defaultParams(), params)
  const ijk: Record<string, number> = {}
  for (const r of rows) {
    if (stampTypeDef(r.stampType).cls !== 'Z') continue
    const v = rowEquivalent(r, p).value
    const key = `${r.i}-${r.j}-${r.k}`
    ijk[key] = (ijk[key] || 0) + v // 第一步：对扩展位 l 求和
  }
  const ij: Record<string, number> = {}
  for (const [key, v] of Object.entries(ijk)) {
    const [i, j] = key.split('-')
    ij[`${i}-${j}`] = (ij[`${i}-${j}`] || 0) + v // 第二步：对三级 k 求和
  }
  const iOnly: Record<string, number> = {}
  for (const [key, v] of Object.entries(ij)) {
    const [i] = key.split('-')
    iOnly[i] = (iOnly[i] || 0) + v // 第三步：对二级 j 求和
  }
  const total = Object.values(iOnly).reduce((s, v) => s + v, 0) // 第四步：总当量
  const t = (o: Record<string, number>) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tidy(v)]))
  return { ijk: t(ijk), ij: t(ij), i: t(iOnly), total: tidy(total) }
}
