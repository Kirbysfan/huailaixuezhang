/**
 * ZZE 七段式原始记录仓储（PMIS 表 test_table_hlxz_zze_record）
 *
 * 原则（《ZZE 核心算法架构》第一部分）：
 * - 每次盖章写入一条，Record=1；底层绝不覆盖、不合并
 * - 不写入任何算好的当量；统计时用 GROUP BY 实时得出 Count(C,T)
 * - 查询条件带上学生、时间、编码，便于对 (child_id, record_date, c_code) 建联合索引
 */
import {
  buildC,
  isStampTypeCode,
  stampTypeDef,
  ymd,
  type CountRow,
  type FourCorner,
  type PeriodT,
  type StatsSide,
  type ZzeRawRecord,
} from '@/algorithm/zze'
import { fieldInt, fieldVarchar, n, q, queryBySql, saveRow, TABLES } from './pmis'

export async function saveZzeRecord(r: ZzeRawRecord): Promise<string> {
  return saveRow(TABLES.zzeRecord, {
    student_id: fieldVarchar('学生ID', r.studentId, 40),
    child_id: fieldInt('孩子Id', r.childId),
    class_code: fieldVarchar('班级码', r.classCode || '', 40),
    record_date: fieldVarchar('记录日期', r.recordDate, 10),
    record_time: fieldVarchar('记录时间', r.recordTime, 40),
    region_code: fieldVarchar('区划码', r.regionCode, 12),
    province: fieldVarchar('省', r.province, 40),
    city: fieldVarchar('市', r.city, 40),
    district: fieldVarchar('区县', r.district, 40),
    school: fieldVarchar('学校', r.school, 80),
    grade: fieldVarchar('年级', r.grade, 20),
    class_name: fieldVarchar('班级', r.className, 40),
    student_name: fieldVarchar('学生姓名', r.studentName, 50),
    side: fieldVarchar('统计端', r.side, 10),
    stamp_class: fieldVarchar('阶', r.stampClass, 2),
    stamp_type: fieldVarchar('章型', r.stampType, 6),
    code_i: fieldInt('一级维度i', r.i),
    code_j: fieldInt('二级指标j', r.j),
    code_k: fieldInt('三级观测点k', r.k),
    code_l: fieldInt('扩展位l', r.l),
    c_code: fieldVarchar('复合编码C', buildC(r.stampType, r), 40),
    m_class: fieldInt('行章分类M', r.m || 0),
    n_class: fieldInt('对章分类N', r.n || 0),
    init_value: fieldInt('初值', 1),
    record_count: fieldInt('次数', 1),
    is_promotion: fieldInt('进阶章', r.isPromotion ? 1 : 0),
    ref_record_id: fieldInt('关联引导章Id', r.refRecordId || 0),
    scene: fieldVarchar('授予场景', r.scene || '', 20),
    scene_ref: fieldVarchar('场景观测点', r.sceneRef || '', 12),
    source: fieldVarchar('来源', r.source || '', 20),
    method_id: fieldInt('盖法序号', r.methodId || 0),
    operator_id: fieldVarchar('操作人Id', r.operatorId ?? '', 40),
    operator_role: fieldVarchar('操作人角色', r.operatorRole || '', 20),
    image_url: fieldVarchar('采集图片', r.imageUrl || '', 255),
    note: fieldVarchar('备注', r.note || '', 200),
    data_tier: fieldVarchar('冷热标记', r.dataTier || 'hot', 10),
    shard_key: fieldVarchar('分片键', r.shardKey || '', 30),
  })
}

export interface RecordQuery {
  childIds: (number | string)[]
  side?: StatsSide
  period?: PeriodT
  includePromotion?: boolean
}

function whereOf(f: RecordQuery): string {
  const ids = f.childIds.map((x) => n(x)).join(',') || '0'
  const parts = ['isDel = 0', `child_id in (${ids})`]
  if (f.side) parts.push(`side = ${q(f.side)}`)
  if (!f.includePromotion) parts.push('is_promotion = 0')
  if (f.period) {
    parts.push(`record_date >= ${q(ymd(f.period.start))}`)
    parts.push(`record_date <= ${q(ymd(f.period.end))}`)
  }
  return parts.join(' and ')
}

function toCountRow(x: Record<string, any>, count: number): CountRow | null {
  const type = String(x.stamp_type || '')
  if (!isStampTypeCode(type)) return null
  const cls = stampTypeDef(type).cls
  return {
    stampType: type,
    i: cls === 'Z' ? Number(x.code_i) || 0 : 0,
    j: cls === 'Z' ? Number(x.code_j) || 0 : 0,
    k: cls === 'Z' ? Number(x.code_k) || 0 : 0,
    l: cls === 'Z' ? Number(x.code_l) || 0 : 0,
    m: cls === 'X' ? Number(x.m_class) || 0 : 0,
    n: cls === 'D' ? Number(x.n_class) || 0 : 0,
    count,
  }
}

const GROUP_COLS = 'stamp_type, code_i, code_j, code_k, code_l, m_class, n_class'

/**
 * Count(C,T)：数据库端 GROUP BY 实时汇总；若 PMIS 不支持聚合则退回逐行拉取后本地汇总
 * extra 为附加分组列：record_date（双螺旋时间序列）/ child_id（班级排行），结果放在 key 字段
 */
export async function queryCounts(
  f: RecordQuery,
  extra?: 'record_date' | 'child_id',
): Promise<(CountRow & { key?: string })[]> {
  if (!f.childIds.length) return []
  const cols = extra ? `${GROUP_COLS}, ${extra}` : GROUP_COLS
  try {
    const sql = `select ${cols}, count(*) as cnt from ${TABLES.zzeRecord} where ${whereOf(f)} group by ${cols}`
    const rows = await queryBySql(sql)
    if (rows.length && rows[0].cnt === undefined) throw new Error('no-aggregate')
    return rows
      .map((x) => {
        const r = toCountRow(x, Number(x.cnt) || 0)
        return r ? { ...r, key: extra ? String(x[extra]) : undefined } : null
      })
      .filter(Boolean) as (CountRow & { key?: string })[]
  } catch {
    const sql = `select ${GROUP_COLS}, record_date, child_id from ${TABLES.zzeRecord} where ${whereOf(f)} limit 50000`
    const rows = await queryBySql(sql)
    const map = new Map<string, CountRow & { key?: string }>()
    for (const x of rows) {
      const r = toCountRow(x, 1)
      if (!r) continue
      const key = extra ? String(x[extra]) : undefined
      const id = `${r.stampType}|${r.i}|${r.j}|${r.k}|${r.l}|${r.m}|${r.n}|${key || ''}`
      const hit = map.get(id)
      if (hit) hit.count += 1
      else map.set(id, { ...r, key })
    }
    return [...map.values()]
  }
}

/** 本周期已记录的进阶行章数（只展示） */
export async function countPromotions(f: RecordQuery): Promise<number> {
  if (!f.childIds.length) return 0
  const sql = `select count(*) as cnt from ${TABLES.zzeRecord} where ${whereOf({ ...f, includePromotion: true })} and is_promotion = 1`
  try {
    const rows = await queryBySql(sql)
    return Number(rows[0]?.cnt) || 0
  } catch {
    return 0
  }
}

/** 某孩子某端的引导章（改进章关联用） */
export async function listGuides(
  childId: number | string,
  side: StatsSide,
): Promise<(FourCorner & { id: number | string })[]> {
  const sql = `select Id, code_i, code_j, code_k, code_l from ${TABLES.zzeRecord} where isDel = 0 and child_id = ${n(childId)} and side = ${q(side)} and stamp_type = 'Zyd' order by Id desc limit 200`
  const rows = await queryBySql(sql)
  return rows.map((x) => ({
    id: x.Id,
    i: Number(x.code_i) || 0,
    j: Number(x.code_j) || 0,
    k: Number(x.code_k) || 0,
    l: Number(x.code_l) || 0,
  }))
}

/**
 * 某孩子某端、某观测点 i-j-k 的知章盖章日期（场景天数依据）
 * kinds：正向类（Z/Zd2/Zd3/Zgj，用于连续天数）、改进章、引导章
 */
export async function listCodeDates(
  childId: number | string,
  side: StatsSide,
  ref: Pick<FourCorner, 'i' | 'j' | 'k'>,
  since: string,
): Promise<{ positive: string[]; improve: string[]; guide: string[] }> {
  const sql = `select stamp_type, record_date from ${TABLES.zzeRecord} where isDel = 0 and child_id = ${n(childId)} and side = ${q(side)} and stamp_class = 'Z' and code_i = ${n(ref.i)} and code_j = ${n(ref.j)} and code_k = ${n(ref.k)} and record_date >= ${q(since)} order by record_date limit 5000`
  const rows = await queryBySql(sql)
  return splitCodeDates(rows.map((x) => ({ stampType: String(x.stamp_type), date: String(x.record_date) })))
}

export function splitCodeDates(rows: { stampType: string; date: string }[]) {
  const out = { positive: [] as string[], improve: [] as string[], guide: [] as string[] }
  for (const r of rows) {
    if (r.stampType === 'Zyd') out.guide.push(r.date)
    else {
      out.positive.push(r.date)
      if (r.stampType === 'Zgj') out.improve.push(r.date)
    }
  }
  return out
}
