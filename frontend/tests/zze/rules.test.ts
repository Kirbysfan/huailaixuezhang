/** 参数、编码字典、识别规范化规则 */
import { describe, expect, it } from 'vitest'
import {
  canAdjustParams,
  checkCode,
  computeZze,
  defaultParams,
  lookupCode,
  mergeParams,
  normalizeStamp,
  validateParams,
} from '@/algorithm/zze'

describe('参数', () => {
  it('默认值合法', () => {
    expect(validateParams(defaultParams())).toEqual([])
  })
  it('α=0、k 越界、w≠1、β≠1 均不合法', () => {
    const p = mergeParams(defaultParams(), { k1: 4, k2: 21, w1: 2, beta: 0.9, alphaZ: { default: 0 } })
    const errs = validateParams(p)
    expect(errs.length).toBe(5)
  })
  it('α_C 层级查找：精确编码优先于维度', () => {
    const rows = [
      { stampType: 'Z' as const, i: 1, j: 1, k: 1, l: 0, m: 0, n: 0, count: 10 },
      { stampType: 'Z' as const, i: 1, j: 2, k: 1, l: 0, m: 0, n: 0, count: 10 },
    ]
    const r = computeZze(rows, { params: { alphaZ: { default: 1, byCode: { '1': 1.5, '1-1-1': 2 } } } })
    expect(r.ZE).toBe(10 * 2 + 10 * 1.5)
  })
  it('k1、k2 改变 XE / DE', () => {
    const rows = [
      { stampType: 'Xd2' as const, i: 0, j: 0, k: 0, l: 0, m: 0, n: 0, count: 1 },
      { stampType: 'D' as const, i: 0, j: 0, k: 0, l: 0, m: 0, n: 0, count: 1 },
    ]
    const r = computeZze(rows, { params: { k1: 5, k2: 20 } })
    expect(r.XE).toBe(2 * 5)
    expect(r.DE).toBe(5 * 20)
  })
  it('90 天调参间隔', () => {
    const now = new Date(2026, 10, 21)
    expect(canAdjustParams(new Date(2026, 9, 1), now).ok).toBe(false)
    expect(canAdjustParams(new Date(2026, 6, 1), now).ok).toBe(true)
    expect(canAdjustParams(null, now).ok).toBe(true)
  })
})

describe('编码字典', () => {
  it('学校端 / 家庭端各自查询', () => {
    expect(lookupCode('school', { i: 1, j: 1, k: 1 })?.pointText).toContain('上课状态')
    expect(lookupCode('family', { i: 1, j: 1, k: 1 })?.pointText).toContain('放学回家')
    expect(lookupCode('family', { i: 1, j: 4, k: 9 })).toBeNull()
    expect(lookupCode('school', { i: 1, j: 4, k: 9 })).not.toBeNull()
  })
  it('非法编码给出易混数字纠正候选', () => {
    // 7-4-7 不存在；把 k 的 7 读成 1 → 7-4-1 存在
    const c = checkCode('school', { i: 7, j: 4, k: 7, l: 0 })
    expect(c.valid).toBe(false)
    expect(c.suggestions.some((s) => s.i === 7 && s.j === 4 && s.k === 1)).toBe(true)
  })
  it('只在另一端存在时给出端别提示', () => {
    const c = checkCode('family', { i: 1, j: 4, k: 9, l: 0 })
    expect(c.existsInOtherSide).toBe(true)
  })
})

describe('识别结果规范化', () => {
  it('盖法 1–11 映射到章型', () => {
    const map = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
      (m) => normalizeStamp({ side: 'school', methodId: m, corners: { tl: 1, tr: 1, bl: 1 } }).stampType,
    )
    expect(map).toEqual(['Z', 'Zyd', 'Zgj', 'Zd2', 'Zd3', 'X', 'Xd2', 'Xd3', 'D', 'Dd2', 'Dd3'])
  })
  it('知章编码合法可直接入库', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: 1, bl: 1, br: null } })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(false)
    expect(r.c).toBe('知章_Z_1_1_1_0')
  })
  it('知章编码不完整阻断入库', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: null, bl: 1 } })
    expect(r.ok).toBe(false)
  })
  it('一级维度 8 阻断入库', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 8, tr: 1, bl: 1 } })
    expect(r.ok).toBe(false)
  })
  it('编码不在体系内需人工确认', () => {
    const r = normalizeStamp({ side: 'school', methodId: 4, corners: { tl: 7, tr: 4, bl: 7 } })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(true)
  })
  it('行章 / 对章忽略四角数字', () => {
    const r = normalizeStamp({ side: 'school', methodId: 10, corners: { tl: 3, tr: 2, bl: 1 } })
    expect(r.corner).toEqual({ i: 0, j: 0, k: 0, l: 0 })
    expect(r.c).toBe('对章_Dd2_N0')
    expect(r.warnings.some((w) => w.includes('不使用四角编码'))).toBe(true)
  })
  it('枚数与盖法不一致需人工确认', () => {
    const r = normalizeStamp({
      side: 'school',
      methodId: 7,
      observed: { zhi: 1, xing: 1 },
    })
    expect(r.needsConfirm).toBe(true)
  })
  it('改进章关联同编码引导章', () => {
    const guides = [{ id: 99, i: 1, j: 1, k: 1, l: 0 }]
    const ok = normalizeStamp({ side: 'school', methodId: 3, corners: { tl: 1, tr: 1, bl: 1 }, priorGuides: guides })
    expect(ok.refRecordId).toBe(99)
    const miss = normalizeStamp({ side: 'school', methodId: 3, corners: { tl: 1, tr: 1, bl: 2 }, priorGuides: guides })
    expect(miss.needsConfirm).toBe(true)
  })
  it('单枚行章默认视为进阶章', () => {
    expect(normalizeStamp({ side: 'school', methodId: 6 }).isPromotion).toBe(true)
    expect(normalizeStamp({ side: 'school', methodId: 8 }).isPromotion).toBe(false)
  })
  it('虚拟盖章旧字段映射', () => {
    const r = normalizeStamp({
      side: 'family',
      legacy: { stampType: 'know', knowKind: '正向章', stackKind: '二叠章' },
      corners: { tl: 1, tr: 1, bl: 1, br: 0 },
    })
    expect(r.stampType).toBe('Zd2')
  })
})
