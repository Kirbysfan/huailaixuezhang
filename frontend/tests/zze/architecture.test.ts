/**
 * 《ZZE 体系核心算法架构》：原始记录、复合编码、Count(C,T)、层级穿透、三年窗口、轨道、参数
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateCounts,
  alphaForCode,
  alphaForM,
  alphaForN,
  buildC,
  canAdjustParams,
  clampPeriod,
  computeZze,
  countAtLevel,
  defaultParams,
  layeredZe,
  mergeParams,
  parseC,
  STAMP_TYPE_CODES,
  validateParams,
  type CountRow,
  type ZzeRawRecord,
} from '@/algorithm/zze'
import { buildExampleRecords } from '@/constants/zzeExample'
import {
  assertCanSaveParams,
  loadParams,
  pickAdjustable,
  saveParams,
} from '@/services/zzeParamRepo'
import { setStorage } from '@/utils/storage'

const records = buildExampleRecords()

describe('原始记录层', () => {
  it('算例共 55 条：学校端 46、家庭端 9', () => {
    expect(records.length).toBe(55)
    expect(records.filter((r) => r.side === 'school').length).toBe(46)
    expect(records.filter((r) => r.side === 'family').length).toBe(9)
  })
  it('每条 Record = 1、初值恒 1', () => {
    expect(records.every((r) => r.recordCount === 1 && r.initValue === 1)).toBe(true)
  })
  it('记录只追加：Id 唯一递增', () => {
    const ids = records.map((r) => Number(r.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
  })
})

describe('复合编码 C', () => {
  it('三种格式', () => {
    expect(buildC('Zd2', { i: 3, j: 2, k: 5, l: 0 })).toBe('知章_Zd2_3_2_5_0')
    expect(buildC('Xd3', { m: 0 })).toBe('行章_Xd3_M0')
    expect(buildC('D', { n: 0 })).toBe('对章_D_N0')
  })
  it('11 种章型生成后解析可逆', () => {
    for (const t of STAMP_TYPE_CODES) {
      const c = buildC(t, { i: 2, j: 1, k: 3, l: 0, m: 0, n: 0 })
      expect(parseC(c)?.stampType).toBe(t)
      expect(buildC(t, parseC(c)!)).toBe(c)
    }
  })
  it('非法串返回 null', () => expect(parseC('乱码')).toBeNull())
})

describe('Count(C,T) 实时汇总', () => {
  const mk = (date: string): ZzeRawRecord => ({ ...records[0], recordDate: date, id: date })
  const recs = ['2026-11-01', '2026-11-02', '2026-11-05', '2026-11-08', '2026-11-09'].map(mk)
  it('周期边界含首尾：T = 11-02 ~ 11-08 → 3 条', () => {
    const rows = aggregateCounts(recs, { period: { start: new Date(2026, 10, 2), end: new Date(2026, 10, 8, 23, 59, 59) } })
    expect(rows.reduce((s, r) => s + r.count, 0)).toBe(3)
  })
  it('进阶行章默认不进入计数', () => {
    const rows = aggregateCounts(records, { side: 'school' })
    expect(rows.filter((r) => r.stampType === 'X').length).toBe(0)
  })
})

describe('层级穿透 level 1–4', () => {
  const rows = aggregateCounts(records, { side: 'school' })
  it('1-1（二级）/ 1（一级）/ 1-1-3（三级）/ 7-4-1-0（四级）', () => {
    // Count 是盖章次数：i=1 共 正向 30 + 引导 2 + 改进 1 = 33 次（当量 ZE^格 = 32 是另一回事）
    expect(countAtLevel(rows, { level: 1, i: 1 })).toBe(33)
    // 1-1：1-1-1 有 20 正向 + 2 引导 + 1 改进，1-1-2 有 1，1-1-3 有 1，1-1-4 有 2 → 27
    expect(countAtLevel(rows, { level: 2, i: 1, j: 1 })).toBe(27)
    expect(countAtLevel(rows, { level: 3, i: 1, j: 1, k: 3 })).toBe(1)
    expect(countAtLevel(rows, { level: 4, i: 7, j: 4, k: 1, l: 0 })).toBe(1)
  })
})

describe('三年运算窗口', () => {
  it('2019 起的周期被截到 3 年内', () => {
    const r = clampPeriod({ start: new Date(2019, 0, 1), end: new Date(2026, 10, 8) })
    expect(r.clamped).toBe(true)
    expect(r.start.getFullYear()).toBe(2023)
  })
  it('3 年内不截', () => {
    expect(clampPeriod({ start: new Date(2025, 0, 1), end: new Date(2026, 10, 8) }).clamped).toBe(false)
  })
})

describe('阶位、七维、轨道、总汇', () => {
  const r = computeZze(aggregateCounts(records, { side: 'school' }))
  it('ZE = 五类之和；XE、DE 同理', () => {
    const b = r.byType
    expect(r.ZE).toBe(b.Z + b.Zd2 + b.Zd3 + b.Zyd + b.Zgj)
    expect(r.XE).toBe(b.X + b.Xd2 + b.Xd3)
    expect(r.DE).toBe(b.D + b.Dd2 + b.Dd3)
  })
  it('七维之和 = ZE；显性 + 隐性 = ZE', () => {
    expect(r.dims.reduce((s, d) => s + d.value, 0)).toBe(r.ZE)
    expect(r.explicit.total + r.implicit.total).toBe(r.ZE)
  })
  it('显性 = 格致体美劳，隐性 = 诚正', () => {
    expect(r.dims.filter((d) => d.track === 'ex').map((d) => d.short)).toEqual(['格', '致', '体', '美', '劳'])
    expect(r.dims.filter((d) => d.track === 'im').map((d) => d.short)).toEqual(['诚', '正'])
  })
  it('ZZE = w1·ZE + w2·XE + w3·DE（默认 w=1 → 371）', () => {
    expect(r.ZZE).toBe(371)
    const w = computeZze(aggregateCounts(records, { side: 'school' }), { params: { w1: 2, w2: 1, w3: 0.5 } })
    expect(w.ZZE).toBe(2 * 41 + 30 + 150)
  })
  it('l → k → j → i 分层运算与 ZE 一致', () => {
    const rows = aggregateCounts(records, { side: 'school' })
    expect(layeredZe(rows).total).toBe(r.ZE)
    expect(layeredZe(rows).i['1']).toBe(32)
  })
})

describe('参数', () => {
  it('α_C 层级查找：i-j-k-l > i-j-k > i-j > i > 默认', () => {
    const p = mergeParams(defaultParams(), {
      alphaZ: { default: 1, byCode: { '1-1-1-0': 5, '1-1-1': 4, '1-1': 3, '1': 2 } },
    })
    expect(alphaForCode(p, { i: 1, j: 1, k: 1, l: 0 })).toBe(5)
    expect(alphaForCode(p, { i: 1, j: 1, k: 1, l: 2 })).toBe(4)
    expect(alphaForCode(p, { i: 1, j: 1, k: 2, l: 0 })).toBe(3)
    expect(alphaForCode(p, { i: 1, j: 2, k: 1, l: 0 })).toBe(2)
    expect(alphaForCode(p, { i: 2, j: 1, k: 1, l: 0 })).toBe(1)
  })
  it('α 作用到当量', () => {
    const row: CountRow = { stampType: 'Zd2', i: 1, j: 1, k: 1, l: 0, m: 0, n: 0, count: 2 }
    expect(computeZze([row], { params: { alphaZ: { default: 1.5 } } }).ZE).toBe(6)
  })
  it('αX / αD 按 M / N 分档，不是三个标量', () => {
    const p = mergeParams(defaultParams(), {
      alphaX: { default: 1, byM: { '0': 1.5, '1': 2 } },
      alphaD: { default: 1, byN: { '0': 1.2, '2': 3 } },
    })
    expect(alphaForM(p, 0)).toBe(1.5)
    expect(alphaForM(p, 1)).toBe(2)
    expect(alphaForM(p, 9)).toBe(1)
    expect(alphaForN(p, 0)).toBe(1.2)
    expect(alphaForN(p, 2)).toBe(3)
    expect(alphaForN(p, 1)).toBe(1)
    const x = computeZze([{ stampType: 'X', i: 0, j: 0, k: 0, l: 0, m: 1, n: 0, count: 1 }], { params: p })
    expect(x.XE).toBe(1 * 1 * 10 * 2 * 1)
    const d = computeZze([{ stampType: 'D', i: 0, j: 0, k: 0, l: 0, m: 0, n: 2, count: 1 }], { params: p })
    expect(d.DE).toBe(1 * 1 * 10 * 10 * 3 * 1)
  })
  it('k1 / k2 ∈ [5, 20]：4、21 不通过，5、20 通过', () => {
    const v = (k1: number, k2 = 10) => validateParams(mergeParams(defaultParams(), { k1, k2 })).length
    expect([v(4), v(5), v(20), v(21)]).toEqual([1, 0, 0, 1])
    expect([v(10, 4), v(10, 21)].every((n) => n > 0)).toBe(true)
  })
  it('α 必须 > 0', () => {
    expect(validateParams(mergeParams(defaultParams(), { alphaZ: { default: 0 } })).length).toBeGreaterThan(0)
  })
  it('默认 w = 1、β = 1、k1 = k2 = 10', () => {
    const p = defaultParams()
    expect([p.w1, p.w2, p.w3, p.beta, p.k1, p.k2]).toEqual([1, 1, 1, 1, 10, 10])
  })
  it('90 天调参间隔', () => {
    const last = new Date(2026, 0, 1)
    expect(canAdjustParams(last, new Date(2026, 2, 31)).ok).toBe(false)
    expect(canAdjustParams(last, new Date(2026, 3, 1)).ok).toBe(true)
    expect(canAdjustParams(null).ok).toBe(true)
  })
  it('pickAdjustable 不带 w、β（写库第二层保护）', () => {
    const raw = mergeParams(defaultParams(), { w1: 2, w2: 0.5, w3: 3, beta: 1.2, k1: 8 })
    const picked = pickAdjustable(raw)
    expect(picked).not.toHaveProperty('w1')
    expect(picked).not.toHaveProperty('w2')
    expect(picked).not.toHaveProperty('w3')
    expect(picked).not.toHaveProperty('beta')
    expect(picked.k1).toBe(8)
    expect(mergeParams(defaultParams(), picked).w1).toBe(1)
    expect(mergeParams(defaultParams(), picked).beta).toBe(1)
  })
  it('saveParams 仓储层拒绝非学校角色 / 家庭端 scope', async () => {
    const scope = { side: 'school' as const, scopeId: 'demo', demo: true }
    expect(() => assertCanSaveParams(scope, { id: '1', name: '家长', role: 'parent' })).toThrow(/学校最高权限/)
    expect(() => assertCanSaveParams(scope, { id: '1', name: '教师', role: 'teacher' })).toThrow(/学校最高权限/)
    expect(() =>
      assertCanSaveParams({ side: 'family', scopeId: 'demo', demo: true }, { id: '1', name: '校', role: 'school' }),
    ).toThrow(/学校端/)
    await expect(
      saveParams(scope, defaultParams(), { id: 'p', name: '家长', role: 'parent' }),
    ).rejects.toThrow(/学校最高权限/)
  })
  it('学校最高权限调学校端：assert 通过，demo 本地可写入', async () => {
    const scope = { side: 'school' as const, scopeId: `ut_${Date.now()}`, demo: true }
    const op = { id: 's1', name: '校管', role: 'school' }
    expect(() => assertCanSaveParams(scope, op)).not.toThrow()
    const saved = await saveParams(scope, mergeParams(defaultParams(), { k1: 8, k2: 12 }), op)
    expect(saved.version).toBe(1)
    expect(saved.params.k1).toBe(8)
    expect(saved.params.k2).toBe(12)
    expect(saved.params.w1).toBe(1)
    expect(saved.params.beta).toBe(1)
    expect(saved.operator).toBe('校管')
  })
  it('家庭端读参数恒为默认值，学校端照常读配置', async () => {
    // 造一条历史遗留的家庭端记录（键同 zzeParamRepo 的 LOCAL_KEY），早于「仅学校可调」的拍板
    setStorage('zze_params_demo', {
      'family:demo': {
        params: mergeParams(defaultParams(), { k1: 5, k2: 20, promotionThreshold: 3 }),
        version: 7,
        changedAt: '2026-01-01T00:00:00.000Z',
        operator: '旧记录',
      },
      'school:demo': {
        params: mergeParams(defaultParams(), { k1: 8 }),
        version: 3,
        changedAt: '2026-01-02T00:00:00.000Z',
        operator: '学校',
      },
    })
    const fam = await loadParams({ side: 'family', scopeId: 'demo', demo: true })
    expect(fam.version).toBe(0)
    expect(fam.changedAt).toBeNull()
    expect(fam.params.k1).toBe(10)
    expect(fam.params.k2).toBe(10)
    expect(fam.params.promotionThreshold).toBe(10)
    // 家庭端拦截不影响学校端
    const sch = await loadParams({ side: 'school', scopeId: 'demo', demo: true })
    expect(sch.version).toBe(3)
    expect(sch.params.k1).toBe(8)
  })
  it('参数页保存基线：以现有参数合并，byM / byN 不被冲掉', () => {
    const cur = mergeParams(defaultParams(), {
      alphaX: { default: 1, byM: { '2': 1.5 } },
      alphaD: { default: 1, byN: { '1': 0.8 } },
    })
    // 面板只提交 default，若基线取 defaultParams() 会把分档清空
    const next = mergeParams(cur, { alphaX: { default: 2 }, alphaD: { default: 3 }, k1: 8 })
    expect(next.alphaX.default).toBe(2)
    expect(next.alphaD.default).toBe(3)
    expect(next.alphaX.byM).toEqual({ '2': 1.5 })
    expect(next.alphaD.byN).toEqual({ '1': 0.8 })
    expect(next.k1).toBe(8)
  })
  it('参数页 byCode：合并后整表覆盖，清空的维 α 不会被基线加回', () => {
    const cur = mergeParams(defaultParams(), {
      alphaZ: { default: 1, byCode: { '1': 2, '1-1': 1.5, '2': 3 } },
      alphaX: { default: 1, byM: { '2': 1.5 } },
    })
    // 模拟面板：删掉维 1，保留精确码与其它维（与 readForm 重建 byCode 一致）
    const byCode: Record<string, number> = { '1-1': 1.5, '2': 3 }
    const next = mergeParams(cur, { alphaZ: { default: 1.2, byCode }, alphaX: { default: 1 } })
    next.alphaZ = { default: 1.2, byCode }
    expect(next.alphaZ.byCode).toEqual({ '1-1': 1.5, '2': 3 })
    expect(next.alphaZ.byCode).not.toHaveProperty('1')
    expect(next.alphaX.byM).toEqual({ '2': 1.5 })
  })
})
