/**
 * 《ZZE 算法实例》（PDF）中「学生1」2026-11-02 至 11-08 一周的全部盖章，逐条还原为七段式原始记录。
 * 用途：① 单元测试校验算法；② 演示账号的数据源。
 *
 * 与 PDF 第 12 页汇总对齐：常规知章 i=1 共 30 枚（第 11 页逐码列了 28，另补 2 枚 Z-1-1-1，
 * 见首日 times=7）。学校端结果：ZE=41、XE=30、DE=300、ZZE=371、看见努力 P=39（优秀 34）。
 * 另含 4 枚进阶行章（不计入）与家庭端 9 枚章（单独统计）。
 */
import {
  buildRawRecord,
  normalizeStamp,
  type StampTypeCode,
  type StatsSide,
  type StudentContext,
  type ZzeRawRecord,
} from '@/algorithm/zze'

export const EXAMPLE_STUDENT: StudentContext = {
  childId: 'demo_child_1',
  studentId: '320803-XS-000122',
  studentName: '学生1',
  school: '文明小学',
  grade: '三年级',
  className: '2班',
  classCode: 'WM302',
  regionCode: '320803',
  province: '文明省',
  city: '文明市',
  district: '文明区',
}

/** 例：['2026-11-02', 'Z', '1-1-1', 5] = 当天 5 枚 Z-1-1-1-0 */
type Row = [date: string, type: StampTypeCode, code: string, times: number, opts?: { side?: StatsSide; promotion?: boolean }]

const ROWS: Row[] = [
  // 第一天 11-02（1-1-1 含 PDF 汇总相对逐码清单多出的 2 枚常规知章）
  ['2026-11-02', 'Z', '1-1-1', 7],
  ['2026-11-02', 'Z', '1-1-2', 1],
  ['2026-11-02', 'Z', '5-1-1', 1],
  ['2026-11-02', 'Z', '1-1-4', 1],
  ['2026-11-02', 'Z', '1-2-1', 1],
  // 第二天 11-03
  ['2026-11-03', 'Zyd', '1-1-1', 1],
  ['2026-11-03', 'Z', '1-1-1', 5],
  ['2026-11-03', 'X', '', 1, { promotion: true }], // 集齐 10 枚知章进阶，不计入
  ['2026-11-03', 'Z', '3-1-1', 1],
  ['2026-11-03', 'Z', '1-1-4', 1],
  ['2026-11-03', 'Z', '1-2-1', 1],
  // 第三天 11-04
  ['2026-11-04', 'Zgj', '1-1-1', 1],
  ['2026-11-04', 'Z', '1-1-1', 4],
  ['2026-11-04', 'X', '', 1, { promotion: true }],
  ['2026-11-04', 'Z', '1-3-3', 1],
  ['2026-11-04', 'Zd3', '7-4-1', 1],
  ['2026-11-04', 'Z', '1-1-1', 1, { side: 'family' }],
  ['2026-11-04', 'Z', '1-1-4', 1, { side: 'family' }],
  ['2026-11-04', 'Z', '1-2-2', 1, { side: 'family' }],
  // 第四天 11-05
  ['2026-11-05', 'Zyd', '1-1-1', 1],
  ['2026-11-05', 'Z', '1-1-1', 4],
  ['2026-11-05', 'Z', '1-1-3', 1],
  ['2026-11-05', 'X', '', 1, { promotion: true }],
  ['2026-11-05', 'Zd2', '5-2-1', 1],
  ['2026-11-05', 'Z', '1-1-1', 1, { side: 'family' }],
  ['2026-11-05', 'Z', '1-1-4', 1, { side: 'family' }],
  // 第五天 11-06
  ['2026-11-06', 'Z', '1-2-2', 3],
  // 第六天 11-07（家庭）
  ['2026-11-07', 'Z', '6-1-1', 1, { side: 'family' }],
  ['2026-11-07', 'Z', '5-2-2', 1, { side: 'family' }],
  ['2026-11-07', 'Z', '5-3-3', 1, { side: 'family' }],
  // 第七天 11-08
  ['2026-11-08', 'D', '', 1],
  ['2026-11-08', 'Z', '2-1-1', 1],
  ['2026-11-08', 'Z', '2-1-2', 1],
  ['2026-11-08', 'X', '', 1, { promotion: true }],
  ['2026-11-08', 'Dd2', '', 1],
  ['2026-11-08', 'Xd3', '', 1],
  ['2026-11-08', 'Zd2', '2-1-1', 1, { side: 'family' }],
]

export function buildExampleRecords(): ZzeRawRecord[] {
  const out: ZzeRawRecord[] = []
  let seq = 1
  for (const [date, type, code, times, opts] of ROWS) {
    const side = opts?.side || 'school'
    const [i, j, k] = code ? code.split('-').map(Number) : [null, null, null]
    for (let t = 0; t < times; t++) {
      const ns = normalizeStamp({
        side,
        stampType: type,
        corners: { tl: i, tr: j, bl: k, br: 0 },
        promotion: opts?.promotion ?? false,
      })
      if (!ns.ok) throw new Error(`算例数据非法：${date} ${type} ${code} ${ns.errors.join('；')}`)
      const at = new Date(`${date}T0${8 + (t % 2)}:${String(10 + seq % 50).padStart(2, '0')}:00+08:00`)
      const rec = buildRawRecord(ns, EXAMPLE_STUDENT, { side, at, source: 'physical' })
      rec.recordDate = date
      rec.id = seq++
      out.push(rec)
    }
  }
  return out
}

/** 演示时钟：让「本周」正好落在算例周（2026-11-02 ~ 11-08） */
export const EXAMPLE_TODAY = new Date(2026, 10, 8)
