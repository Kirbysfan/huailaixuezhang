/**
 * 盖章场景（授予场景）→ 章型
 *
 * 依据《知行对章盖印通用技术标准 V1.0》二、三、四节及补充说明、《使用说明书》第四部分：
 * - 知章只记录日常积累，不参与荣誉和节点的确认
 * - 行章：日常进阶（单枚，进阶章）；班级荣誉 → 二叠；年级荣誉 → 三叠；
 *   家庭端：学校荣誉映射、连续 21 天同一观测点 → 二叠、连续 90 天 → 三叠、
 *   7 天以上家庭项目 → 二叠、引导到改进闭环稳定 21 天以上 → 三叠、阶段性目标 → 行章（可按层级叠盖）
 * - 知行对章：学期末重大成长节点 → 1 枚；校级荣誉 → 上下叠盖两枚；区县级及以上校外荣誉 → 三叠；
 *   家庭端：学校荣誉映射、闭环稳定 90 天以上 → 1 枚、1 个月以上家庭项目 / 学习目标 → 1 枚、重大成长节点 → 1 枚
 * - 知行对章不适用于日常行为记录，仅在重大节点使用
 *
 * 本模块为纯函数：天数依据（连续天数、闭环天数、项目天数）由调用方从记录里算好后传入
 */
import { stampTypeDef } from './stampTypes'
import type { FourCorner, StampClass, StampTypeCode, StatsSide } from './types'

export type SceneCode =
  | 'promotion'
  | 'stage_goal'
  | 'class_honor'
  | 'grade_honor'
  | 'habit21'
  | 'habit90'
  | 'project7'
  | 'improve21'
  | 'term_end'
  | 'school_honor'
  | 'county_honor'
  | 'improve90'
  | 'project30'
  | 'milestone'
  | 'map_class_honor'
  | 'map_grade_honor'
  | 'map_term_end'
  | 'map_school_honor'
  | 'map_county_honor'

/** 天数依据的类型 */
export type EvidenceKind = 'streak' | 'improve' | 'project'

export interface SceneDef {
  code: SceneCode
  cls: Exclude<StampClass, 'Z'>
  name: string
  sides: StatsSide[]
  /** 标准规定的章型 */
  stampType: StampTypeCode
  /** 允许的章型（阶段性目标可按优秀/突出/卓越叠盖） */
  allowed: StampTypeCode[]
  /** 进阶章：系统外奖励，不计入当量 */
  promotion?: boolean
  /** 需要的天数依据 */
  evidence?: EvidenceKind
  minDays?: number
  /** 依据（文档出处） */
  basis: string
}

export const SCENES: SceneDef[] = [
  // ── 行章 ──
  { code: 'promotion', cls: 'X', name: '日常进阶（每 10 枚知章）', sides: ['school', 'family'], stampType: 'X', allowed: ['X'], promotion: true, basis: '技术标准 二：紧挨第 10 枚知章右侧盖一枚行章' },
  { code: 'class_honor', cls: 'X', name: '班级荣誉', sides: ['school'], stampType: 'Xd2', allowed: ['Xd2'], basis: '技术标准 二：获得班级荣誉时，行章左右叠盖 2 枚' },
  { code: 'grade_honor', cls: 'X', name: '年级荣誉', sides: ['school'], stampType: 'Xd3', allowed: ['Xd3'], basis: '技术标准 二：获得年级荣誉时，行章品字形叠盖 3 枚' },
  { code: 'map_class_honor', cls: 'X', name: '学校荣誉映射 · 班级荣誉', sides: ['family'], stampType: 'Xd2', allowed: ['Xd2'], basis: '技术标准 二：学校获得的行章回到家庭端以同样方式确认' },
  { code: 'map_grade_honor', cls: 'X', name: '学校荣誉映射 · 年级荣誉', sides: ['family'], stampType: 'Xd3', allowed: ['Xd3'], basis: '技术标准 二：学校获得的行章回到家庭端以同样方式确认' },
  { code: 'habit21', cls: 'X', name: '连续 21 天同一观测点（习惯初步形成）', sides: ['family'], stampType: 'Xd2', allowed: ['Xd2'], evidence: 'streak', minDays: 21, basis: '技术标准 二：连续 21 天在同一行为观测点上盖章，行章叠盖 2 枚' },
  { code: 'habit90', cls: 'X', name: '连续 90 天同一观测点（习惯稳定固化）', sides: ['family'], stampType: 'Xd3', allowed: ['Xd3'], evidence: 'streak', minDays: 90, basis: '技术标准 二：连续 90 天在同一行为观测点上盖章，行章叠盖 3 枚' },
  { code: 'project7', cls: 'X', name: '完成 7 天以上家庭项目', sides: ['family'], stampType: 'Xd2', allowed: ['Xd2'], evidence: 'project', minDays: 7, basis: '技术标准 二：完成持续 7 天以上的家庭项目，行章左右叠盖 2 枚' },
  { code: 'improve21', cls: 'X', name: '引导→改进闭环稳定 21 天以上', sides: ['family'], stampType: 'Xd3', allowed: ['Xd3'], evidence: 'improve', minDays: 21, basis: '技术标准 二：完成从引导到改进的闭环并持续稳定超过 21 天，行章叠盖 3 枚' },
  { code: 'stage_goal', cls: 'X', name: '达成阶段性目标', sides: ['family'], stampType: 'X', allowed: ['X', 'Xd2', 'Xd3'], basis: '使用说明书 第四部分：达成阶段性目标时家长可盖行章一枚；补充说明 二：按优秀-突出-卓越叠盖' },
  // ── 知行对章 ──
  { code: 'term_end', cls: 'D', name: '学期末重大成长节点', sides: ['school'], stampType: 'D', allowed: ['D'], basis: '技术标准 三：每学期末，全体学生均可获得一枚知行对章' },
  { code: 'school_honor', cls: 'D', name: '校级荣誉（三好学生、优秀班干部等）', sides: ['school'], stampType: 'Dd2', allowed: ['Dd2'], basis: '技术标准 三：获得校级荣誉时，知行对章上下叠盖两枚' },
  { code: 'county_honor', cls: 'D', name: '区县级及以上校外荣誉', sides: ['school'], stampType: 'Dd3', allowed: ['Dd3'], basis: '技术标准补充说明 三：区县级及以上校外荣誉，知行对章上下三叠盖' },
  { code: 'map_term_end', cls: 'D', name: '学校荣誉映射 · 学期末节点', sides: ['family'], stampType: 'D', allowed: ['D'], basis: '技术标准 三：学校获得的知行对章回到家庭端以同样方式确认' },
  { code: 'map_school_honor', cls: 'D', name: '学校荣誉映射 · 校级荣誉', sides: ['family'], stampType: 'Dd2', allowed: ['Dd2'], basis: '技术标准 三：学校获得的知行对章回到家庭端以同样方式确认' },
  { code: 'map_county_honor', cls: 'D', name: '学校荣誉映射 · 区县级及以上荣誉', sides: ['family'], stampType: 'Dd3', allowed: ['Dd3'], basis: '技术标准 三 + 补充说明 三：学校获得的知行对章回到家庭端以同样方式确认' },
  { code: 'improve90', cls: 'D', name: '引导→改进闭环稳定 90 天以上', sides: ['family'], stampType: 'D', allowed: ['D'], evidence: 'improve', minDays: 90, basis: '技术标准 三：闭环并持续稳定超过 90 天，家庭端授予知行对章一枚' },
  { code: 'project30', cls: 'D', name: '完成 1 个月以上家庭项目 / 学习目标', sides: ['family'], stampType: 'D', allowed: ['D'], evidence: 'project', minDays: 30, basis: '技术标准 三：完成持续一个月以上的家庭项目或学习目标，授予知行对章一枚' },
  { code: 'milestone', cls: 'D', name: '家庭重大成长节点 / 标志性事件', sides: ['family'], stampType: 'D', allowed: ['D'], basis: '使用说明书 第四部分：重大突破或标志性事件后，知章与行章左右叠盖 50%' },
]

const BY_CODE = new Map(SCENES.map((s) => [s.code, s]))

export function sceneDef(code: SceneCode | string | undefined | null): SceneDef | undefined {
  return code ? BY_CODE.get(code as SceneCode) : undefined
}

/** 某端、某阶可选的场景 */
export function scenesFor(side: StatsSide, cls?: StampClass): SceneDef[] {
  return SCENES.filter((s) => s.sides.includes(side) && (!cls || s.cls === cls))
}

/** 场景依据：天数由调用方算好 */
export interface SceneEvidence {
  /** 关联的行为观测点（连续天数、改进闭环用） */
  ref?: Pick<FourCorner, 'i' | 'j' | 'k'>
  /** 同一观测点连续盖章天数 */
  streakDays?: number
  /** 改进章之后至今的天数（闭环稳定天数） */
  improveDays?: number
  /** 改进之后同一观测点又出现的引导章数（允许少量反复，只提示） */
  relapses?: number
  /** 家庭项目持续天数 */
  projectDays?: number
}

export interface SceneCheck {
  errors: string[]
  warnings: string[]
  needsConfirm: boolean
  /** 场景是否把本次行章判为进阶章；undefined 表示场景未指定 */
  isPromotion?: boolean
}

/**
 * 章型 × 场景校验
 * - 知章不参与荣誉 / 节点确认：选了场景 → 硬错误
 * - 场景不属于该端 / 阶 → 硬错误
 * - 知行对章未选场景 → 需人工确认（不适用于日常记录）
 * - 叠盖行章未选场景 → 提示
 * - 章型与标准规定不符 → 需人工确认（实物已按纸面盖下时以纸面为准）
 * - 天数不足 → 需人工确认（21/90 天为实践参考，可按个体放宽）
 */
export function checkScene(
  side: StatsSide,
  stampType: StampTypeCode,
  scene: SceneCode | string | undefined | null,
  ev: SceneEvidence = {},
): SceneCheck {
  const out: SceneCheck = { errors: [], warnings: [], needsConfirm: false }
  const def = stampTypeDef(stampType)
  const sc = sceneDef(scene)

  if (scene && !sc) {
    out.errors.push(`未知的盖章场景：${scene}`)
    return out
  }

  if (def.cls === 'Z') {
    if (sc) out.errors.push('知章只记录日常积累，不参与荣誉和节点的确认；请改选行章或知行对章')
    return out
  }

  if (!sc) {
    if (def.cls === 'D') {
      out.needsConfirm = true
      out.warnings.push('知行对章不适用于日常行为记录，仅在重大节点使用；请选择授予场景（学期末、校级荣誉等）')
    } else if (stampType !== 'X') {
      out.warnings.push('行章叠盖用于荣誉或阶段达成，建议选择对应场景')
    }
    return out
  }

  if (sc.cls !== def.cls) {
    out.errors.push(`「${sc.name}」应盖${sc.cls === 'X' ? '行章' : '知行对章'}，当前为${def.name}`)
    return out
  }
  if (!sc.sides.includes(side)) {
    out.errors.push(`「${sc.name}」只适用于${sc.sides.includes('school') ? '学校端' : '家庭端'}`)
    return out
  }
  out.isPromotion = !!sc.promotion

  if (!sc.allowed.includes(stampType)) {
    out.needsConfirm = true
    out.warnings.push(`按标准「${sc.name}」应盖${stampTypeDef(sc.stampType).name}，当前为${def.name}，请核对`)
  }

  if (sc.evidence && sc.minDays) {
    const days =
      sc.evidence === 'streak' ? ev.streakDays : sc.evidence === 'improve' ? ev.improveDays : ev.projectDays
    const what =
      sc.evidence === 'streak'
        ? '同一观测点连续盖章'
        : sc.evidence === 'improve'
          ? '改进闭环后持续稳定'
          : '家庭项目持续'
    if ((sc.evidence === 'streak' || sc.evidence === 'improve') && !ev.ref) {
      out.needsConfirm = true
      out.warnings.push(`「${sc.name}」需要指定关联的行为观测点（四角编码 i-j-k）`)
    } else if (days == null) {
      out.needsConfirm = true
      out.warnings.push(
        sc.evidence === 'improve'
          ? `观测点 ${ev.ref!.i}-${ev.ref!.j}-${ev.ref!.k} 没有改进章记录，无法确认「引导→改进」闭环，请核对`
          : `缺少${what}天数，无法核对「${sc.name}」`,
      )
    } else if (days < sc.minDays) {
      out.needsConfirm = true
      out.warnings.push(
        `${what} ${days} 天，未达 ${sc.minDays} 天（${sc.minDays} 天为实践参考，可按孩子情况适当放宽，请确认）`,
      )
    }
    if (sc.evidence === 'improve' && (ev.relapses || 0) > 0) {
      out.warnings.push(`改进后同一观测点又出现 ${ev.relapses} 次引导章（持续稳定允许少量反复，请结合实际判断）`)
    }
  }
  return out
}

/** 两个 YYYY-MM-DD 之间相差的天数（b - a） */
export function daysBetween(a: string, b: string): number {
  const ta = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))
  const tb = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))
  return Math.round((tb - ta) / 86400000)
}

/**
 * 同一观测点的连续盖章天数：从 today（今天没盖则从昨天）往回数，日期不断即连续
 * @param gapTolerance 允许中断的天数（默认 0，严格连续）
 */
export function streakDays(dates: string[], today: string, gapTolerance = 0): number {
  const set = new Set(dates.map((d) => String(d).slice(0, 10)))
  if (!set.size) return 0
  const shift = (d: string, n: number) => {
    const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 86400000)
    return t.toISOString().slice(0, 10)
  }
  let cur = set.has(today) ? today : shift(today, -1)
  if (!set.has(cur)) return 0
  const first = cur
  let last = cur
  let gap = 0
  while (true) {
    cur = shift(cur, -1)
    if (set.has(cur)) {
      last = cur
      gap = 0
    } else if (++gap > gapTolerance) break
  }
  return daysBetween(last, first) + 1
}

/**
 * 改进闭环稳定天数：同一观测点最早一枚改进章到 today 的天数，及之后出现的引导章数
 */
export function improveStability(
  improveDates: string[],
  guideDates: string[],
  today: string,
): { improveDays?: number; relapses: number } {
  const sorted = [...improveDates].map((d) => String(d).slice(0, 10)).sort()
  if (!sorted.length) return { relapses: 0 }
  const from = sorted[0]
  const relapses = guideDates.filter((d) => String(d).slice(0, 10) > from).length
  return { improveDays: daysBetween(from, today), relapses }
}
