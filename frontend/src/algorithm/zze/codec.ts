/**
 * 复合编码 C 的生成与解析、七维元数据、七段式文本
 *
 * 知章：C = 知章_{章型}_{i}_{j}_{k}_{l}，如 知章_Zd2_3_2_5_0
 * 行章：C = 行章_{章型}_M{M}，如 行章_Xd3_M0
 * 对章：C = 对章_{章型}_N{N}，如 对章_Dd2_N0
 */
import { classLabel, isStampTypeCode, stampTypeDef } from './stampTypes'
import type { CountRow, FourCorner, StampTypeCode, ZzeRawRecord } from './types'

export interface DimMeta {
  i: number
  short: string
  name: string
  track: 'ex' | 'im'
}

/** 七维：格致诚正体美劳；3/4 为隐性轨道，其余显性 */
export const DIM_META: DimMeta[] = [
  { i: 1, short: '格', name: '格物', track: 'ex' },
  { i: 2, short: '致', name: '致知', track: 'ex' },
  { i: 3, short: '诚', name: '诚意', track: 'im' },
  { i: 4, short: '正', name: '正心', track: 'im' },
  { i: 5, short: '体', name: '体育', track: 'ex' },
  { i: 6, short: '美', name: '美育', track: 'ex' },
  { i: 7, short: '劳', name: '劳育', track: 'ex' },
]

export const EXPLICIT_DIMS = [1, 2, 5, 6, 7]
export const IMPLICIT_DIMS = [3, 4]

/** 四角 → "i-j-k-l" */
export function cornerKey(c: FourCorner): string {
  return `${c.i}-${c.j}-${c.k}-${c.l}`
}

/** 复合编码 C（完整字符串，唯一标识一类盖章） */
export function buildC(
  stampType: StampTypeCode,
  c: Partial<FourCorner> & { m?: number; n?: number },
): string {
  const def = stampTypeDef(stampType)
  const head = `${classLabel(def.cls)}_${stampType}`
  if (def.cls === 'Z') return `${head}_${c.i ?? 0}_${c.j ?? 0}_${c.k ?? 0}_${c.l ?? 0}`
  if (def.cls === 'X') return `${head}_M${c.m ?? 0}`
  return `${head}_N${c.n ?? 0}`
}

/** 解析复合编码 C */
export function parseC(
  c: string,
): { stampType: StampTypeCode; i: number; j: number; k: number; l: number; m: number; n: number } | null {
  const parts = String(c || '').split('_')
  if (parts.length < 2 || !isStampTypeCode(parts[1])) return null
  const stampType = parts[1] as StampTypeCode
  const cls = stampTypeDef(stampType).cls
  if (cls === 'Z') {
    const [i, j, k, l] = parts.slice(2, 6).map((x) => Number(x) || 0)
    return { stampType, i, j, k, l, m: 0, n: 0 }
  }
  const tag = parts[2] || ''
  const v = Number(tag.slice(1)) || 0
  return { stampType, i: 0, j: 0, k: 0, l: 0, m: cls === 'X' ? v : 0, n: cls === 'D' ? v : 0 }
}

/** 五段编码文本：Z-1-1-1-0 / Zd3-7-4-1-0 / Xd3_M / Dd2_N */
export function segmentCodeText(r: Pick<ZzeRawRecord, 'stampType' | 'i' | 'j' | 'k' | 'l'>): string {
  const cls = stampTypeDef(r.stampType).cls
  if (cls === 'Z') return `${r.stampType}-${r.i}-${r.j}-${r.k}-${r.l}`
  return `${r.stampType}_${cls === 'X' ? 'M' : 'N'}`
}

/**
 * 七段式结构化数据文本（与 PDF 算例格式一致）
 * 学校端：…，文明省-文明市-文明区，文明小学-三年级-2班-学生1，Z-1-1-1-0，Z^cz=1，Record(...)=1
 * 对章：区域段含学校（PDF 原样）
 */
export function sevenSegmentText(r: ZzeRawRecord): string {
  const cls = stampTypeDef(r.stampType).cls
  const region = [r.province, r.city, r.district].filter(Boolean).join('-')
  const seg3 = cls === 'D' ? `${region}-${r.school}` : region
  const seg4 =
    cls === 'D'
      ? [r.grade, r.className, r.studentName].filter(Boolean).join('-')
      : [r.school, r.grade, r.className, r.studentName].filter(Boolean).join('-')
  const c = buildC(r.stampType, r)
  const tag = cls === 'Z' ? `${r.stampType}_${c}` : c
  return [
    r.studentId,
    r.recordDate,
    seg3,
    seg4,
    segmentCodeText(r),
    `${tag}^cz=1`,
    `Record(${c})=1`,
  ].join('，')
}

/** 记录 → 计数行的分组键 */
export function countKey(r: Pick<CountRow, 'stampType' | 'i' | 'j' | 'k' | 'l' | 'm' | 'n'>): string {
  return `${r.stampType}|${r.i}|${r.j}|${r.k}|${r.l}|${r.m}|${r.n}`
}
