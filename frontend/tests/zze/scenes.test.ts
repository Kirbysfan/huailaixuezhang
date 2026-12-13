/**
 * P4：《知行对章盖印通用技术标准 V1.0》+ 补充说明 + 《使用说明书》的授予场景规则
 */
import { describe, expect, it } from 'vitest'
import {
  checkScene,
  daysBetween,
  improveStability,
  normalizeStamp,
  sceneDef,
  scenesFor,
  streakDays,
  type SceneCode,
} from '@/algorithm/zze'

describe('场景 → 章型（标准原文）', () => {
  const cases: [SceneCode, string][] = [
    ['promotion', 'X'],
    ['class_honor', 'Xd2'],
    ['grade_honor', 'Xd3'],
    ['habit21', 'Xd2'],
    ['habit90', 'Xd3'],
    ['project7', 'Xd2'],
    ['improve21', 'Xd3'],
    ['term_end', 'D'],
    ['school_honor', 'Dd2'],
    ['county_honor', 'Dd3'],
    ['improve90', 'D'],
    ['project30', 'D'],
    ['map_class_honor', 'Xd2'],
    ['map_grade_honor', 'Xd3'],
    ['map_term_end', 'D'],
    ['map_school_honor', 'Dd2'],
    ['map_county_honor', 'Dd3'],
  ]
  it.each(cases)('%s → %s', (scene, type) => {
    expect(sceneDef(scene)?.stampType).toBe(type)
  })
  it('学校端可选场景', () => {
    expect(scenesFor('school', 'X').map((s) => s.code)).toEqual(['promotion', 'class_honor', 'grade_honor'])
    expect(scenesFor('school', 'D').map((s) => s.code)).toEqual(['term_end', 'school_honor', 'county_honor'])
  })
  it('家庭端不含学校本端荣誉，只含映射', () => {
    const codes = scenesFor('family').map((s) => s.code)
    expect(codes).not.toContain('class_honor')
    expect(codes).not.toContain('school_honor')
    expect(codes).toContain('map_school_honor')
    expect(codes).toContain('habit21')
  })
})

describe('章型 × 场景校验', () => {
  it('知章不参与荣誉和节点确认', () => {
    const r = normalizeStamp({ side: 'school', methodId: 1, corners: { tl: 1, tr: 1, bl: 1 }, scene: 'class_honor' })
    expect(r.ok).toBe(false)
  })
  it('知行对章未选场景 → 需确认（不适用于日常）', () => {
    const r = normalizeStamp({ side: 'school', methodId: 9 })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(true)
    expect(r.warnings.join('')).toContain('不适用于日常行为记录')
  })
  it('知行对章选了学期末 → 通过', () => {
    const r = normalizeStamp({ side: 'school', methodId: 9, scene: 'term_end' })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(false)
    expect(r.scene).toBe('term_end')
  })
  it('校级荣誉盖成单枚对章 → 需确认', () => {
    const r = normalizeStamp({ side: 'school', methodId: 9, scene: 'school_honor' })
    expect(r.needsConfirm).toBe(true)
    expect(r.warnings.join('')).toContain('知行对章二叠章')
  })
  it('区县级荣誉 = 对章三叠', () => {
    const r = normalizeStamp({ side: 'school', methodId: 11, scene: 'county_honor' })
    expect(r.ok && !r.needsConfirm).toBe(true)
  })
  it('班级荣誉盖在知行对章上 → 阻断', () => {
    expect(normalizeStamp({ side: 'school', methodId: 9, scene: 'class_honor' }).ok).toBe(false)
  })
  it('家庭端场景不能用于学校端', () => {
    expect(normalizeStamp({ side: 'school', methodId: 7, scene: 'habit21' }).ok).toBe(false)
  })
  it('学校本端荣誉不能用于家庭端（家庭端用映射）', () => {
    expect(normalizeStamp({ side: 'family', methodId: 7, scene: 'class_honor' }).ok).toBe(false)
    expect(normalizeStamp({ side: 'family', methodId: 7, scene: 'map_class_honor' }).ok).toBe(true)
  })
  it('叠盖行章未选场景只提示', () => {
    const r = normalizeStamp({ side: 'school', methodId: 7 })
    expect(r.needsConfirm).toBe(false)
    expect(r.warnings.join('')).toContain('建议选择对应场景')
  })
  it('未知场景阻断', () => {
    expect(checkScene('school', 'X', 'nope').errors.length).toBe(1)
  })
})

describe('进阶章判定', () => {
  it('单枚行章无场景 → 进阶章（不计当量）', () => {
    expect(normalizeStamp({ side: 'family', methodId: 6 }).isPromotion).toBe(true)
  })
  it('单枚行章「阶段性目标」→ 不是进阶章，计入当量', () => {
    const r = normalizeStamp({ side: 'family', methodId: 6, scene: 'stage_goal' })
    expect(r.ok).toBe(true)
    expect(r.isPromotion).toBe(false)
  })
  it('阶段性目标允许按突出 / 卓越叠盖', () => {
    expect(normalizeStamp({ side: 'family', methodId: 8, scene: 'stage_goal' }).needsConfirm).toBe(false)
  })
  it('班级荣誉二叠不是进阶章', () => {
    expect(normalizeStamp({ side: 'school', methodId: 7, scene: 'class_honor' }).isPromotion).toBe(false)
  })
})

describe('天数依据', () => {
  const ref = { i: 7, j: 3, k: 1 }
  it('连续 21 天达标', () => {
    const r = normalizeStamp({ side: 'family', methodId: 7, scene: 'habit21', sceneEvidence: { ref, streakDays: 21 } })
    expect(r.needsConfirm).toBe(false)
    expect(r.sceneRef).toBe('7-3-1')
  })
  it('连续 20 天 → 需确认，并说明可放宽', () => {
    const r = normalizeStamp({ side: 'family', methodId: 7, scene: 'habit21', sceneEvidence: { ref, streakDays: 20 } })
    expect(r.ok).toBe(true)
    expect(r.needsConfirm).toBe(true)
    expect(r.warnings.join('')).toContain('适当放宽')
  })
  it('缺少观测点 → 需确认', () => {
    const r = normalizeStamp({ side: 'family', methodId: 8, scene: 'habit90', sceneEvidence: { streakDays: 99 } })
    expect(r.needsConfirm).toBe(true)
  })
  it('家庭项目 7 天 / 30 天', () => {
    expect(normalizeStamp({ side: 'family', methodId: 7, scene: 'project7', sceneEvidence: { projectDays: 7 } }).needsConfirm).toBe(false)
    expect(normalizeStamp({ side: 'family', methodId: 7, scene: 'project7', sceneEvidence: { projectDays: 6 } }).needsConfirm).toBe(true)
    expect(normalizeStamp({ side: 'family', methodId: 9, scene: 'project30', sceneEvidence: { projectDays: 30 } }).needsConfirm).toBe(false)
  })
  it('改进闭环 90 天 + 少量反复只提示', () => {
    const r = normalizeStamp({
      side: 'family',
      methodId: 9,
      scene: 'improve90',
      sceneEvidence: { ref, improveDays: 95, relapses: 1 },
    })
    expect(r.needsConfirm).toBe(false)
    expect(r.warnings.join('')).toContain('允许少量反复')
  })

  it('streakDays：今天已盖 / 今天未盖从昨天数 / 中断', () => {
    const days = (from: string, n: number) =>
      Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10))
    const d21 = days('2026-11-01', 21) // 11-01 ~ 11-21
    expect(streakDays(d21, '2026-11-21')).toBe(21)
    expect(streakDays(d21, '2026-11-22')).toBe(21)
    expect(streakDays(d21, '2026-11-23')).toBe(0)
    const gap = d21.filter((d) => d !== '2026-11-10')
    expect(streakDays(gap, '2026-11-21')).toBe(11)
    expect(streakDays(gap, '2026-11-21', 1)).toBe(21)
    expect(streakDays([...d21, '2026-11-05'], '2026-11-21')).toBe(21) // 同日多枚不重复
  })
  it('improveStability：取最早改进章，统计之后的引导章', () => {
    const r = improveStability(['2026-08-10', '2026-09-01'], ['2026-08-01', '2026-10-01'], '2026-11-22')
    expect(r.improveDays).toBe(daysBetween('2026-08-10', '2026-11-22'))
    expect(r.relapses).toBe(1)
    expect(improveStability([], [], '2026-11-22').improveDays).toBeUndefined()
  })
})
