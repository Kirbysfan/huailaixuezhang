/**
 * 2026-11-22 测试报告问题修复的回归用例
 * P1 进阶按知章枚数计 · P2 改进章枚数口径 · P3 扩展位需确认 · P6 维度名统一
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateCounts,
  computeZze,
  lookupCode,
  normalizeStamp,
  stampTypeDef,
  type CountRow,
} from '@/algorithm/zze'
import { buildExampleRecords } from '@/constants/zzeExample'

const T = { start: new Date(2026, 10, 2), end: new Date(2026, 10, 8, 23, 59, 59) }
const row = (stampType: CountRow['stampType'], count: number, i = 1): CountRow => ({
  stampType, i, j: 1, k: 1, l: 0, m: 0, n: 0, count,
})

describe('P1 进阶按知章枚数计（二叠 2、三叠 3、引导 1、改进 1）', () => {
  it('PDF 算例：知章 42 枚 → 应进阶 4 枚，与实盖 4 枚一致', () => {
    const records = buildExampleRecords()
    const r = computeZze(aggregateCounts(records, { period: T, side: 'school' }), {
      promotionRecorded: records.filter((x) => x.side === 'school' && x.isPromotion).length,
    })
    expect(r.promotion.base).toBe(42)
    expect(r.promotion.earned).toBe(4)
    expect(r.promotion.recorded).toBe(4)
    expect(r.promotion.earned).toBe(r.promotion.recorded)
  })
  it('每种知章的计数枚数', () => {
    expect(['Z', 'Zyd', 'Zgj', 'Zd2', 'Zd3', 'X', 'D'].map((c) => stampTypeDef(c as any).pieces)).toEqual([
      1, 1, 1, 2, 3, 0, 0,
    ])
  })
  it('边界：9 / 10 / 19 / 20 枚', () => {
    const earned = (n: number) => computeZze([row('Z', n)]).promotion.earned
    expect([9, 10, 19, 20].map(earned)).toEqual([0, 1, 1, 2])
  })
  it('三叠 3 次 + 正向 1 枚 = 10 枚 → 进阶 1', () => {
    expect(computeZze([row('Zd3', 3), row('Z', 1)]).promotion.earned).toBe(1)
  })
  it('低年级阈值 5：二叠 3 次 = 6 枚 → 进阶 1', () => {
    expect(computeZze([row('Zd2', 3)], { params: { promotionThreshold: 5 } }).promotion.earned).toBe(1)
  })
  it('行章、对章不计入知章枚数', () => {
    const r = computeZze([row('Z', 9), { ...row('X', 5), i: 0 }, { ...row('D', 5), i: 0 }])
    expect(r.promotion.base).toBe(9)
    expect(r.promotion.earned).toBe(0)
  })
  it('计算过程里给出进阶算式', () => {
    const r = computeZze([row('Z', 10)])
    expect(r.trace.some((t) => t.includes('应进阶 ⌊10/10⌋ = 1 枚'))).toBe(true)
  })
})

describe('P2 改进章识别枚数：画面可见 2 枚或本次新增 1 枚都算对', () => {
  const base = { side: 'school' as const, methodId: 3, corners: { tl: 1, tr: 1, bl: 1 } }
  it('知 2（引导章 + 新叠 1 枚）不提示', () => {
    const r = normalizeStamp({ ...base, observed: { zhi: 2, xing: 0, confidence: 0.9 } })
    expect(r.needsConfirm).toBe(false)
  })
  it('知 1（只数新叠的 1 枚）不提示', () => {
    const r = normalizeStamp({ ...base, observed: { zhi: 1, xing: 0, confidence: 0.9 } })
    expect(r.needsConfirm).toBe(false)
  })
  it('知 3 需人工确认，文案写明两种口径', () => {
    const r = normalizeStamp({ ...base, observed: { zhi: 3, xing: 0, confidence: 0.9 } })
    expect(r.needsConfirm).toBe(true)
    expect(r.warnings.join('')).toContain('画面可见总数')
    expect(r.warnings.join('')).toContain('本次新增')
  })
  it('其它盖法仍严格比对：正向章知 2 需确认', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: 1, bl: 1 }, observed: { zhi: 2, xing: 0 } })
    expect(r.needsConfirm).toBe(true)
  })
})

describe('P3 右下扩展位非 0 需人工确认', () => {
  it('l=0 直接通过', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: 1, bl: 1, br: 0 } })
    expect(r.needsConfirm).toBe(false)
  })
  it('l=5 需确认，但不阻断', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: 1, bl: 1, br: 5 } })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(true)
    expect(r.c).toBe('知章_Z_1_1_1_5')
    expect(r.warnings.some((w) => w.includes('扩展位 l=5'))).toBe(true)
  })
})

describe('P6 维度名统一为七维全称', () => {
  it('编码含义里的维度名与七维一致（体育 / 美育 / 劳育）', () => {
    expect(lookupCode('school', { i: 5, j: 1, k: 1 })?.dimName).toBe('体育')
    expect(lookupCode('family', { i: 6, j: 1, k: 1 })?.dimName).toBe('美育')
    expect(lookupCode('school', { i: 7, j: 1, k: 1 })?.dimName).toBe('劳育')
    expect(lookupCode('school', { i: 1, j: 1, k: 1 })?.dimName).toBe('格物')
  })
  it('维度计算结果的名称同为全称', () => {
    expect(computeZze([row('Z', 1, 5)]).dims.map((d) => d.name)).toEqual([
      '格物', '致知', '诚意', '正心', '体育', '美育', '劳育',
    ])
  })
})
