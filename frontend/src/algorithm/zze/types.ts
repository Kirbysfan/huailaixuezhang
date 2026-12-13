/**
 * ZZE 核心算法 · 公共类型
 *
 * 依据《ZZE 体系核心算法架构》：
 * - 每一次盖章 = 一条原始结构化记录，Record(C) = 1，永不覆盖、不合并
 * - 统计一律实时汇总 Count(C,T)，不在库里写死当量
 */

/** 三阶：知章 Z / 行章 X / 知行对章 D */
export type StampClass = 'Z' | 'X' | 'D'

/**
 * 章型代码（与算法文档符号一一对应）
 * Z 知章 · Zd2 二叠知章 · Zd3 三叠知章 · Zyd 引导章 · Zgj 改进章
 * X 行章 · Xd2 二叠行章 · Xd3 三叠行章
 * D 知行对章 · Dd2 二叠对章 · Dd3 三叠对章
 */
export type StampTypeCode =
  | 'Z'
  | 'Zd2'
  | 'Zd3'
  | 'Zyd'
  | 'Zgj'
  | 'X'
  | 'Xd2'
  | 'Xd3'
  | 'D'
  | 'Dd2'
  | 'Dd3'

/** 统计端：学校端 / 家庭端（家庭端不参与学校统计，单独统计） */
export type StatsSide = 'school' | 'family'

/** 四角编码 C = i-j-k-l */
export interface FourCorner {
  /** 一级维度 1..7 */
  i: number
  /** 二级指标 1..9 */
  j: number
  /** 三级观测点 1..9 */
  k: number
  /** 扩展/自定义位 0..9（当前恒为 0，但查询逻辑必须带上） */
  l: number
}

/**
 * 七段式原始记录（PDF 算例「系统记录七段式结构化数据」）
 * 一段学生ID · 二段时间 · 三段区域 · 四段学校年级班级姓名 · 五段编码 · 六段初值 · 七段次数
 */
export interface ZzeRawRecord extends FourCorner {
  /** 系统自增序号（全系统顺序号），新建前为空 */
  id?: number | string
  /** 一段：学生 ID，如 320803-XS-000122 */
  studentId: string
  childId: number | string
  /** 二段：记录日期 YYYY-MM-DD */
  recordDate: string
  /** 完整时间戳 ISO */
  recordTime: string
  /** 三段：区划码 + 省/市/区县 */
  regionCode: string
  province: string
  city: string
  district: string
  /** 四段：学校-年级-班级-学生 */
  school: string
  grade: string
  className: string
  classCode?: string
  studentName: string
  /** 统计端 */
  side: StatsSide
  /** 五段：阶 + 章型 + 四角（i/j/k/l 见 FourCorner；行/对章四角恒 0） */
  stampClass: StampClass
  stampType: StampTypeCode
  /** 行章分类 M（0=通用/未分类） */
  m: number
  /** 对章分类 N（0=通用/未分类） */
  n: number
  /** 六段：初值，恒为 1 */
  initValue: 1
  /** 七段：盖章次数，恒为 1 */
  recordCount: 1
  /** 进阶章（10 枚知章自动进阶的行章）：系统外奖励，不纳入统计 */
  isPromotion?: boolean
  /** 改进章所叠盖的引导章记录 Id */
  refRecordId?: number | string
  /** 行章 / 知行对章的授予场景（scenes.ts SceneCode） */
  scene?: string
  /** 场景关联的观测点 i-j-k */
  sceneRef?: string
  /** 来源：virtual 虚拟盖章 / physical 拍照采集 */
  source?: 'virtual' | 'physical'
  /** 识别盖法 1..11（拍照采集时） */
  methodId?: number
  operatorId?: number | string
  operatorRole?: string
  imageUrl?: string
  note?: string
  /** 冷热数据标记（预留，默认 hot） */
  dataTier?: 'hot' | 'cold'
  /** 分片键（预留：区划码-年份） */
  shardKey?: string
}

/** Count(C,T) 的一行：同一 C 在周期 T 内的次数 */
export interface CountRow extends FourCorner {
  stampType: StampTypeCode
  m: number
  n: number
  count: number
}

/** 带层级的权重表：key 可以是 '1-1-1-0' / '1-1-1' / '1-1' / '1' */
export type AlphaTable = Record<string, number>

export interface ZzeParams {
  /** 知章权重：default + 按编码 C（可写到任意层级，越精确越优先） */
  alphaZ: { default: number; byCode?: AlphaTable }
  /** 行章权重：default + 按分类 M */
  alphaX: { default: number; byM?: Record<string, number> }
  /** 对章权重：default + 按分类 N */
  alphaD: { default: number; byN?: Record<string, number> }
  /** 知→行跃迁倍数，默认 10，范围 [5,20] */
  k1: number
  /** 行→对跃迁倍数，默认 10，范围 [5,20] */
  k2: number
  /** 三类当量合成权重，默认 1.0，当前不可调 */
  w1: number
  w2: number
  w3: number
  /** 区域均衡系数，默认 1.0（≠1 需 F 函数，后续另文，本期不参与运算） */
  beta: number
  /** 进阶阈值：每 N 枚知章进阶 1 枚行章（低年级可为 5），系统外奖励 */
  promotionThreshold: number
}

/** 看见努力频次 P */
export interface EffortFrequency {
  /** 知类盖章总频次（含引导、改进） */
  total: number
  /** 常规（优秀）Z */
  excellent: number
  /** 突出 Zd2 */
  outstanding: number
  /** 卓越 Zd3 */
  superb: number
  /** 引导 Zyd */
  guide: number
  /** 改进 Zgj */
  improve: number
}

export interface DimResult {
  i: number
  short: string
  name: string
  track: 'ex' | 'im'
  /** 该维 ZE */
  value: number
  /** 按章型拆分：ZE^sum / ZEd2^sum / ... */
  byType: Partial<Record<StampTypeCode, number>>
  /** 该维盖章次数 */
  count: number
}

export interface TrackResult {
  total: number
  byType: Partial<Record<StampTypeCode, number>>
}

export interface ZzeResult {
  ZE: number
  XE: number
  DE: number
  ZZE: number
  /** 单类型汇总：ZE^sum、ZEd2^sum、XEd3^sum、DE^sum ... */
  byType: Record<StampTypeCode, number>
  /** 各章型盖章次数 */
  countByType: Record<StampTypeCode, number>
  /** 七维 */
  dims: DimResult[]
  /** 显性轨道 X_ex（格致体美劳） */
  explicit: TrackResult
  /** 隐性轨道 Y_im（诚正） */
  implicit: TrackResult
  /** 看见努力频次 */
  p: EffortFrequency
  /** 进阶（系统外奖励，不计入当量） */
  promotion: { threshold: number; base: number; earned: number; recorded: number }
  /** 实际使用的参数 */
  params: ZzeParams
  /** 逐步计算过程，可直接展示 */
  trace: string[]
}
