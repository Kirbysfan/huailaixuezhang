/**
 * 盖章输入规范化：把「虚拟盖章 / 拍照识别」的结果统一转成算法章型 + 复合编码，并做规则校验
 *
 * 这是“依靠算法精确识别”的落点——识别模型给出的结果必须过这一层才允许入库：
 * 1. 盖法序号 → 算法章型（Z / Zd2 / Zd3 / Zyd / Zgj / X / Xd2 / Xd3 / D / Dd2 / Dd3）
 * 2. 识别到的知章 / 行章枚数与盖法表不一致 → 需人工确认
 * 3. 知章：四角编码必须在《全编码体系》内；不在则给出易混数字纠正候选，需人工确认
 * 4. 行章 / 对章：不读四角编码（只用 M / N 分类，当前为 0），识别到的数字丢弃
 * 5. 改进章：必须叠盖在同编码的引导章上；找不到对应引导章 → 需人工确认
 * 6. 单枚行章 = 「每 10 枚知章自动进阶」的进阶章 → 标记为进阶，不纳入统计
 *    （选了「阶段性目标」等场景的单枚行章不是进阶章，正常计入）
 * 7. 行章 / 知行对章按《盖印技术标准》校验授予场景（荣誉、阶段达成、重大节点），见 scenes.ts
 * 8. 右下角扩展位（个性化编码）非 0 → 需人工确认
 */
import { checkCode, type CodeCheck } from './codeCatalog'
import { buildC } from './codec'
import { checkScene, type SceneCode, type SceneEvidence } from './scenes'
import { stampTypeByMethod, stampTypeDef, stampTypeFromLegacy } from './stampTypes'
import type { FourCorner, StampClass, StampTypeCode, StatsSide, ZzeRawRecord } from './types'

export interface StampInput {
  side: StatsSide
  /** 拍照识别：盖法序号 1–11 */
  methodId?: number
  /** 虚拟盖章：旧字段 */
  legacy?: { stampType: string; knowKind?: string; stackKind?: string }
  /** 也可直接给章型 */
  stampType?: StampTypeCode
  /** 四角数字（左上=i，右上=j，左下=k，右下=l），读不到为 null */
  corners?: { tl?: number | null; tr?: number | null; bl?: number | null; br?: number | null }
  /** 识别服务读到的枚数（用于一致性校验） */
  observed?: { zhi?: number; xing?: number; confidence?: number }
  /** 该孩子已有的引导章（用于改进章关联） */
  priorGuides?: (FourCorner & { id: number | string })[]
  /** 显式指定是否进阶章；不传则单枚行章默认视为进阶章 */
  promotion?: boolean
  m?: number
  n?: number
  /** 识别置信度低于该值需人工确认，默认 0.6 */
  minConfidence?: number
  /** 行章 / 知行对章的授予场景 */
  scene?: SceneCode | ''
  /** 场景依据（连续天数、闭环天数、项目天数、关联观测点） */
  sceneEvidence?: SceneEvidence
}

export interface NormalizedStamp {
  stampType: StampTypeCode
  cls: StampClass
  corner: FourCorner
  m: number
  n: number
  c: string
  isPromotion: boolean
  refRecordId?: number | string
  /** 授予场景（行章 / 对章） */
  scene?: SceneCode
  /** 场景关联的观测点 i-j-k */
  sceneRef?: string
  codeCheck: CodeCheck | null
  /** 可以入库（没有硬错误） */
  ok: boolean
  /** 建议人工确认（有疑点但不阻断） */
  needsConfirm: boolean
  /** 硬错误：阻断入库 */
  errors: string[]
  /** 提示 */
  warnings: string[]
}

function digit(v: number | null | undefined): number | null {
  if (v === null || v === undefined) return null
  const n = Number(v)
  return Number.isInteger(n) && n >= 0 && n <= 9 ? n : null
}

export function normalizeStamp(input: StampInput): NormalizedStamp {
  const errors: string[] = []
  const warnings: string[] = []
  let needsConfirm = false

  // 1. 章型
  let stampType: StampTypeCode | undefined = input.stampType
  if (!stampType && input.methodId) {
    const def = stampTypeByMethod(input.methodId)
    if (def) stampType = def.code
    else errors.push(`无法识别的盖法序号 ${input.methodId}（应为 1–11）`)
  }
  if (!stampType && input.legacy) {
    stampType = stampTypeFromLegacy(input.legacy.stampType, input.legacy.knowKind, input.legacy.stackKind)
  }
  if (!stampType) {
    errors.push('缺少盖法 / 章型')
    stampType = 'Z'
  }
  const def = stampTypeDef(stampType)

  // 2. 枚数一致性
  const obs = input.observed
  if (obs && (obs.zhi != null || obs.xing != null)) {
    const zhi = Number(obs.zhi ?? def.zhi)
    const xing = Number(obs.xing ?? def.xing)
    const zhiOk = zhi === def.zhi || (def.zhiAccept || []).includes(zhi)
    if (!zhiOk || xing !== def.xing) {
      needsConfirm = true
      const expect = def.zhiAccept?.length
        ? `知${def.zhi}（画面可见总数）或知${def.zhiAccept.join('/')}（本次新增）·行${def.xing}`
        : `知${def.zhi}·行${def.xing}`
      warnings.push(`识别枚数（知${zhi}·行${xing}）与「${def.name}」应有枚数（${expect}）不一致，请核对盖法`)
    }
  }
  if (obs?.confidence != null && obs.confidence < (input.minConfidence ?? 0.6)) {
    needsConfirm = true
    warnings.push(`识别置信度 ${Math.round(obs.confidence * 100)}% 偏低，请人工核对`)
  }

  // 3/4. 四角编码
  let corner: FourCorner = { i: 0, j: 0, k: 0, l: 0 }
  let codeCheck: CodeCheck | null = null
  const cs = input.corners || {}
  if (def.usesCode) {
    const i = digit(cs.tl)
    const j = digit(cs.tr)
    const k = digit(cs.bl)
    const l = digit(cs.br) ?? 0 // 右下扩展位常不填，按 0
    if (i === null || j === null || k === null) {
      errors.push('知章四角编码不完整（左上、右上、左下必须有数字）')
      corner = { i: i ?? 0, j: j ?? 0, k: k ?? 0, l }
    } else {
      corner = { i, j, k, l }
      codeCheck = checkCode(input.side, corner)
      if (!codeCheck.valid) {
        needsConfirm = true
        warnings.push(...codeCheck.issues)
        if (codeCheck.suggestions.length) {
          warnings.push(
            '可能是：' +
              codeCheck.suggestions
                .map((s) => `${s.i}-${s.j}-${s.k}（${s.info.pointText.slice(0, 16)}）`)
                .join('；'),
          )
        }
        if (!(corner.i >= 1 && corner.i <= 7)) errors.push(`一级维度必须是 1–7，当前为 ${corner.i}`)
      } else if (corner.l !== 0) {
        // 右下角为个性化特色编码（《使用说明书》第八部分），通用体系恒 0，非 0 一律人工确认
        needsConfirm = true
        warnings.push(`右下角扩展位 l=${corner.l}：通用编码体系为 0，仅个性化定制编码才非 0，请确认`)
      }
    }
  } else {
    // 全 0 视为未填；有非 0 数字才提示
    const anyDigit = [cs.tl, cs.tr, cs.bl, cs.br].some((v) => (digit(v) ?? 0) > 0)
    if (anyDigit) warnings.push(`${def.name}不使用四角编码，识别到的数字已忽略（按 M/N 分类计数）`)
  }

  // 5. 改进章关联引导章
  let refRecordId: number | string | undefined
  if (stampType === 'Zgj') {
    const guide = (input.priorGuides || []).find(
      (g) => g.i === corner.i && g.j === corner.j && g.k === corner.k && g.l === corner.l,
    )
    if (guide) refRecordId = guide.id
    else if (input.priorGuides) {
      needsConfirm = true
      warnings.push(`未找到编码 ${corner.i}-${corner.j}-${corner.k} 的引导章，改进章应叠盖在引导章上`)
    }
  }

  // 7. 授予场景（行章 / 知行对章）
  const sc = checkScene(input.side, stampType, input.scene || undefined, input.sceneEvidence)
  errors.push(...sc.errors)
  warnings.push(...sc.warnings)
  if (sc.needsConfirm) needsConfirm = true

  // 6. 进阶章：显式指定 > 场景 > 单枚行章默认视为进阶
  const isPromotion = input.promotion ?? sc.isPromotion ?? stampType === 'X'
  if (isPromotion) warnings.push('进阶行章：作为系统外奖励，不纳入当量统计')
  const ref = input.sceneEvidence?.ref

  const m = def.cls === 'X' ? Number(input.m || 0) : 0
  const n = def.cls === 'D' ? Number(input.n || 0) : 0
  return {
    stampType,
    cls: def.cls,
    corner,
    m,
    n,
    c: buildC(stampType, { ...corner, m, n }),
    isPromotion,
    refRecordId,
    scene: def.cls !== 'Z' && input.scene ? input.scene : undefined,
    sceneRef: def.cls !== 'Z' && input.scene && ref ? `${ref.i}-${ref.j}-${ref.k}` : undefined,
    codeCheck,
    ok: errors.length === 0,
    needsConfirm,
    errors,
    warnings,
  }
}

/** 学生与区域上下文（七段式第 1、3、4 段） */
export interface StudentContext {
  childId: number | string
  studentId: string
  studentName: string
  school: string
  grade: string
  className: string
  classCode?: string
  regionCode: string
  province: string
  city: string
  district: string
}

/** 规范化结果 + 学生上下文 → 七段式原始记录 */
export function buildRawRecord(
  ns: NormalizedStamp,
  ctx: StudentContext,
  extra: {
    side: StatsSide
    at?: Date
    source?: 'virtual' | 'physical'
    methodId?: number
    operatorId?: number | string
    operatorRole?: string
    imageUrl?: string
    note?: string
  },
): ZzeRawRecord {
  const at = extra.at || new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  const recordDate = `${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}`
  return {
    studentId: ctx.studentId,
    childId: ctx.childId,
    recordDate,
    recordTime: at.toISOString(),
    regionCode: ctx.regionCode,
    province: ctx.province,
    city: ctx.city,
    district: ctx.district,
    school: ctx.school,
    grade: ctx.grade,
    className: ctx.className,
    classCode: ctx.classCode,
    studentName: ctx.studentName,
    side: extra.side,
    stampClass: ns.cls,
    stampType: ns.stampType,
    ...ns.corner,
    m: ns.m,
    n: ns.n,
    initValue: 1,
    recordCount: 1,
    isPromotion: ns.isPromotion,
    refRecordId: ns.refRecordId,
    scene: ns.scene,
    sceneRef: ns.sceneRef,
    source: extra.source,
    methodId: extra.methodId ?? stampTypeDef(ns.stampType).methodId,
    operatorId: extra.operatorId,
    operatorRole: extra.operatorRole,
    imageUrl: extra.imageUrl,
    note: extra.note,
    dataTier: 'hot',
    shardKey: `${ctx.regionCode}-${at.getFullYear()}`,
  }
}
