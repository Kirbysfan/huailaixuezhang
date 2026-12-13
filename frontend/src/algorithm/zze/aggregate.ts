/**
 * Count(C,T)：把原始记录按周期 T 实时汇总成计数行；层级穿透；3 年运算限制
 *
 * 《算法架构》第一部分：
 * - Count(C,T) = Σ_T Record(C)，每条原始记录 Record=1
 * - level=1 只看 i；level=2 看 i,j；level=3 看 i,j,k；level=4 精确匹配 i,j,k,l
 * - 不预聚合：每次查询实时汇总
 * 第六部分：默认只查和运算 3 年
 */
import { countKey } from './codec'
import { stampTypeDef } from './stampTypes'
import type { CountRow, StatsSide, ZzeRawRecord } from './types'

/** 默认运算时间窗（年） */
export const MAX_QUERY_YEARS = 3

export interface PeriodT {
  start: Date
  end: Date
}

/** 把周期限制在最近 3 年内（以 end 为准往前推） */
export function clampPeriod(t: PeriodT, years = MAX_QUERY_YEARS): PeriodT & { clamped: boolean } {
  const min = new Date(t.end.getFullYear() - years, t.end.getMonth(), t.end.getDate())
  if (t.start.getTime() < min.getTime()) return { start: min, end: t.end, clamped: true }
  return { ...t, clamped: false }
}

export function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export interface AggregateFilter {
  period?: PeriodT
  side?: StatsSide
  /** 是否排除进阶章（默认排除：进阶章不纳入统计） */
  includePromotion?: boolean
}

export function filterRecords(records: ZzeRawRecord[], f: AggregateFilter = {}): ZzeRawRecord[] {
  const s = f.period ? ymd(f.period.start) : ''
  const e = f.period ? ymd(f.period.end) : ''
  return records.filter((r) => {
    if (f.side && r.side !== f.side) return false
    if (!f.includePromotion && r.isPromotion) return false
    if (f.period && (r.recordDate < s || r.recordDate > e)) return false
    return true
  })
}

/** 原始记录 → Count(C,T) 计数行（每条记录贡献 Record=1） */
export function aggregateCounts(records: ZzeRawRecord[], f: AggregateFilter = {}): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const r of filterRecords(records, f)) {
    const cls = stampTypeDef(r.stampType).cls
    const row: CountRow = {
      stampType: r.stampType,
      // 行章 / 对章不使用四角编码，按 M / N 计数
      i: cls === 'Z' ? r.i : 0,
      j: cls === 'Z' ? r.j : 0,
      k: cls === 'Z' ? r.k : 0,
      l: cls === 'Z' ? r.l : 0,
      m: cls === 'X' ? r.m || 0 : 0,
      n: cls === 'D' ? r.n || 0 : 0,
      count: 0,
    }
    const key = countKey(row)
    const hit = map.get(key) || row
    hit.count += r.recordCount || 1
    map.set(key, hit)
  }
  return [...map.values()]
}

export interface LevelQuery {
  level: 1 | 2 | 3 | 4
  i: number
  j?: number
  k?: number
  l?: number
}

/**
 * 层级穿透：只保留匹配的知章计数行
 * level=1 → i；level=2 → i,j；level=3 → i,j,k；level=4 → i,j,k,l（精确匹配 C）
 */
export function filterByLevel(rows: CountRow[], q: LevelQuery): CountRow[] {
  return rows.filter((r) => {
    if (stampTypeDef(r.stampType).cls !== 'Z') return false
    if (r.i !== q.i) return false
    if (q.level >= 2 && r.j !== q.j) return false
    if (q.level >= 3 && r.k !== q.k) return false
    if (q.level >= 4 && r.l !== (q.l ?? 0)) return false
    return true
  })
}

/** 层级穿透的总次数 Count */
export function countAtLevel(rows: CountRow[], q: LevelQuery): number {
  return filterByLevel(rows, q).reduce((s, r) => s + r.count, 0)
}

export type BucketGrain = 'week' | 'month' | 'year'

function mondayOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = x.getDay()
  x.setDate(x.getDate() + (day === 0 ? -6 : 1 - day))
  return x
}

/** 按自然周 / 月 / 年切分周期，供双螺旋时间序列使用 */
export function splitBuckets(t: PeriodT, grain: BucketGrain): { label: string; start: Date; end: Date }[] {
  const out: { label: string; start: Date; end: Date }[] = []
  let cur =
    grain === 'week'
      ? mondayOf(t.start)
      : grain === 'month'
        ? new Date(t.start.getFullYear(), t.start.getMonth(), 1)
        : new Date(t.start.getFullYear(), 0, 1)
  let idx = 1
  while (cur.getTime() <= t.end.getTime() && out.length < 400) {
    const next =
      grain === 'week'
        ? new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 7)
        : grain === 'month'
          ? new Date(cur.getFullYear(), cur.getMonth() + 1, 1)
          : new Date(cur.getFullYear() + 1, 0, 1)
    const end = new Date(next.getTime() - 1)
    const label =
      grain === 'week' ? `W${idx}` : grain === 'month' ? `${cur.getMonth() + 1}月` : `${cur.getFullYear()}`
    out.push({
      label,
      start: cur.getTime() < t.start.getTime() ? t.start : cur,
      end: end.getTime() > t.end.getTime() ? t.end : end,
    })
    cur = next
    idx += 1
  }
  return out
}
