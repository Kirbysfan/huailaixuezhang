/**
 * 《淮来学长全编码体系规则》：编码字典与文档逐条比对（家长端 102 条 / 学校端 164 条）
 */
import { describe, expect, it } from 'vitest'
import { catalogOf, checkCode, lookupCode, type StatsSide } from '@/algorithm/zze'
import { DOC_PARENT, DOC_SCHOOL, type DocCode } from './fixtures/docCodes'

function flat(side: StatsSide) {
  const out: { key: string; i: number; j: number; k: number; text: string }[] = []
  for (const d of catalogOf(side))
    for (const ind of d.indicators)
      for (const pt of ind.points) out.push({ key: `${d.i}-${ind.j}-${pt.k}`, i: d.i, j: ind.j, k: pt.k, text: pt.text })
  return out
}

const norm = (s: string) => s.replace(/\s+/g, '')

describe.each([
  ['family', DOC_PARENT, 102],
  ['school', DOC_SCHOOL, 164],
] as [StatsSide, DocCode[], number][])('%s 端', (side, doc, total) => {
  const mine = flat(side)

  it(`条数 = ${total}，与文档一致`, () => {
    expect(doc.length).toBe(total)
    expect(mine.length).toBe(total)
  })
  it('无遗漏、无多余、无重复', () => {
    const a = new Set(mine.map((x) => x.key))
    const b = new Set(doc.map(([i, j, k]) => `${i}-${j}-${k}`))
    expect(a.size).toBe(mine.length)
    expect([...b].filter((x) => !a.has(x))).toEqual([])
    expect([...a].filter((x) => !b.has(x))).toEqual([])
  })
  it('条目原文与文档首行逐字一致', () => {
    const map = new Map(mine.map((x) => [x.key, norm(x.text)]))
    const diff = doc.filter(([i, j, k, t]) => !(map.get(`${i}-${j}-${k}`) || '').startsWith(norm(t)))
    expect(diff).toEqual([])
  })
  it('编号连续：i 为 1–7，j、k 从 1 连续', () => {
    const dims = catalogOf(side)
    expect(dims.map((d) => d.i)).toEqual([1, 2, 3, 4, 5, 6, 7])
    for (const d of dims) {
      expect(d.indicators.map((x) => x.j)).toEqual(d.indicators.map((_, n) => n + 1))
      for (const ind of d.indicators) expect(ind.points.map((p) => p.k)).toEqual(ind.points.map((_, n) => n + 1))
    }
  })
  it('文档里的每条编码都能查到、校验通过', () => {
    for (const [i, j, k] of doc) {
      expect(lookupCode(side, { i, j, k })).not.toBeNull()
      expect(checkCode(side, { i, j, k, l: 0 }).valid).toBe(true)
    }
  })
})

describe('维度分布（文档各维度条数）', () => {
  const per = (side: StatsSide) => catalogOf(side).map((d) => d.indicators.reduce((s, x) => s + x.points.length, 0))
  it('家长端 15/8/16/28/12/11/12', () => expect(per('family')).toEqual([15, 8, 16, 28, 12, 11, 12]))
  it('学校端 31/30/19/28/19/17/20', () => expect(per('school')).toEqual([31, 30, 19, 28, 19, 17, 20]))
})

describe('端别与纠错', () => {
  it('1-4-9 只在学校端，家庭端查询提示属于学校端体系', () => {
    expect(lookupCode('school', { i: 1, j: 4, k: 9 })).not.toBeNull()
    expect(lookupCode('family', { i: 1, j: 4, k: 9 })).toBeNull()
    expect(checkCode('family', { i: 1, j: 4, k: 9, l: 0 }).existsInOtherSide).toBe(true)
  })
  it('抽查原文：1-1-1、4-7-1、7-6-5', () => {
    expect(lookupCode('family', { i: 1, j: 1, k: 1 })?.pointText).toContain('放学回家后能快速进入学习状态')
    expect(lookupCode('school', { i: 7, j: 6, k: 5 })?.pointText).toContain('服务时长与持续性')
    expect(lookupCode('school', { i: 4, j: 7, k: 1 })).not.toBeNull()
  })
  it('不存在的编码给出易混纠正候选', () => {
    const c = checkCode('school', { i: 7, j: 4, k: 7, l: 0 })
    expect(c.valid).toBe(false)
    expect(c.suggestions.some((s) => s.i === 7 && s.j === 4 && s.k === 1)).toBe(true)
  })
})
