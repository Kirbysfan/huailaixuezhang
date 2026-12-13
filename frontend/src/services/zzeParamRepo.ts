/**
 * ZZE 参数版本仓储（PMIS 表 test_table_hlxz_zze_param）
 *
 * - 学校端、家庭端各自一套参数槽位；按 scope_type + scope_id 区分
 * - 写入权限：saveParams 要求 operator.role === 'school'，且 scope.side === 'school'；
 *   家庭端本期不开放调参。页面（mine / zzeParams）另有入口与退回限制，仓储再断言一层。
 * - 字段过滤：pickAdjustable 只写入 αZ/αX/αD、k1、k2、promotionThreshold；
 *   w1/w2/w3 与 β 写不进库（除 validateParams 拒非 1 之外的第二层保护）
 * - 每次调参新增一行（版本号 +1），不改旧行；读取取最新一行
 * - 原始盖章记录永不改动；调参后统计实时按新参数计算，即「调后覆盖前面数据」
 * - 两次调参间隔 ≥ 90 天
 * - 演示账号的参数只存在本地，不写 PMIS
 */
import {
  canAdjustParams,
  defaultParams,
  mergeParams,
  validateParams,
  type StatsSide,
  type ZzeParams,
} from '@/algorithm/zze'
import { getStorage, setStorage } from '@/utils/storage'
import { fieldInt, fieldVarchar, n, q, queryBySql, saveRow, TABLES } from './pmis'

export interface ParamScope {
  side: StatsSide
  /** 学校端：学校名称；家庭端：家长账号 Id */
  scopeId: string
  demo?: boolean
}

export interface ParamVersion {
  params: ZzeParams
  version: number
  changedAt: string | null
  operator: string
}

const LOCAL_KEY = 'zze_params_demo'

/** PMIS 会把形如 JSON 的字符串字段直接解析成对象返回，这里两种都兼容 */
function parseJson(v: unknown): Partial<ZzeParams> {
  if (v && typeof v === 'object') return v as Partial<ZzeParams>
  try {
    return JSON.parse(String(v || '{}'))
  } catch {
    return {}
  }
}

function localKey(scope: ParamScope) {
  return `${scope.side}:${scope.scopeId}`
}

/**
 * 参数里只保存可调部分：α、k1、k2、进阶阈值。
 * 故意不带 w1/w2/w3、β——即使调用方塞进 params，也不会进 params_json。
 */
export function pickAdjustable(p: ZzeParams): Partial<ZzeParams> {
  return {
    alphaZ: p.alphaZ,
    alphaX: p.alphaX,
    alphaD: p.alphaD,
    k1: p.k1,
    k2: p.k2,
    promotionThreshold: p.promotionThreshold,
  }
}

/** 写入前身份断言（页面限制之外的仓储层） */
export function assertCanSaveParams(
  scope: ParamScope,
  operator: { id: string; name: string; role: string },
): void {
  if (operator.role !== 'school') {
    throw new Error('参数调节仅对学校最高权限开放')
  }
  if (scope.side !== 'school') {
    throw new Error('本期仅允许调整学校端参数；家庭端使用默认参数')
  }
}

export async function loadParams(scope: ParamScope): Promise<ParamVersion> {
  const base: ParamVersion = { params: defaultParams(), version: 0, changedAt: null, operator: '' }
  // 家庭端恒用默认参数：既无调参权限，也不应读到历史遗留的 family 记录（如早期 demo 存过的值）。
  // 所有读路径（统计、班级排行、参数页）都在此收口，避免各处重复判断。
  if (scope.side === 'family') return base
  if (!scope.scopeId) return base
  if (scope.demo) {
    const all = getStorage<Record<string, ParamVersion>>(LOCAL_KEY, {})
    const hit = all[localKey(scope)]
    return hit ? { ...hit, params: mergeParams(defaultParams(), hit.params) } : base
  }
  try {
    const sql = `select * from ${TABLES.zzeParam} where isDel = 0 and scope_type = ${q(scope.side)} and scope_id = ${q(scope.scopeId)} order by Id desc limit 1`
    const rows = await queryBySql(sql)
    const row = rows[0]
    if (!row) return base
    const patch = parseJson(row.params_json) as Partial<ZzeParams>
    return {
      params: mergeParams(defaultParams(), patch),
      version: Number(row.version) || 0,
      changedAt: String(row.effective_from || '') || null,
      operator: String(row.operator_name || ''),
    }
  } catch {
    // 参数表未建或读取失败：按默认参数运算，不影响统计
    return base
  }
}

export async function saveParams(
  scope: ParamScope,
  params: ZzeParams,
  operator: { id: string; name: string; role: string },
  now = new Date(),
): Promise<ParamVersion> {
  assertCanSaveParams(scope, operator)
  const errs = validateParams(params)
  if (errs.length) throw new Error(errs.join('；'))
  const current = await loadParams(scope)
  const gate = canAdjustParams(current.changedAt, now)
  if (!gate.ok) {
    const d = gate.nextAllowed!
    throw new Error(`距上次调参不足 90 天，${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} 后可再次调整`)
  }
  const next: ParamVersion = {
    params: mergeParams(defaultParams(), pickAdjustable(params)),
    version: current.version + 1,
    changedAt: now.toISOString(),
    operator: operator.name,
  }
  if (scope.demo) {
    const all = getStorage<Record<string, ParamVersion>>(LOCAL_KEY, {})
    all[localKey(scope)] = next
    setStorage(LOCAL_KEY, all)
    return next
  }
  await saveRow(TABLES.zzeParam, {
    scope_type: fieldVarchar('参数端', scope.side, 10),
    scope_id: fieldVarchar('参数归属', scope.scopeId, 80),
    version: fieldInt('版本号', next.version),
    k1: fieldVarchar('k1', String(params.k1), 10),
    k2: fieldVarchar('k2', String(params.k2), 10),
    alpha_default: fieldVarchar('α默认', String(params.alphaZ.default), 10),
    params_json: fieldVarchar('参数JSON', JSON.stringify(pickAdjustable(params)), 2000),
    effective_from: fieldVarchar('生效时间', next.changedAt, 40),
    operator_id: fieldVarchar('操作人Id', operator.id, 40),
    operator_name: fieldVarchar('操作人', operator.name, 50),
  })
  return next
}

/** 参数变更历史（只读） */
export async function listParamHistory(scope: ParamScope, limit = 20): Promise<ParamVersion[]> {
  if (scope.demo) {
    const cur = await loadParams(scope)
    return cur.version ? [cur] : []
  }
  try {
    const sql = `select * from ${TABLES.zzeParam} where isDel = 0 and scope_type = ${q(scope.side)} and scope_id = ${q(scope.scopeId)} order by Id desc limit ${n(limit)}`
    const rows = await queryBySql(sql)
    return rows.map((row) => ({
      params: mergeParams(defaultParams(), parseJson(row.params_json)),
      version: Number(row.version) || 0,
      changedAt: String(row.effective_from || '') || null,
      operator: String(row.operator_name || ''),
    }))
  } catch {
    return []
  }
}
