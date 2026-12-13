/**
 * ZZE 统计服务：把「当前用户 / 孩子 + 周期 T + 统计端」变成页面要用的统计快照
 *
 * 数据流：原始记录（PMIS 或演示算例）→ Count(C,T) → 算法引擎 → PeriodStatsSnapshot
 * 所有数字实时计算，不读任何预存当量。
 */
import {
  aggregateCounts,
  buildRawRecord,
  clampPeriod,
  computeZze,
  filterRecords,
  improveStability,
  normalizeStamp,
  sceneDef,
  streakDays,
  splitBuckets,
  ymd,
  type CountRow,
  type NormalizedStamp,
  type PeriodT,
  type SceneCode,
  type SceneEvidence,
  type StampInput,
  type StatsSide,
  type StudentContext,
  type ZzeParams,
  type ZzeRawRecord,
  type ZzeResult,
} from '@/algorithm/zze'
import { ZZE_CONFIG } from '@/config/zze'
import {
  emptySnapshot,
  fiveEduOf,
  periodToday,
  type HelixSeriesPoint,
  type PeriodRange,
  type PeriodStatsSnapshot,
  type ReportGrain,
  type ZeDimStat,
} from '@/constants/periodStats'
import { buildExampleRecords, EXAMPLE_STUDENT } from '@/constants/zzeExample'
import type { ChildRow, SessionUser } from '@/types/user'
import { getStorage, setStorage } from '@/utils/storage'
import { getCurrentChild, listChildrenByClassCode } from './childRepo'
import { getLocalSession } from './session'
import { loadParams, type ParamScope } from './zzeParamRepo'
import { countPromotions, listCodeDates, listGuides, queryCounts, saveZzeRecord, splitCodeDates } from './zzeRecordRepo'

// ---------------------------------------------------------------- 统计端偏好

const SIDE_KEY = 'zze_stats_side'

export function getStatsSide(): StatsSide {
  return getStorage<StatsSide>(SIDE_KEY, ZZE_CONFIG.defaultSide) === 'family' ? 'family' : 'school'
}

export function setStatsSide(side: StatsSide) {
  setStorage(SIDE_KEY, side)
}

export const SIDE_LABEL: Record<StatsSide, string> = { school: '学校端', family: '家庭端' }

// ---------------------------------------------------------------- 学生上下文

const CN_NUM: Record<string, string> = { 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9', 十: '10' }

/** "三年二班" / "三年级2班" / "3年2班" → { grade: 三年级, className: 2班 } */
export function splitGradeClass(raw: string): { grade: string; className: string } {
  const s = String(raw || '').trim()
  const m = /^(.+?)年级?(.+?)班?$/.exec(s)
  if (!m) return { grade: '', className: s }
  const cls = m[2].replace(/班$/, '')
  return { grade: `${m[1]}年级`, className: `${CN_NUM[cls] || cls}班` }
}

export function studentContextFromChild(child: ChildRow): StudentContext {
  const region = ZZE_CONFIG.defaultRegion
  const sid = String(child.student_no || '')
  const studentId = /^\d{6}-XS-\d{6}$/.test(sid)
    ? sid
    : `${region.regionCode}-XS-${String(child.Id).replace(/\D/g, '').padStart(6, '0').slice(-6)}`
  const gc = splitGradeClass(child.class_name)
  return {
    childId: child.Id,
    studentId,
    studentName: child.name,
    school: child.school || '',
    grade: gc.grade,
    className: gc.className,
    classCode: child.class_code || '',
    ...region,
  }
}

// ---------------------------------------------------------------- 统计对象

interface Subject {
  demo: boolean
  user: SessionUser | null
  child: ChildRow | null
  ctx: StudentContext | null
}

async function resolveSubject(): Promise<Subject> {
  const user = getLocalSession()
  if (!user) return { demo: false, user: null, child: null, ctx: null }
  if (String(user.id).startsWith('demo_')) {
    return { demo: true, user, child: null, ctx: EXAMPLE_STUDENT }
  }
  if (user.role !== 'parent') return { demo: false, user, child: null, ctx: null }
  const child = await getCurrentChild(user.id).catch(() => null)
  return { demo: false, user, child, ctx: child ? studentContextFromChild(child) : null }
}

function paramScopeOf(s: Subject, side: StatsSide): ParamScope {
  if (s.demo) return { side, scopeId: 'demo', demo: true }
  if (side === 'school') return { side, scopeId: s.child?.school || '' }
  return { side, scopeId: String(s.child?.parent_id || s.user?.id || '') }
}

function demoRecords(): ZzeRawRecord[] {
  // 不缓存：算例很小；避免 HMR 后仍用旧清单（例如补 2 枚 Z 后页面仍显示 369）
  return buildExampleRecords()
}

// ---------------------------------------------------------------- 计数与计算

async function countsFor(s: Subject, side: StatsSide, period: PeriodT): Promise<{ rows: CountRow[]; promotions: number }> {
  if (s.demo) {
    const rows = aggregateCounts(demoRecords(), { side, period })
    const promotions = filterRecords(demoRecords(), { side, period, includePromotion: true }).filter(
      (r) => r.isPromotion,
    ).length
    return { rows, promotions }
  }
  if (!s.child) return { rows: [], promotions: 0 }
  const q = { childIds: [s.child.Id], side, period }
  const [rows, promotions] = await Promise.all([
    queryCounts(q).catch(() => [] as CountRow[]),
    countPromotions(q),
  ])
  return { rows, promotions }
}

function toPeriod(range: { start: Date; end: Date }): PeriodT & { clamped: boolean } {
  return clampPeriod({ start: range.start, end: range.end }, ZZE_CONFIG.maxQueryYears)
}

function snapshotOf(r: ZzeResult, side: StatsSide, clamped: boolean): PeriodStatsSnapshot {
  const dims: ZeDimStat[] = r.dims.map((d) => ({
    code: d.i,
    short: d.short,
    name: d.name,
    value: d.value,
    track: d.track,
  }))
  const five = fiveEduOf(dims)
  const v = (code: number) => dims.find((d) => d.code === code)?.value || 0
  return {
    zeTotal: r.ZE,
    xeTotal: r.XE,
    deTotal: r.DE,
    zzeTotal: r.ZZE,
    dims,
    explicitTotal: r.explicit.total,
    implicitTotal: r.implicit.total,
    fiveEdu: five,
    bodyMind: { name: '身心健康', value: v(4) + v(5) },
    yangRate: null,
    yinRate: null,
    prevExplicit: null,
    prevImplicit: null,
    classAvgDims: dims.map((d) => ({ name: d.short, me: d.value, avg: d.value })),
    p: r.p,
    promotion: r.promotion,
    side,
    clamped,
    result: r,
  }
}

function rate(now: number, prev: number): number | null {
  if (!prev) return null
  return Math.round(((now - prev) / prev) * 100)
}

export interface LoadOptions {
  side?: StatsSide
  /** 是否计算环比（多一次查询），默认 true */
  withRate?: boolean
  /** 是否计算班级均值（多一次查询），默认 false */
  withClassAvg?: boolean
}

/** 周期统计快照（首页 / ZZE 页 / 七维页 / 报告页共用） */
export async function loadPeriodStats(range: PeriodRange, opts: LoadOptions = {}): Promise<PeriodStatsSnapshot> {
  const side = opts.side || getStatsSide()
  const s = await resolveSubject()
  if (!s.ctx) return emptySnapshot(side)
  const period = toPeriod(range)
  const [{ rows, promotions }, pv] = await Promise.all([
    countsFor(s, side, period),
    loadParams(paramScopeOf(s, side)),
  ])
  const result = computeZze(rows, { params: pv.params, promotionRecorded: promotions })
  const snap = snapshotOf(result, side, period.clamped)

  if (opts.withRate !== false) {
    const span = period.end.getTime() - period.start.getTime()
    const prevEnd = new Date(period.start.getTime() - 1)
    const prevStart = new Date(prevEnd.getTime() - span)
    const prev = await countsFor(s, side, { start: prevStart, end: prevEnd })
    const pr = computeZze(prev.rows, { params: pv.params, withTrace: false })
    snap.yangRate = rate(result.explicit.total, pr.explicit.total)
    snap.yinRate = rate(result.implicit.total, pr.implicit.total)
    snap.prevExplicit = pr.explicit.total
    snap.prevImplicit = pr.implicit.total
  }

  if (opts.withClassAvg && !s.demo && s.child?.class_code) {
    try {
      const mates = await listChildrenByClassCode(s.child.class_code)
      const ids = mates.map((m) => m.Id)
      if (ids.length) {
        const all = await queryCounts({ childIds: ids, side, period })
        const cr = computeZze(all, { params: pv.params, withTrace: false })
        snap.classAvgDims = snap.dims.map((d) => ({
          name: d.short,
          me: d.value,
          avg: Math.round(((cr.dims.find((x) => x.i === d.code)?.value || 0) / ids.length) * 10) / 10,
        }))
      }
    } catch {
      /* 班级均值失败不影响个人统计 */
    }
  }
  return snap
}

/** 双螺旋时间序列：按周 / 月 / 年切分，阳线=显性轨道累计、阴线=隐性轨道累计 */
export async function loadHelixSeries(grain: ReportGrain, side?: StatsSide): Promise<HelixSeriesPoint[]> {
  const sd = side || getStatsSide()
  const s = await resolveSubject()
  if (!s.ctx) return []
  const today = periodToday()
  const g = grain === '按月' ? 'month' : grain === '按年' ? 'year' : 'week'
  const start =
    g === 'week'
      ? new Date(today.getFullYear(), today.getMonth(), 1)
      : g === 'month'
        ? new Date(today.getFullYear(), today.getMonth() - 5, 1)
        : new Date(today.getFullYear() - (ZZE_CONFIG.maxQueryYears - 1), 0, 1)
  const end =
    g === 'week'
      ? new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59)
      : new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
  const period = toPeriod({ start, end })
  const pv = await loadParams(paramScopeOf(s, sd))

  let dated: (CountRow & { key?: string })[]
  if (s.demo) {
    dated = filterRecords(demoRecords(), { side: sd, period }).map((r) => ({
      ...aggregateCounts([r])[0],
      key: r.recordDate,
    }))
  } else if (s.child) {
    dated = await queryCounts({ childIds: [s.child.Id], side: sd, period }, 'record_date').catch(() => [])
  } else dated = []

  let yang = 0
  let yin = 0
  return splitBuckets(period, g).map((b) => {
    const from = ymd(b.start)
    const to = ymd(b.end)
    const rows = dated.filter((r) => (r.key || '') >= from && (r.key || '') <= to)
    const r = computeZze(rows, { params: pv.params, withTrace: false })
    yang += r.explicit.total
    yin += r.implicit.total
    return { label: b.label, yang: Math.round(yang * 10) / 10, yin: Math.round(yin * 10) / 10 }
  })
}

/** 一批孩子的 ZZE（班级排行 / 学生管理用），一次 GROUP BY child_id 查询 */
export async function zzeByChildren(
  children: ChildRow[],
  range?: { start: Date; end: Date },
  side: StatsSide = 'school',
): Promise<Map<string, ZzeResult>> {
  const out = new Map<string, ZzeResult>()
  if (!children.length) return out
  const period = range ? toPeriod(range) : toPeriod({ start: new Date(2000, 0, 1), end: new Date() })
  const rows = await queryCounts({ childIds: children.map((c) => c.Id), side, period }, 'child_id').catch(() => [])
  const scopeCache = new Map<string, Partial<ZzeParams>>()
  for (const c of children) {
    const scope: ParamScope =
      side === 'school' ? { side, scopeId: c.school || '' } : { side, scopeId: String(c.parent_id) }
    const key = `${scope.side}:${scope.scopeId}`
    if (!scopeCache.has(key)) scopeCache.set(key, (await loadParams(scope)).params)
    const mine = rows.filter((r) => String(r.key) === String(c.Id))
    out.set(String(c.Id), computeZze(mine, { params: scopeCache.get(key), withTrace: false }))
  }
  return out
}

/** 演示数据（算例）的 ZZE，供演示账号的班级列表等使用 */
export function demoExampleZze(side: StatsSide = 'school'): ZzeResult {
  return computeZze(aggregateCounts(demoRecords(), { side }))
}

// ---------------------------------------------------------------- 盖章写入

export interface StampContext {
  child: ChildRow
  user: SessionUser
  side: StatsSide
  source: 'virtual' | 'physical'
}

/** 场景输入：页面只给场景、关联观测点、项目天数；连续天数 / 闭环天数由记录实时算出 */
export interface SceneInput {
  scene?: SceneCode | ''
  ref?: { i: number; j: number; k: number }
  projectDays?: number
}

/**
 * 算场景依据：同一观测点连续盖章天数、改进闭环稳定天数
 * 查询窗口取 ZZE 三年运算窗口；演示账号用算例记录
 */
export async function sceneEvidenceFor(
  sc: Pick<StampContext, 'child' | 'side'> & { demo?: boolean },
  input: SceneInput,
  today = ymd(periodToday()),
): Promise<SceneEvidence> {
  const def = sceneDef(input.scene)
  const ev: SceneEvidence = { ref: input.ref, projectDays: input.projectDays }
  if (!def?.evidence || def.evidence === 'project' || !input.ref) return ev
  const since = `${Number(today.slice(0, 4)) - ZZE_CONFIG.maxQueryYears}${today.slice(4)}`
  let dates: { positive: string[]; improve: string[]; guide: string[] }
  try {
    if (sc.demo) {
      const r = input.ref
      dates = splitCodeDates(
        demoRecords()
          .filter((x) => x.side === sc.side && x.stampClass === 'Z' && x.i === r.i && x.j === r.j && x.k === r.k)
          .map((x) => ({ stampType: x.stampType, date: x.recordDate })),
      )
    } else {
      dates = await listCodeDates(sc.child.Id, sc.side, input.ref, since)
    }
  } catch {
    return ev
  }
  if (def.evidence === 'streak') ev.streakDays = streakDays(dates.positive, today)
  else Object.assign(ev, improveStability(dates.improve, dates.guide, today))
  return ev
}

/** 第一步：规则校验（不写库），返回规范化结果供页面展示警告 / 让用户确认 */
export async function prepareZzeStamp(
  sc: StampContext,
  input: Omit<StampInput, 'side' | 'priorGuides' | 'scene' | 'sceneEvidence'> & SceneInput,
): Promise<NormalizedStamp> {
  const { scene, ref, projectDays, ...rest } = input
  const needGuides = rest.methodId === 3 || rest.legacy?.knowKind?.includes('改进') || rest.stampType === 'Zgj'
  const priorGuides = needGuides ? await listGuides(sc.child.Id, sc.side).catch(() => undefined) : undefined
  const sceneEvidence = scene ? await sceneEvidenceFor(sc, { scene, ref, projectDays }) : undefined
  return normalizeStamp({ ...rest, side: sc.side, priorGuides, scene, sceneEvidence })
}

/** 第二步：写入一条七段式原始记录 */
export async function commitZzeStamp(
  sc: StampContext,
  ns: NormalizedStamp,
  extra: { imageUrl?: string; note?: string; methodId?: number } = {},
): Promise<string> {
  if (!ns.ok) throw new Error(ns.errors.join('；') || '盖章数据不合法')
  const rec = buildRawRecord(ns, studentContextFromChild(sc.child), {
    side: sc.side,
    source: sc.source,
    methodId: extra.methodId,
    operatorId: sc.user.id,
    operatorRole: sc.user.role,
    imageUrl: extra.imageUrl,
    note: extra.note,
  })
  return saveZzeRecord(rec)
}

/** 单条记录的当量（只用于“本次 +N ZE”的提示文案，不入库） */
export function previewEquivalent(ns: NormalizedStamp, params?: Partial<ZzeParams>): { value: number; unit: 'ZE' | 'XE' | 'DE' } {
  const r = computeZze(
    [{ stampType: ns.stampType, ...ns.corner, m: ns.m, n: ns.n, count: 1 }],
    { params, withTrace: false },
  )
  const unit = ns.cls === 'Z' ? 'ZE' : ns.cls === 'X' ? 'XE' : 'DE'
  return { value: ns.isPromotion ? 0 : unit === 'ZE' ? r.ZE : unit === 'XE' ? r.XE : r.DE, unit }
}
