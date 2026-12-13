/**
 * 11 种盖法 ↔ 算法章型对照表
 *
 * 依据《盖法说明》（序号 1–11）与《ZZE 核心算法架构》当量层公式：
 *   ZE  类：Z^cz · 倍数 · α_C · Count
 *   XE  类：X^cz · 倍数 · k1 · α · Count
 *   DE  类：D^cz · 倍数 · k1 · k2 · α · Count
 * 倍数：正向 1、二叠 2、三叠 3、引导 0（只计频次）、改进 2（1G 计 2ZE）
 */
import type { StampClass, StampTypeCode } from './types'

export interface StampTypeDef {
  code: StampTypeCode
  cls: StampClass
  /** 盖法序号（盖法说明表 1–11） */
  methodId: number
  name: string
  /** 叠章倍数（公式中的 1/2/3/0/2） */
  multiplier: number
  /**
   * 识别画面里应看到的知章 / 行章枚数（用于识别结果一致性校验）
   * 改进章：画面可见 2 枚（原引导章 + 本次叠盖的 1 枚正向章）
   */
  zhi: number
  xing: number
  /** 识别枚数可接受的其它取值（改进章：只数本次新增的 1 枚也算对） */
  zhiAccept?: number[]
  /**
   * 进阶计数用的「知章枚数」：每 10 枚知章进阶 1 枚行章（低年级 5 枚）
   * 依《使用说明书》第五部分「二叠算一次获得两枚、三叠算三枚」，引导章、改进章各算本次盖下的 1 枚；
   * 按此口径 PDF 算例 32+2+1+2+3 = 40 枚 → 进阶 4 枚，与实盖一致
   */
  pieces: number
  /** 是否读取四角编码 */
  usesCode: boolean
  /** 频次 P 分类 */
  freq?: 'excellent' | 'outstanding' | 'superb' | 'guide' | 'improve'
}

export const STAMP_TYPES: StampTypeDef[] = [
  { code: 'Z', cls: 'Z', methodId: 1, name: '正向章（知章）', multiplier: 1, zhi: 1, xing: 0, pieces: 1, usesCode: true, freq: 'excellent' },
  { code: 'Zyd', cls: 'Z', methodId: 2, name: '引导章（知章）', multiplier: 0, zhi: 1, xing: 0, pieces: 1, usesCode: true, freq: 'guide' },
  { code: 'Zgj', cls: 'Z', methodId: 3, name: '改进章（知章）', multiplier: 2, zhi: 2, xing: 0, zhiAccept: [1], pieces: 1, usesCode: true, freq: 'improve' },
  { code: 'Zd2', cls: 'Z', methodId: 4, name: '知章二叠章', multiplier: 2, zhi: 2, xing: 0, pieces: 2, usesCode: true, freq: 'outstanding' },
  { code: 'Zd3', cls: 'Z', methodId: 5, name: '知章三叠章', multiplier: 3, zhi: 3, xing: 0, pieces: 3, usesCode: true, freq: 'superb' },
  { code: 'X', cls: 'X', methodId: 6, name: '行章', multiplier: 1, zhi: 0, xing: 1, pieces: 0, usesCode: false },
  { code: 'Xd2', cls: 'X', methodId: 7, name: '行章二叠章', multiplier: 2, zhi: 0, xing: 2, pieces: 0, usesCode: false },
  { code: 'Xd3', cls: 'X', methodId: 8, name: '行章三叠章', multiplier: 3, zhi: 0, xing: 3, pieces: 0, usesCode: false },
  { code: 'D', cls: 'D', methodId: 9, name: '知行对章', multiplier: 1, zhi: 1, xing: 1, pieces: 0, usesCode: false },
  { code: 'Dd2', cls: 'D', methodId: 10, name: '知行对章二叠章', multiplier: 2, zhi: 2, xing: 2, pieces: 0, usesCode: false },
  { code: 'Dd3', cls: 'D', methodId: 11, name: '知行对章三叠章', multiplier: 3, zhi: 3, xing: 3, pieces: 0, usesCode: false },
]

export const STAMP_TYPE_CODES: StampTypeCode[] = STAMP_TYPES.map((t) => t.code)

const BY_CODE = new Map(STAMP_TYPES.map((t) => [t.code, t]))
const BY_METHOD = new Map(STAMP_TYPES.map((t) => [t.methodId, t]))

export function stampTypeDef(code: StampTypeCode): StampTypeDef {
  const d = BY_CODE.get(code)
  if (!d) throw new Error(`未知章型：${code}`)
  return d
}

export function isStampTypeCode(v: unknown): v is StampTypeCode {
  return BY_CODE.has(v as StampTypeCode)
}

export function stampTypeByMethod(methodId: number): StampTypeDef | undefined {
  return BY_METHOD.get(Number(methodId))
}

/** 章型中文阶名：知章 / 行章 / 对章（用于 C 串前缀） */
export function classLabel(cls: StampClass): string {
  return cls === 'Z' ? '知章' : cls === 'X' ? '行章' : '对章'
}

/**
 * 旧版虚拟盖章字段（stamp_type + know_kind + stack_kind）→ 章型
 * stamp_type: know | do | combo；know_kind: 正向章/引导章/改进章；stack_kind: 无/二叠章/三叠章
 */
export function stampTypeFromLegacy(
  stampType: string,
  knowKind?: string,
  stackKind?: string,
): StampTypeCode {
  const stack = String(stackKind || '')
  const d = stack.includes('三') ? 3 : stack.includes('二') ? 2 : 1
  if (stampType === 'combo') return d === 3 ? 'Dd3' : d === 2 ? 'Dd2' : 'D'
  if (stampType === 'do') return d === 3 ? 'Xd3' : d === 2 ? 'Xd2' : 'X'
  if (String(knowKind || '').includes('引导')) return 'Zyd'
  if (String(knowKind || '').includes('改进')) return 'Zgj'
  return d === 3 ? 'Zd3' : d === 2 ? 'Zd2' : 'Z'
}

/** 章型 → 旧版 stamp_type（know/do/combo），供旧列表展示 */
export function legacyStampType(code: StampTypeCode): 'know' | 'do' | 'combo' {
  const cls = stampTypeDef(code).cls
  return cls === 'Z' ? 'know' : cls === 'X' ? 'do' : 'combo'
}
