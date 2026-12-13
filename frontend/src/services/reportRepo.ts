/**
 * 家长端成长报告：知行融合度、建议、班级排行
 * 全部基于 ZZE 七段式原始记录 + 算法引擎实时计算（不再累加旧表 value_num）
 */
import { buildRawRecord, normalizeStamp } from '@/algorithm/zze'
import { DIMENSIONS } from '@/constants/dimensions'
import { buildExampleRecords } from '@/constants/zzeExample'
import { resolvePeriod } from '@/constants/periodStats'
import { getCurrentChild, listChildrenByClassCode } from './childRepo'
import { saveZzeRecord } from './zzeRecordRepo'
import { getStatsSide, loadPeriodStats, studentContextFromChild, zzeByChildren } from './zzeStats'

export type ReportMode = 'month' | 'term' | 'dim'

export interface ReportBundle {
  months: string[]
  growth: number[]
  rate: number[]
  fusion: { knowStrong: number; doStrong: number; balance: number }
  dims: { name: string; me: number; norm?: number }[]
  advice: string
  totalZze: number
  ranks: { av: string; name: string; zze: string; me: boolean }[]
}

/** 统计窗口：月度 = 本月；学期 / 维度 = 近 6 个月 */
function rangeOf(mode: ReportMode) {
  const month = resolvePeriod('本月')
  if (mode === 'month') return month
  const start = new Date(month.end.getFullYear(), month.end.getMonth() - 5, 1)
  return { ...month, start }
}

async function buildClassRanks(
  ownerId: string | number,
  childName: string | undefined,
  myZze: number,
  range: { start: Date; end: Date },
): Promise<ReportBundle['ranks']> {
  const me = {
    av: (childName || '我').slice(0, 1),
    name: childName ? `${childName}（我）` : '我',
    zze: String(myZze),
    me: true,
  }
  try {
    const child = await getCurrentChild(ownerId)
    const classCode = child?.class_code?.trim()
    if (!classCode) return [me]
    const classmates = (await listChildrenByClassCode(classCode)).slice(0, 60)
    // 班级排行看学校端（家庭端不参与学校统计）
    const zze = await zzeByChildren(classmates, range, 'school')
    const ranks = classmates.map((c) => {
      const isMe = String(c.Id) === String(child?.Id)
      return {
        av: c.avatar_text || c.name.slice(0, 1),
        name: isMe ? `${c.name}（我）` : c.name,
        zze: String(zze.get(String(c.Id))?.ZZE ?? 0),
        me: isMe,
      }
    })
    ranks.sort((a, b) => Number(b.zze) - Number(a.zze))
    if (!ranks.some((r) => r.me)) ranks.unshift(me)
    return ranks.slice(0, 10)
  } catch {
    return [me]
  }
}

export async function buildParentReport(
  ownerId: string | number,
  childName?: string,
  mode: ReportMode = 'month',
): Promise<ReportBundle> {
  const range = rangeOf(mode)
  const side = getStatsSide()
  const snap = await loadPeriodStats({ ...range, preset: '自定义', days: 0 }, { side, withRate: false })
  const r = snap.result

  // 知行融合度：按三阶盖章次数占比（知 / 行 / 对）
  const c = r?.countByType
  const know = c ? c.Z + c.Zd2 + c.Zd3 + c.Zyd + c.Zgj : 0
  const doAct = c ? c.X + c.Xd2 + c.Xd3 : 0
  const combo = c ? c.D + c.Dd2 + c.Dd3 : 0
  const totalActs = Math.max(1, know + doAct + combo)
  const knowStrong = Math.round((know / totalActs) * 100)
  const doStrong = Math.round((doAct / totalActs) * 100)
  const balance = Math.max(0, 100 - knowStrong - doStrong)

  const maxDim = Math.max(1, ...snap.dims.map((d) => d.value))
  let dims = DIMENSIONS.map((d) => {
    const v = snap.dims.find((x) => x.code === d.code)?.value || 0
    return { name: d.name, me: v ? Math.max(10, Math.round((v / maxDim) * 90)) : 0 }
  })
  if (mode === 'dim') dims = [...dims].sort((a, b) => b.me - a.me)

  let advice = '暂无足够盖章数据。请先完成虚拟盖章或实体采集，再查看成长分析。'
  if (r && r.p.total + doAct + combo > 0) {
    const sorted = [...snap.dims].sort((a, b) => b.value - a.value)
    const top = sorted[0]
    const weak = sorted.filter((d) => d.value === 0).map((d) => d.short)
    advice = `本期 ZZE=${r.ZZE}（ZE ${r.ZE} · XE ${r.XE} · DE ${r.DE}），看见努力 ${r.p.total} 次。${top.name}维度积累最多（ZE ${top.value}）。`
    if (weak.length) advice += `「${weak.join('、')}」维度本期还没有记录，可多留意相关行为。`
    if (r.p.guide > r.p.improve) {
      advice += `有 ${r.p.guide - r.p.improve} 枚引导章尚未完成改进，关注后续调整。`
    }
    if (knowStrong >= 80) advice += '过程性知章为主，可争取阶段成果（行章、知行对章）。'
  }

  const ranks = await buildClassRanks(ownerId, childName, snap.zzeTotal, range)

  return {
    months: [mode === 'month' ? '本月' : '本期'],
    growth: [snap.zzeTotal],
    rate: [snap.zzeTotal],
    fusion: { knowStrong, doStrong, balance },
    dims,
    advice,
    totalZze: snap.zzeTotal,
    ranks,
  }
}

/**
 * 联调用：把《ZZE 算法实例》那一周的全部盖章写入当前孩子名下（日期不变：2026-11-02 ~ 11-08）
 * 建好 PMIS 表后在控制台调用，即可用正式账号核对首页「自定义周期」数字（学校端应为 ZZE=371）
 */
export async function seedExampleRecords(ownerId: string | number): Promise<{ childName: string; count: number }> {
  if (String(ownerId).startsWith('demo_')) throw new Error('演示账号不入库，请用正式家长账号')
  const child = await getCurrentChild(ownerId)
  if (!child) throw new Error('请先添加并选择当前孩子')
  const ctx = studentContextFromChild(child)
  let count = 0
  for (const ex of buildExampleRecords()) {
    const ns = normalizeStamp({
      side: ex.side,
      stampType: ex.stampType,
      corners: { tl: ex.i, tr: ex.j, bl: ex.k, br: ex.l },
      promotion: ex.isPromotion,
    })
    const rec = buildRawRecord(ns, ctx, { side: ex.side, at: new Date(ex.recordTime), source: 'physical', note: 'ZZE 算例联调数据' })
    rec.recordDate = ex.recordDate
    await saveZzeRecord(rec)
    count += 1
  }
  return { childName: child.name, count }
}
