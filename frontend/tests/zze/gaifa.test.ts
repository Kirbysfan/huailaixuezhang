/**
 * 盖法说明表 11 种盖法 + 《知行对章盖印通用技术标准》
 * 章型、倍数、单次当量（α=1，k1=k2=10）、枚数、四角语义、频次分类
 */
import { describe, expect, it } from 'vitest'
import {
  computeZze,
  normalizeStamp,
  STAMP_TYPES,
  stampTypeByMethod,
  type CountRow,
  type StampTypeCode,
} from '@/algorithm/zze'

const one = (stampType: StampTypeCode): CountRow => {
  const cls = stampTypeByMethod(STAMP_TYPES.find((t) => t.code === stampType)!.methodId)!.cls
  return { stampType, i: cls === 'Z' ? 1 : 0, j: cls === 'Z' ? 1 : 0, k: cls === 'Z' ? 1 : 0, l: 0, m: 0, n: 0, count: 1 }
}

describe('11 种盖法：章型与单次当量', () => {
  const table: [number, StampTypeCode, 'ZE' | 'XE' | 'DE', number][] = [
    [1, 'Z', 'ZE', 1],
    [2, 'Zyd', 'ZE', 0],
    [3, 'Zgj', 'ZE', 2],
    [4, 'Zd2', 'ZE', 2],
    [5, 'Zd3', 'ZE', 3],
    [6, 'X', 'XE', 10],
    [7, 'Xd2', 'XE', 20],
    [8, 'Xd3', 'XE', 30],
    [9, 'D', 'DE', 100],
    [10, 'Dd2', 'DE', 200],
    [11, 'Dd3', 'DE', 300],
  ]
  it.each(table)('盖法 %i → %s，%s = %i', (method, code, unit, value) => {
    const def = stampTypeByMethod(method)!
    expect(def.code).toBe(code)
    const r = computeZze([one(code)])
    expect(r[unit]).toBe(value)
    expect(r.ZZE).toBe(value)
  })
  it('k1、k2 参与行 / 对当量：k1=5、k2=20', () => {
    expect(computeZze([one('Xd2')], { params: { k1: 5 } }).XE).toBe(10)
    expect(computeZze([one('Dd3')], { params: { k1: 5, k2: 20 } }).DE).toBe(300)
  })
})

describe('盖法表：枚数', () => {
  const zhiXing: [StampTypeCode, number, number][] = [
    ['Z', 1, 0], ['Zyd', 1, 0], ['Zgj', 2, 0], ['Zd2', 2, 0], ['Zd3', 3, 0],
    ['X', 0, 1], ['Xd2', 0, 2], ['Xd3', 0, 3],
    ['D', 1, 1], ['Dd2', 2, 2], ['Dd3', 3, 3],
  ]
  it.each(zhiXing)('%s：知 %i · 行 %i', (code, zhi, xing) => {
    const d = STAMP_TYPES.find((t) => t.code === code)!
    expect([d.zhi, d.xing]).toEqual([zhi, xing])
  })
  it('识别枚数相符 → 不需确认；不符 → 需确认', () => {
    for (const d of STAMP_TYPES) {
      const corners = d.usesCode ? { tl: 1, tr: 1, bl: 1 } : undefined
      const ok = normalizeStamp({ side: 'school', methodId: d.methodId, corners, observed: { zhi: d.zhi, xing: d.xing, confidence: 0.9 }, scene: d.cls === 'D' ? undefined : undefined })
      // 对章未选场景本身需确认，这里只看枚数提示
      expect(ok.warnings.some((w) => w.includes('识别枚数'))).toBe(false)
      const bad = normalizeStamp({ side: 'school', methodId: d.methodId, corners, observed: { zhi: d.zhi + 1, xing: d.xing, confidence: 0.9 } })
      expect(bad.needsConfirm).toBe(true)
    }
  })
  it('置信度 < 60% 需人工确认，= 60% 不需要', () => {
    const base = { side: 'school' as const, methodId: 1, corners: { tl: 1, tr: 1, bl: 1 } }
    expect(normalizeStamp({ ...base, observed: { zhi: 1, xing: 0, confidence: 0.59 } }).needsConfirm).toBe(true)
    expect(normalizeStamp({ ...base, observed: { zhi: 1, xing: 0, confidence: 0.6 } }).needsConfirm).toBe(false)
  })
})

describe('四角语义', () => {
  it('左上=一级维度 i、右上=二级 j、左下=三级 k、右下=扩展位 l（缺省 0）', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 3, tr: 1, bl: 1, br: null } })
    expect(r.corner).toEqual({ i: 3, j: 1, k: 1, l: 0 })
    expect(r.c).toBe('知章_Z_3_1_1_0')
  })
  it('知章读四角，行章、对章不读四角', () => {
    expect(STAMP_TYPES.filter((t) => t.usesCode).map((t) => t.code)).toEqual(['Z', 'Zyd', 'Zgj', 'Zd2', 'Zd3'])
    expect(normalizeStamp({ side: 'school', methodId: 8, corners: { tl: 1, tr: 1, bl: 1 } }).c).toBe('行章_Xd3_M0')
  })
})

describe('频次 P 分类', () => {
  it('五类频次：叠章只记 1 次', () => {
    const r = computeZze([one('Z'), one('Zd2'), one('Zd3'), one('Zyd'), one('Zgj')])
    expect(r.p).toEqual({ excellent: 1, outstanding: 1, superb: 1, guide: 1, improve: 1, total: 5 })
  })
  it('引导章不参与「优秀-突出-卓越」分级', () => {
    const r = computeZze([{ ...one('Zyd'), count: 3 }])
    expect(r.p.excellent + r.p.outstanding + r.p.superb).toBe(0)
    expect(r.p.guide).toBe(3)
    expect(r.ZE).toBe(0)
  })
  it('行章、对章不计入看见努力频次', () => {
    expect(computeZze([one('X'), one('D')]).p.total).toBe(0)
  })
})

describe('技术标准：改进章叠在引导章上', () => {
  it('改进章 1G 计 2ZE', () => {
    expect(computeZze([one('Zyd'), one('Zgj')]).ZE).toBe(2)
  })
  it('找不到同编码引导章 → 需确认；找到 → 关联', () => {
    const guides = [{ id: 7, i: 4, j: 3, k: 1, l: 0 }]
    expect(normalizeStamp({ side: 'school', methodId: 3, corners: { tl: 4, tr: 3, bl: 1 }, priorGuides: guides }).refRecordId).toBe(7)
    expect(normalizeStamp({ side: 'school', methodId: 3, corners: { tl: 4, tr: 3, bl: 2 }, priorGuides: guides }).needsConfirm).toBe(true)
  })
})
