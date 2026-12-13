/**
 * 统计周期 + 统计快照类型。
 * 当量数据一律由 ZZE 算法引擎实时计算（services/zzeStats.ts），此处不再放占位数字。
 */
import type { EffortFrequency, ZzeResult } from '@/algorithm/zze'
import { getLocalSession } from '@/services/session'
import { EXAMPLE_TODAY } from './zzeExample'

export type PeriodPreset = '本月' | '上月' | '本周' | '上周' | '自定义'
/** 报告页统计粒度（文档：按周默认） */
export type ReportGrain = '按周' | '按月' | '按年' | '自定义'
export type StatsScope = '个人' | '班级' | '年级' | '学校' | '区域'

export interface PeriodRange {
  preset: PeriodPreset
  start: Date
  end: Date
  days: number
}

export interface ZeDimStat {
  code: number
  short: string
  name: string
  value: number
  track: 'ex' | 'im'
}

export interface PeriodStatsSnapshot {
  zeTotal: number
  xeTotal: number
  deTotal: number
  zzeTotal: number
  dims: ZeDimStat[]
  explicitTotal: number
  implicitTotal: number
  fiveEdu: { name: string; value: number }[]
  bodyMind: { name: string; value: number }
  /** 环比增速占位 */
  yangRate: number | null
  yinRate: number | null
  /** 上期显 / 隐当量（环比分母） */
  prevExplicit: number | null
  prevImplicit: number | null
  /** 班级均值（雷达基准线） */
  classAvgDims: { name: string; me: number; avg: number }[]
  /** 看见努力频次 P */
  p: EffortFrequency
  /** 进阶行章（系统外奖励，不计入当量） */
  promotion: { threshold: number; base: number; earned: number; recorded: number }
  /** 统计端 */
  side: 'school' | 'family'
  /** 周期是否被 3 年限制截断 */
  clamped: boolean
  /** 引擎完整结果（含逐步计算过程 trace） */
  result: ZzeResult | null
}

export interface HelixSeriesPoint {
  label: string
  yang: number
  yin: number
}

/** 演示「今天」锚点：使「本周」正好是《ZZE 算法实例》那一周（2026-11-02 ~ 11-08） */
export const DEMO_TODAY = EXAMPLE_TODAY

/** 统计用的「今天」：演示账号用演示锚点，正式账号用真实日期 */
export function periodToday(): Date {
  const u = getLocalSession()
  return u && String(u.id).startsWith('demo_') ? DEMO_TODAY : new Date()
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function endOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

function daysBetween(start: Date, end: Date) {
  const s = startOfDay(start).getTime()
  const e = startOfDay(end).getTime()
  return Math.max(1, Math.round((e - s) / 86400000) + 1)
}

function mondayOf(d: Date) {
  const x = startOfDay(d)
  const day = x.getDay()
  const diff = day === 0 ? -6 : 1 - day
  x.setDate(x.getDate() + diff)
  return x
}

export function resolvePeriod(
  preset: PeriodPreset,
  custom?: { start: Date; end: Date },
  today: Date = periodToday(),
): PeriodRange {
  const t = startOfDay(today)
  if (preset === '自定义' && custom) {
    const start = startOfDay(custom.start)
    const end = endOfDay(custom.end)
    return { preset, start, end, days: daysBetween(start, end) }
  }
  if (preset === '上月') {
    const start = new Date(t.getFullYear(), t.getMonth() - 1, 1)
    const end = endOfDay(new Date(t.getFullYear(), t.getMonth(), 0))
    return { preset, start, end, days: daysBetween(start, end) }
  }
  if (preset === '本周') {
    const start = mondayOf(t)
    const end = endOfDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6))
    return { preset, start, end, days: daysBetween(start, end) }
  }
  if (preset === '上周') {
    const thisMon = mondayOf(t)
    const start = new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 7)
    const end = endOfDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6))
    return { preset, start, end, days: daysBetween(start, end) }
  }
  const start = new Date(t.getFullYear(), t.getMonth(), 1)
  const end = endOfDay(new Date(t.getFullYear(), t.getMonth() + 1, 0))
  return { preset: '本月', start, end, days: daysBetween(start, end) }
}

export function formatPeriodLabel(range: PeriodRange) {
  const fmt = (d: Date) =>
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
  let info = {
    period: `当前统计周期：${fmt(range.start)}-${fmt(range.end)}（${range.preset}）`,
    total: `共 ${range.days} 天`,
    based: `本月你在“格、致”维度积累扎实，值得肯定；美育维度相对偏低，建议多留意生活中的美与表达，让五育发展更均衡。
`
  }
  // return `当前统计周期：${fmt(range.start)}-${fmt(range.end)}（${range.preset}）｜ 共 ${range.days} 天`
  return info;
}

/** 七维配色：维度 3/4 蓝，1/2/5/6/7 黄（文档强制） */
export function dimStrokeColor(code: number) {
  // return code === 3 || code === 4 ? '#2563eb' : '#f59e0b'
  switch (code) {
    case 1:
      return '#f59e0b'
    case 2:
      return '#e17100'
    case 3:
      return '#2563eb'
    case 4:
      return '#00a6f4'
    case 5:
      return '#ffb900'
    case 6:
      return '#f0b100'
    case 7:
      return '#fdc700'
    default:
      return '#9ca3af'
  }
}

/** 空快照（加载前的初始值） */
export function emptySnapshot(side: 'school' | 'family' = 'school'): PeriodStatsSnapshot {
  const dims: ZeDimStat[] = [
    { code: 1, short: '格', name: '格物', value: 0, track: 'ex' },
    { code: 2, short: '致', name: '致知', value: 0, track: 'ex' },
    { code: 3, short: '诚', name: '诚意', value: 0, track: 'im' },
    { code: 4, short: '正', name: '正心', value: 0, track: 'im' },
    { code: 5, short: '体', name: '体育', value: 0, track: 'ex' },
    { code: 6, short: '美', name: '美育', value: 0, track: 'ex' },
    { code: 7, short: '劳', name: '劳育', value: 0, track: 'ex' },
  ]
  return {
    zeTotal: 0,
    xeTotal: 0,
    deTotal: 0,
    zzeTotal: 0,
    dims,
    explicitTotal: 0,
    implicitTotal: 0,
    fiveEdu: fiveEduOf(dims),
    bodyMind: { name: '身心健康', value: 0 },
    yangRate: null,
    yinRate: null,
    prevExplicit: null,
    prevImplicit: null,
    classAvgDims: dims.map((d) => ({ name: d.short, me: 0, avg: 0 })),
    p: { total: 0, excellent: 0, outstanding: 0, superb: 0, guide: 0, improve: 0 },
    promotion: { threshold: 10, base: 0, earned: 0, recorded: 0 },
    side,
    clamped: false,
    result: null,
  }
}

/** 七维 → 五育并举 + 身心健康（映射关系见 FIVE_EDU_MAP_COPY.links；顺序与七维图外环一致） */
export function fiveEduOf(dims: ZeDimStat[]): { name: string; value: number }[] {
  const v = (code: number) => dims.find((d) => d.code === code)?.value || 0
  return [
    { name: '智育', value: v(1) + v(2) },
    { name: '德育', value: v(3) },
    { name: '心理健康', value: v(4) },
    { name: '体育', value: v(5) },
    { name: '美育', value: v(6) },
    { name: '劳育', value: v(7) },
  ]
}

/** 三项占比凑满 100（末项取差，避免 39+47+15=101） */
export function splitThreePct(a: number, b: number, c: number, total?: number) {
  const t = total && total > 0 ? total : a + b + c || 1
  const pa = Math.round((a / t) * 100)
  const pb = Math.round((b / t) * 100)
  const pc = Math.max(0, 100 - pa - pb)
  return [pa, pb, pc] as const
}
export function splitFivePct(a: number, b: number, c: number, d: number, e: number,total?: number) {
  const t = total && total > 0 ? total : a + b + c + d + e || 1
  const pa = Math.round((a / t) * 100)
  const pb = Math.round((b / t) * 100)
  const pc = Math.round((c / t) * 100)
  const pd = Math.round((d / t) * 100)
  const pe = Math.max(0, 100 - pa - pb - pc - pd)
  return [pa, pb, pc, pd, pe] as const
}
export const PERIOD_OPTIONS: PeriodPreset[] = ['本月', '上月', '本周', '上周', '自定义']
export const REPORT_GRAIN_OPTIONS: ReportGrain[] = ['按周', '按月', '按年', '自定义']
export const STATS_SCOPE_OPTIONS: StatsScope[] = ['个人', '班级', '年级', '学校', '区域']
export const SCOPE_AVAILABLE: StatsScope[] = ['个人', '班级']

/** 五育映射固定文案（文档要求照抄） */
export const FIVE_EDU_MAP_COPY = {
  title: '七维框架与五育并举+身心健康映射关系',
  items: [
    {
      short: '格物',
      text: '探索与体验，主动接触新事物、观察自然、动手实验； (对应：智育的过程)',
    },
    {
      short: '致知',
      text: '成果与收获，习得新知、掌握技能、解决具体问题； (对应：智育的结果)',
    },
    {
      short: '诚意',
      text: '美德与担当，真诚与守信，主动分担家务、诚实守信、关爱他人； (对应：德育)',
    },
    {
      short: '正心',
      text: '情绪与觉察，积极心态与自我认知，觉察情绪波动、主动调节、表达内心感受； (对应：心理健康)',
    },
    {
      short: '体育',
      text: '运动与健康，坚持体育锻炼、规律作息、健康饮食；',
    },
    {
      short: '美育',
      text: '审美与创造，欣赏艺术、手工创作、发现生活之美；',
    },
    {
      short: '劳育',
      text: '劳动与技能，烹饪、整理房间、参与真实的社会生产劳动。',
    },
  ],
  links: [
    '德育 映射 诚意（诚）',
    '智育 映射 格物（格）+ 致知（致）',
    '体育 映射 体',
    '美育 映射 美',
    '劳育 映射 劳',
    '心理健康 映射 正心（正）',
    '身心健康 映射 正心（正）+ 体',
  ],
}

export const HELIX_FOOTNOTE =
  '阳线（黄）对应「显性轨道」（格、致、体、美、劳）；阴线（蓝）对应「隐性轨道」（诚、正）。二者同构，共同构成「显隐双轨」理论，旨在直观呈现成长复利。'
