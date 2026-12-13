/**
 * 参数层：默认值、合法性校验、α_C 的层级查找
 *
 * 文档约束：
 * - α > 0；=1 基准、>1 强化、0<α<1 弱化、=0 不允许；默认 1.0
 * - k1、k2 默认 10，可调范围 5 ≤ k ≤ 20（依据 PDF 注 4；架构参数总览表写「当前不可调」，以 PDF 为准）
 * - w1=w2=w3=1.0，学校、家庭均不可调
 * - β 默认 1.0；≠1 需 F 函数（后续另文），本期不参与运算
 * - 调参间隔 ≥ 90 天；调后覆盖（实时汇总，无需迁移原始数据）
 * - 调参权限：仅学校最高权限（role=school）可调学校端参数；家长、教师不可调。
 *   依据 PDF 注 4 结尾「参数调节仅为学校最高权限者开放」（已拍板选项 2；注 4 前半「学校、家庭动态可调」作废）。
 *   家庭端统计使用默认参数（α=1、k=10），本期不单独开放家庭端调参。
 */
import type { FourCorner, ZzeParams } from './types'

export const PARAM_LIMITS = {
  kMin: 5,
  kMax: 20,
  /** 两次调参的最小间隔（天） */
  minIntervalDays: 90,
} as const

export function defaultParams(): ZzeParams {
  return {
    alphaZ: { default: 1, byCode: {} },
    alphaX: { default: 1, byM: {} },
    alphaD: { default: 1, byN: {} },
    k1: 10,
    k2: 10,
    w1: 1,
    w2: 1,
    w3: 1,
    beta: 1,
    promotionThreshold: 10,
  }
}

/** 合并部分参数（深合并 α 表） */
export function mergeParams(base: ZzeParams, patch?: Partial<ZzeParams>): ZzeParams {
  if (!patch) return base
  return {
    ...base,
    ...patch,
    alphaZ: {
      default: patch.alphaZ?.default ?? base.alphaZ.default,
      byCode: { ...(base.alphaZ.byCode || {}), ...(patch.alphaZ?.byCode || {}) },
    },
    alphaX: {
      default: patch.alphaX?.default ?? base.alphaX.default,
      byM: { ...(base.alphaX.byM || {}), ...(patch.alphaX?.byM || {}) },
    },
    alphaD: {
      default: patch.alphaD?.default ?? base.alphaD.default,
      byN: { ...(base.alphaD.byN || {}), ...(patch.alphaD?.byN || {}) },
    },
  }
}

/** 校验参数，返回问题列表（空 = 合法） */
export function validateParams(p: ZzeParams): string[] {
  const errs: string[] = []
  const alphaOk = (v: number, label: string) => {
    if (!Number.isFinite(v) || v <= 0) errs.push(`${label} 必须 > 0（=0 不允许）`)
  }
  alphaOk(p.alphaZ.default, 'α_Z 默认值')
  alphaOk(p.alphaX.default, 'α_X 默认值')
  alphaOk(p.alphaD.default, 'α_D 默认值')
  Object.entries(p.alphaZ.byCode || {}).forEach(([k, v]) => alphaOk(v, `α_C(${k})`))
  Object.entries(p.alphaX.byM || {}).forEach(([k, v]) => alphaOk(v, `α_X(M=${k})`))
  Object.entries(p.alphaD.byN || {}).forEach(([k, v]) => alphaOk(v, `α_D(N=${k})`))
  for (const key of ['k1', 'k2'] as const) {
    const v = p[key]
    if (!Number.isFinite(v) || v < PARAM_LIMITS.kMin || v > PARAM_LIMITS.kMax) {
      errs.push(`${key} 须在 ${PARAM_LIMITS.kMin}–${PARAM_LIMITS.kMax} 之间`)
    }
  }
  if (p.w1 !== 1 || p.w2 !== 1 || p.w3 !== 1) errs.push('w1/w2/w3 当前固定为 1.0，不可调')
  if (p.beta !== 1) errs.push('β≠1 需区域加权函数 F（后续开发），当前必须为 1.0')
  if (!(p.promotionThreshold >= 1)) errs.push('进阶阈值须 ≥ 1')
  return errs
}

/**
 * α_C 层级查找：精确 C → i-j-k → i-j → i → 默认
 * 文档中 α_C 按复合编码设置，也提到 α_i（维度权重），层级查找把两种写法统一起来
 */
export function alphaForCode(p: ZzeParams, c: FourCorner): number {
  const t = p.alphaZ.byCode || {}
  const keys = [`${c.i}-${c.j}-${c.k}-${c.l}`, `${c.i}-${c.j}-${c.k}`, `${c.i}-${c.j}`, `${c.i}`]
  for (const k of keys) if (t[k] != null) return t[k]
  return p.alphaZ.default
}

export function alphaForM(p: ZzeParams, m: number): number {
  const t = p.alphaX.byM || {}
  return t[String(m)] ?? p.alphaX.default
}

export function alphaForN(p: ZzeParams, n: number): number {
  const t = p.alphaD.byN || {}
  return t[String(n)] ?? p.alphaD.default
}

/** 距上次调参是否已满 90 天 */
export function canAdjustParams(lastChangedAt: Date | string | null | undefined, now = new Date()): {
  ok: boolean
  nextAllowed: Date | null
} {
  if (!lastChangedAt) return { ok: true, nextAllowed: null }
  const last = new Date(lastChangedAt)
  if (Number.isNaN(last.getTime())) return { ok: true, nextAllowed: null }
  const next = new Date(last.getTime() + PARAM_LIMITS.minIntervalDays * 86400000)
  return { ok: now.getTime() >= next.getTime(), nextAllowed: next }
}
