/**
 * 服务层口径：学生 ID、年级班级拆分、场景依据记录拆分（需要 tests/setup.ts 里的 uni 垫片）
 */
import { describe, expect, it } from 'vitest'
import { splitGradeClass, studentContextFromChild } from '@/services/zzeStats'
import { splitCodeDates } from '@/services/zzeRecordRepo'
import type { ChildRow } from '@/types/user'

const child = (over: Partial<ChildRow>): ChildRow =>
  ({
    Id: 17,
    parent_id: 3,
    name: '测试',
    avatar_text: '测',
    student_no: '',
    school: '淮安实验小学',
    class_name: '三年二班',
    class_code: 'HA-G3-02',
    card_no: 'C1',
    tag: '',
    is_current: 1,
    created_at: '',
    ...over,
  }) as ChildRow

describe('年级班级拆分', () => {
  it.each([
    ['三年二班', '三年级', '2班'],
    ['三年级2班', '三年级', '2班'],
    ['3年2班', '3年级', '2班'],
    ['一年级(1)班', '一年级', '(1)班'],
  ])('%s → %s / %s', (raw, grade, cls) => {
    expect(splitGradeClass(raw)).toEqual({ grade, className: cls })
  })
  it('无法拆分时整段作班级', () => expect(splitGradeClass('火箭班')).toEqual({ grade: '', className: '火箭班' }))
})

describe('学生 ID', () => {
  it('学号符合 区划码-XS-6位 时直接用', () => {
    expect(studentContextFromChild(child({ student_no: '320803-XS-000122' })).studentId).toBe('320803-XS-000122')
  })
  it('否则按 320803-XS-{孩子Id 补 6 位} 生成', () => {
    expect(studentContextFromChild(child({ student_no: '20260302015' })).studentId).toBe('320803-XS-000017')
  })
  it('区域默认 320803 江苏省淮安市淮安区', () => {
    const c = studentContextFromChild(child({}))
    expect([c.regionCode, c.province, c.city, c.district]).toEqual(['320803', '江苏省', '淮安市', '淮安区'])
  })
})

describe('场景依据：记录拆分', () => {
  it('引导章单列；改进章同时计入正向和改进', () => {
    const r = splitCodeDates([
      { stampType: 'Z', date: '2026-11-01' },
      { stampType: 'Zyd', date: '2026-11-02' },
      { stampType: 'Zgj', date: '2026-11-03' },
      { stampType: 'Zd2', date: '2026-11-04' },
    ])
    expect(r.positive).toEqual(['2026-11-01', '2026-11-03', '2026-11-04'])
    expect(r.improve).toEqual(['2026-11-03'])
    expect(r.guide).toEqual(['2026-11-02'])
  })
})
