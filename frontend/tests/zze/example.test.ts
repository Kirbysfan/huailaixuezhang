/**
 * 用《ZZE 算法实例》PDF 的「学生1」一周数据校验算法
 *
 * 数据已与 PDF 第 12 页汇总对齐（常规知章 i=1 = 30，含相对第 11 页逐码多出的 2 枚 Z）。
 * 学校端：ZE=41（格32 致2 诚1 正0 体3 美0 劳3），X_ex=40，Y_im=1，XE=30，DE=300，ZZE=371，
 * P=39，P优秀=34。
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateCounts,
  buildC,
  computeZze,
  countAtLevel,
  layeredZe,
  sevenSegmentText,
} from '@/algorithm/zze'
import { buildExampleRecords } from '@/constants/zzeExample'

const T = { start: new Date(2026, 10, 2), end: new Date(2026, 10, 8, 23, 59, 59) }
const records = buildExampleRecords()

describe('Count(C,T) 汇总（PDF 第 11–12 页）', () => {
  const rows = aggregateCounts(records, { period: T, side: 'school' })
  const cnt = (type: string, code: string) =>
    rows.find((r) => r.stampType === type && `${r.i}-${r.j}-${r.k}-${r.l}` === code)?.count || 0

  it('逐码计数与 PDF 汇总一致（1-1-1 含补登 2 枚）', () => {
    expect(cnt('Z', '1-1-1-0')).toBe(20)
    expect(cnt('Z', '1-1-2-0')).toBe(1)
    expect(cnt('Z', '1-1-3-0')).toBe(1)
    expect(cnt('Z', '1-1-4-0')).toBe(2)
    expect(cnt('Z', '1-2-1-0')).toBe(2)
    expect(cnt('Z', '1-2-2-0')).toBe(3)
    expect(cnt('Z', '1-3-3-0')).toBe(1)
    expect(cnt('Z', '2-1-1-0')).toBe(1)
    expect(cnt('Z', '2-1-2-0')).toBe(1)
    expect(cnt('Z', '3-1-1-0')).toBe(1)
    expect(cnt('Z', '5-1-1-0')).toBe(1)
    expect(cnt('Zd2', '5-2-1-0')).toBe(1)
    expect(cnt('Zd3', '7-4-1-0')).toBe(1)
    expect(cnt('Zyd', '1-1-1-0')).toBe(2)
    expect(cnt('Zgj', '1-1-1-0')).toBe(1)
    expect(rows.find((r) => r.stampType === 'Xd3')?.count).toBe(1)
    expect(rows.find((r) => r.stampType === 'D')?.count).toBe(1)
    expect(rows.find((r) => r.stampType === 'Dd2')?.count).toBe(1)
  })

  it('进阶行章不纳入统计、家庭端不进入学校统计', () => {
    expect(rows.find((r) => r.stampType === 'X')).toBeUndefined()
    // 1-1-1 家庭端另有 2 枚，学校统计里不能出现
    expect(cnt('Z', '1-1-1-0')).toBe(20)
  })

  it('层级穿透 level 1/2/3/4', () => {
    expect(countAtLevel(rows, { level: 1, i: 1 })).toBe(30 + 2 + 1) // 常规 30 + 引导 2 + 改进 1
    expect(countAtLevel(rows, { level: 2, i: 1, j: 1 })).toBe(20 + 1 + 1 + 2 + 2 + 1)
    expect(countAtLevel(rows, { level: 3, i: 1, j: 2, k: 2 })).toBe(3)
    expect(countAtLevel(rows, { level: 4, i: 7, j: 4, k: 1, l: 0 })).toBe(1)
  })
})

describe('当量计算（默认参数 α=1，k1=k2=10，w=1）', () => {
  const rows = aggregateCounts(records, { period: T, side: 'school' })
  const r = computeZze(rows)

  it('单类型当量（PDF 第 13 页）', () => {
    expect(r.byType.Zyd).toBe(0)
    expect(r.byType.Zgj).toBe(2)
    expect(r.byType.Zd2).toBe(2)
    expect(r.byType.Zd3).toBe(3)
    expect(r.byType.Xd3).toBe(30)
    expect(r.byType.D).toBe(100)
    expect(r.byType.Dd2).toBe(200)
  })

  it('七维知当量', () => {
    const v = Object.fromEntries(r.dims.map((d) => [d.short, d.value]))
    expect(v).toEqual({ 格: 32, 致: 2, 诚: 1, 正: 0, 体: 3, 美: 0, 劳: 3 })
  })

  it('ZE / 显隐双轨 / XE / DE / ZZE', () => {
    expect(r.ZE).toBe(41)
    expect(r.explicit.total).toBe(40)
    expect(r.implicit.total).toBe(1)
    expect(r.explicit.total + r.implicit.total).toBe(r.ZE)
    expect(r.XE).toBe(30)
    expect(r.DE).toBe(300)
    expect(r.ZZE).toBe(371)
  })

  it('看见努力频次 P（PDF 第 15 页）', () => {
    expect(r.p).toEqual({ total: 39, excellent: 34, outstanding: 1, superb: 1, guide: 2, improve: 1 })
  })

  it('分层运算 l→k→j→i 与 ZE 一致', () => {
    const lay = layeredZe(rows)
    expect(lay.total).toBe(r.ZE)
    expect(lay.i['1']).toBe(32)
    expect(lay.ij['1-1']).toBe(20 + 1 + 1 + 2 + 0 + 2) // 1-1-x 常规 25 + 改进 2（引导 0）
  })

  it('生成计算过程', () => {
    expect(r.trace.some((t) => t.startsWith('ZZE = '))).toBe(true)
  })
})

describe('清单差异：若去掉补登的 2 枚常规知章，即回落到第 11 页逐码合计', () => {
  it('ZE=39，ZZE=369，P=37，P优秀=32', () => {
    const rows = aggregateCounts(records, { period: T, side: 'school' })
    const hit = rows.find((r) => r.stampType === 'Z' && r.i === 1 && r.j === 1 && r.k === 1 && r.l === 0)
    expect(hit).toBeTruthy()
    hit!.count -= 2
    const r = computeZze(rows)
    expect(r.ZE).toBe(39)
    expect(r.ZZE).toBe(369)
    expect(r.p.total).toBe(37)
    expect(r.p.excellent).toBe(32)
  })
})

describe('家庭端单独统计', () => {
  it('家庭端 9 枚知类章', () => {
    const rows = aggregateCounts(records, { period: T, side: 'family' })
    const r = computeZze(rows)
    expect(r.p.total).toBe(9)
    expect(r.ZE).toBe(8 + 2) // 8 枚常规 + 1 枚二叠
    expect(r.ZZE).toBe(10)
  })
})

describe('自定义周期 T（11-02 至 11-05）', () => {
  it('只统计周期内记录', () => {
    const rows = aggregateCounts(records, {
      period: { start: new Date(2026, 10, 2), end: new Date(2026, 10, 5) },
      side: 'school',
    })
    const r = computeZze(rows)
    expect(r.XE).toBe(0)
    expect(r.DE).toBe(0)
    // 11-02~05：1-1-1 常规 20、1-1-2/1-1-3 各 1、1-1-4/1-2-1 各 2、1-3-3 1、改进 2 → 格 29；诚 1；体 1+2；劳 3
    expect(r.dims.find((d) => d.i === 1)?.value).toBe(29)
    expect(r.ZE).toBe(29 + 1 + 3 + 3)
  })
})

describe('七段式与复合编码', () => {
  it('与 PDF 格式一致', () => {
    expect(buildC('Zd2', { i: 3, j: 2, k: 5, l: 0 })).toBe('知章_Zd2_3_2_5_0')
    expect(buildC('Xd3', { m: 0 })).toBe('行章_Xd3_M0')
    const first = records[0]
    expect(sevenSegmentText(first)).toContain('知章')
  })
})
