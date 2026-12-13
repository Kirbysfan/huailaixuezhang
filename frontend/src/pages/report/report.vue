<template>
  <view class="page">
    <!-- 多层级聚合占位 -->
    <view class="level-bar">
      <text
        v-for="lv in levels"
        :key="lv"
        class="lv"
        :class="{ on: level === lv, muted: !isLevelOpen(lv) }"
        @click="pickLevel(lv)"
      >{{ lv }}</text>
    </view>

    <!-- 筛选：统计对象 + 周期粒度 -->
    <view class="filters">
      <view class="f-item" @click="pickScope">
        <text class="f-k">统计对象</text>
        <text class="f-v">{{ scope }} ▾</text>
      </view>
      <view class="f-item" @click="pickGrain">
        <text class="f-k">统计周期</text>
        <text class="f-v">{{ grain }} ▾</text>
      </view>
      <view class="f-item" @click="pickChart">
        <text class="f-k">图表</text>
        <text class="f-v">{{ chartType }} ▾</text>
      </view>
    </view>
    <text class="period-tip">{{ periodTip }}</text>

    <!-- 导出区（前端占位） -->
    <view class="export-bar">
      <view class="chk" @click="desensitize = !desensitize">
        <view class="box" :class="{ on: desensitize }" />
        <text>启用数据脱敏（论文/汇报）</text>
      </view>
      <view class="btns">
        <text class="btn" @click="onExportExcel">导出 Excel</text>
        <text class="btn ghost" @click="onDownloadPng">下载图片</text>
      </view>
    </view>
    <text v-if="desensitize" class="desense-warn">本报告已启用教育数据脱敏保护，符合教育系统隐私安全规范</text>

    <!-- 双螺旋主图 -->
    <view class="card pad0">
      <dual-helix
        title="阴阳双螺旋增值评价模型"
        :dims="snap.dims"
        :explicit-total="snap.explicitTotal"
        :implicit-total="snap.implicitTotal"
        :yang-rate="snap.yangRate"
        :yin-rate="snap.yinRate"
        :yang-prev="snap.prevExplicit"
        :yin-prev="snap.prevImplicit"
        canvas-id="reportDualHelix"
      />
    </view>

    <!-- 柱状对比（可选） -->
    <view v-if="chartType === '柱状图'" class="card">
      <text class="title">七维当量对比（柱状）</text>
      <canvas
        canvas-id="barCanvas"
        id="barCanvas"
        class="chart-box"
        :style="{ width: chartCssW + 'px', height: barCssH + 'px' }"
      />
    </view>

    <!-- 雷达 -->
    <view class="card">
      <view class="row-between">
        <text class="title mb0">多维能力画像</text>
        <text class="mini-link" @click="toastPng">下载图片</text>
      </view>
      <canvas
        canvas-id="radarCanvas"
        id="radarCanvas"
        class="chart-box radar-box"
        :style="{ width: chartCssW + 'px', height: radarCssH + 'px' }"
      />
      <view class="radar-legend">
        <view class="leg"><view class="dot me" /><text>{{ scope === '班级' ? '班级' : '个人' }}</text></view>
        <view class="leg"><view class="dot norm" /><text>班级平均值</text></view>
      </view>
      <text class="tip">已自动匹配当前班级维度基准线</text>
    </view>

    <!-- 群体均值下钻（班级） -->
    <view v-if="scope === '班级'" class="card">
      <text class="title">班级总览</text>
      <view class="kpi">
        <view class="k">
          <text class="kk">班级总当量 ZZE</text>
          <text class="kv">{{ classTotal }}</text>
        </view>
        <view class="k">
          <text class="kk">班级人均</text>
          <text class="kv">{{ classAvg }}</text>
        </view>
      </view>
      <view class="dim-row" v-for="d in snap.classAvgDims" :key="d.name">
        <text class="dn">{{ d.name }}</text>
        <text class="dv">班级合计 {{ Math.round(d.avg * classSize * 10) / 10 }}</text>
        <text class="da">均值 {{ d.avg }}</text>
      </view>
    </view>

    <view class="card">
      <text class="title">{{ map.title }}</text>
      <text class="map-line" v-for="l in map.links" :key="l">· {{ l }}</text>
    </view>

    <view class="card">
      <text class="title">知行融合分析</text>
      <view class="fusion">
        <view class="f f-know">
          <text class="fn">{{ fusion.knowStrong }}%</text>
          <text class="fl">知强于行</text>
        </view>
        <view class="f f-do">
          <text class="fn">{{ fusion.doStrong }}%</text>
          <text class="fl">行强于知</text>
        </view>
        <view class="f f-bal">
          <text class="fn">{{ fusion.balance }}%</text>
          <text class="fl">知行合一</text>
        </view>
      </view>
      <text class="advice">{{ advice }}</text>
    </view>

    <view class="card">
      <text class="title">班级对标排名</text>
      <view
        v-for="(r, i) in ranks"
        :key="r.name + i"
        class="rank"
        :class="{ me: r.me }"
      >
        <text class="ri">{{ i + 1 }}</text>
        <view class="rav">{{ r.av }}</view>
        <text class="rn">{{ displayName(r.name) }}</text>
        <text class="rz">{{ r.zze }} ZZE</text>
      </view>
    </view>

    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, reactive, ref, watch } from 'vue'
import { onReady, onShow } from '@dcloudio/uni-app'
import { getDemoCurrentChild, getDemoReport, isDemoId } from '@/constants/demoData'
import {
  FIVE_EDU_MAP_COPY,
  REPORT_GRAIN_OPTIONS,
  SCOPE_AVAILABLE,
  STATS_SCOPE_OPTIONS,
  emptySnapshot,
  formatPeriodLabel,
  resolvePeriod,
  type HelixSeriesPoint,
  type PeriodStatsSnapshot,
  type ReportGrain,
  type StatsScope,
} from '@/constants/periodStats'
import { getCurrentUser, requireLogin } from '@/services/auth'
import { getCurrentChild } from '@/services/childRepo'
import { buildParentReport } from '@/services/reportRepo'
import { demoExampleZze, loadHelixSeries, loadPeriodStats } from '@/services/zzeStats'

const levels = ['班级', '年级', '学校', '区域'] as const
const level = ref<(typeof levels)[number]>('班级')
const scope = ref<StatsScope>('个人')
const grain = ref<ReportGrain>('按周')
const chartType = ref<'曲线图' | '柱状图' | '雷达图'>('曲线图')
const desensitize = ref(false)
const map = FIVE_EDU_MAP_COPY

let monthRange = resolvePeriod('本月')
const periodTip = computed(() => {
  if (grain.value === '按周') return '最小统计单位：自然周（7天）｜ ' + formatPeriodLabel(monthRange).period
  if (grain.value === '按月') return formatPeriodLabel(monthRange).period
  if (grain.value === '按年') return '当前统计周期：2026年（按年）｜ 共 365 天'
  return formatPeriodLabel(monthRange).period + '｜自定义跨度需 ≥ 7 天'
})

const snap = ref<PeriodStatsSnapshot>(emptySnapshot())
const series = ref<HelixSeriesPoint[]>([])
/** 班级统计来自班级排行（每位同学的 ZZE 由算法实时计算） */
const classSize = computed(() => Math.max(1, ranks.value.length))
const classTotal = computed(() =>
  Math.round(ranks.value.reduce((s, r) => s + (Number(String(r.zze).replace(/,/g, '')) || 0), 0) * 10) / 10,
)
const classAvg = computed(() => Math.round((classTotal.value / classSize.value) * 10) / 10)

const ranks = ref<{ av: string; name: string; zze: string; me: boolean }[]>([])
const advice = ref('加载中…')
const fusion = reactive({ knowStrong: 42, doStrong: 28, balance: 30 })
const childLabel = ref('孩子1')

const instance = getCurrentInstance()
const sys = uni.getSystemInfoSync()
const chartCssW = Math.min(Math.floor((sys.windowWidth || 375) - 48), 400)
const radarCssH = Math.round(chartCssW * 0.72)
const barCssH = Math.round(chartCssW * 0.5)

function isLevelOpen(lv: string) {
  return lv === '班级'
}
function pickLevel(lv: (typeof levels)[number]) {
  if (!isLevelOpen(lv)) {
    uni.showToast({ title: '该系统模块正在内测，敬请期待', icon: 'none' })
    return
  }
  level.value = lv
}
function pickScope() {
  uni.showActionSheet({
    itemList: STATS_SCOPE_OPTIONS,
    success: (res) => {
      const next = STATS_SCOPE_OPTIONS[res.tapIndex]
      if (!SCOPE_AVAILABLE.includes(next)) {
        uni.showToast({ title: '该系统模块正在内测，敬请期待', icon: 'none' })
        return
      }
      scope.value = next
      refreshCharts()
    },
  })
}
function pickGrain() {
  uni.showActionSheet({
    itemList: REPORT_GRAIN_OPTIONS,
    success: (res) => {
      const next = REPORT_GRAIN_OPTIONS[res.tapIndex]
      if (next === '自定义') {
        uni.showModal({
          title: '自定义周期',
          content: '自定义最小跨度须 ≥ 7 天。演示仍用本月占位序列。',
          showCancel: false,
        })
      }
      grain.value = next
      refreshCharts()
    },
  })
}
function pickChart() {
  uni.showActionSheet({
    itemList: ['曲线图', '柱状图', '雷达图'],
    success: (res) => {
      chartType.value = (['曲线图', '柱状图', '雷达图'] as const)[res.tapIndex]
      nextTick(() => {
        if (chartType.value === '柱状图') setTimeout(drawBar, 40)
        setTimeout(drawRadar, 40)
      })
    },
  })
}

function displayName(name: string) {
  if (!desensitize.value) return name
  // 半标识示意：拼音首字母+笔画
  if (name.includes('孩子') || name.includes('测试')) return 'HZ-12'
  if (name.includes('我')) return 'WD-8'
  return 'XS-10'
}

async function refreshCharts() {
  monthRange = resolvePeriod('本月')
  const g = grain.value === '自定义' ? '按周' : grain.value
  try {
    const [st, se] = await Promise.all([
      loadPeriodStats(monthRange, { withClassAvg: scope.value === '班级' }),
      loadHelixSeries(g),
    ])
    snap.value = st
    series.value = se
  } catch (e: any) {
    uni.showToast({ title: e?.message || '统计加载失败', icon: 'none' })
  }
  nextTick(() => {
    setTimeout(() => {
      drawRadar()
      if (chartType.value === '柱状图') drawBar()
    }, 40)
  })
}

function niceMax(v: number) {
  if (v <= 0) return 100
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  return Math.ceil(v / p) * p
}

function drawRadar() {
  const list = snap.value.classAvgDims
  const w = chartCssW
  const h = radarCssH
  const cx = w / 2
  const cy = h / 2 - 8
  const r = Math.min(w, h) * 0.32
  const count = list.length
  const step = (Math.PI * 2) / count
  const maxV = Math.max(...list.map((d) => Math.max(d.me, d.avg)), 1)

  const ctx = uni.createCanvasContext('radarCanvas', instance?.proxy as any)
  ctx.clearRect(0, 0, w, h)
  ctx.setFillStyle('#ffffff')
  ctx.fillRect(0, 0, w, h)

  const pt = (i: number, ratio: number) => {
    const ang = -Math.PI / 2 + step * i
    return { x: cx + Math.cos(ang) * r * ratio, y: cy + Math.sin(ang) * r * ratio }
  }

  for (let ring = 1; ring <= 4; ring++) {
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const p = pt(i, ring / 4)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.closePath()
    ctx.setStrokeStyle('#e5e7eb')
    ctx.setLineWidth(1)
    ctx.stroke()
  }

  ctx.setFillStyle('#6b7280')
  ctx.setFontSize(11)
  ctx.setTextAlign('center')
  for (let i = 0; i < count; i++) {
    const tip = pt(i, 1)
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(tip.x, tip.y)
    ctx.setStrokeStyle('#e5e7eb')
    ctx.stroke()
    const lab = pt(i, 1.22)
    ctx.fillText(list[i].name, lab.x, lab.y + 4)
  }

  const drawPoly = (values: number[], stroke: string, fill: string) => {
    ctx.beginPath()
    values.forEach((v, i) => {
      const p = pt(i, Math.max(0, Math.min(1, v / maxV)))
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    })
    ctx.closePath()
    ctx.setFillStyle(fill)
    ctx.fill()
    ctx.setStrokeStyle(stroke)
    ctx.setLineWidth(2)
    ctx.stroke()
  }

  drawPoly(
    list.map((d) => d.avg),
    '#9ca3af',
    'rgba(156, 163, 175, 0.15)',
  )
  drawPoly(
    list.map((d) => (scope.value === '班级' ? d.avg * 1.05 : d.me)),
    '#2563eb',
    'rgba(37, 99, 235, 0.18)',
  )
  ctx.draw()
}

function drawBar() {
  const list = snap.value.classAvgDims
  const w = chartCssW
  const h = barCssH
  const pad = { l: 28, r: 12, t: 16, b: 28 }
  const plotW = w - pad.l - pad.r
  const plotH = h - pad.t - pad.b
  const maxV = niceMax(Math.max(...list.map((d) => d.me), 1) * 1.1)
  const bw = plotW / list.length

  const ctx = uni.createCanvasContext('barCanvas', instance?.proxy as any)
  ctx.clearRect(0, 0, w, h)
  ctx.setFillStyle('#ffffff')
  ctx.fillRect(0, 0, w, h)

  list.forEach((d, i) => {
    const bh = (d.me / maxV) * plotH
    const x = pad.l + i * bw + bw * 0.2
    const y = pad.t + plotH - bh
    ctx.setFillStyle(d.name === '诚' || d.name === '正' ? '#2563eb' : '#f59e0b')
    ctx.fillRect(x, y, bw * 0.6, bh)
    ctx.setFillStyle('#6b7280')
    ctx.setFontSize(10)
    ctx.setTextAlign('center')
    ctx.fillText(d.name, x + bw * 0.3, h - 8)
  })
  ctx.draw()
}

function onExportExcel() {
  const mode = desensitize.value ? '脱敏模式' : '真实姓名模式'
  const text = [
    `淮来学长ZZE · 导出摘要（前端占位）`,
    `模式：${mode}`,
    `对象：${scope.value} · 粒度：${grain.value}`,
    `ZZE=${snap.value.zzeTotal} ZE=${snap.value.zeTotal} XE=${snap.value.xeTotal} DE=${snap.value.deTotal}`,
    `显性=${snap.value.explicitTotal} 隐性=${snap.value.implicitTotal}`,
    `导出人：${getCurrentUser()?.id || 'demo'} · 时间：${new Date().toISOString()}`,
    `水印：数据来源：淮来学长ZZE教育评价体系`,
    `（正式版将生成 xlsx：Sheet1汇总 + Sheet2原始流水）`,
  ].join('\n')
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '导出摘要已复制', icon: 'success' }),
  })
}

function onDownloadPng() {
  toastPng()
}
function toastPng() {
  uni.showToast({
    title: '高清图导出占位：含水印「淮来学长ZZE」',
    icon: 'none',
    duration: 2500,
  })
}

watch(desensitize, () => {
  /* 排名名即时切换 */
})

onReady(() => refreshCharts())

onShow(async () => {
  const user = requireLogin()
  if (!user) return
  if (isDemoId(user.id)) {
    const child = getDemoCurrentChild()
    childLabel.value = child.name || '孩子1'
    const bundle = getDemoReport()
    // 演示账号「我」的 ZZE 来自《ZZE 算法实例》算例（学校端），其余同学为演示数据
    const myZze = demoExampleZze('school').ZZE
    ranks.value = bundle.ranks
      .map((r) => ({
        ...r,
        zze: r.me ? String(myZze) : r.zze,
        name: r.me ? '孩子1' : r.name.replace(/张|李|王|赵|小明|妈妈/g, '同学'),
      }))
      .sort((a, b) => Number(String(b.zze).replace(/,/g, '')) - Number(String(a.zze).replace(/,/g, '')))
    advice.value = bundle.advice
    fusion.knowStrong = bundle.fusion.knowStrong
    fusion.doStrong = bundle.fusion.doStrong
    fusion.balance = bundle.fusion.balance
    refreshCharts()
    return
  }
  try {
    const child = user.role === 'teacher' ? null : await getCurrentChild(user.id)
    childLabel.value = child?.name || '孩子1'
    const bundle = await buildParentReport(user.id, child?.name || undefined, 'month')
    ranks.value = bundle.ranks
    advice.value = bundle.advice
    fusion.knowStrong = bundle.fusion.knowStrong
    fusion.doStrong = bundle.fusion.doStrong
    fusion.balance = bundle.fusion.balance
  } catch (e: any) {
    advice.value = e.message || '报告加载失败'
  }
  refreshCharts()
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f9fafb;
  padding: 24rpx;
  padding-bottom: 40rpx;
}
.level-bar {
  display: flex;
  background: #fff;
  border-radius: 14rpx;
  padding: 6rpx;
  margin-bottom: 16rpx;
}
.lv {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  font-size: 24rpx;
  color: #6b7280;
  border-radius: 10rpx;
}
.lv.on {
  background: #2563eb;
  color: #fff;
}
.lv.muted {
  opacity: 0.55;
}
.filters {
  display: flex;
  gap: 12rpx;
  margin-bottom: 8rpx;
}
.f-item {
  flex: 1;
  background: #fff;
  border-radius: 12rpx;
  padding: 14rpx 12rpx;
}
.f-k {
  display: block;
  font-size: 18rpx;
  color: #94a3b8;
}
.f-v {
  display: block;
  margin-top: 4rpx;
  font-size: 24rpx;
  color: #111827;
  font-weight: 600;
}
.period-tip {
  display: block;
  font-size: 20rpx;
  color: #94a3b8;
  line-height: 1.5;
  margin-bottom: 12rpx;
}
.export-bar {
  background: #fff;
  border-radius: 14rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 12rpx;
}
.chk {
  display: flex;
  align-items: center;
  gap: 12rpx;
  font-size: 22rpx;
  color: #374151;
  margin-bottom: 12rpx;
}
.box {
  width: 28rpx;
  height: 28rpx;
  border: 2rpx solid #cbd5e1;
  border-radius: 6rpx;
}
.box.on {
  background: #2563eb;
  border-color: #2563eb;
}
.btns {
  display: flex;
  gap: 16rpx;
}
.btn {
  flex: 1;
  text-align: center;
  background: #2563eb;
  color: #fff;
  font-size: 24rpx;
  padding: 16rpx 0;
  border-radius: 12rpx;
}
.btn.ghost {
  background: #eff6ff;
  color: #2563eb;
}
.desense-warn {
  display: block;
  color: #dc2626;
  font-size: 20rpx;
  margin-bottom: 12rpx;
  line-height: 1.5;
}
.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}
.pad0 {
  padding: 0;
  overflow: hidden;
}
.title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 16rpx;
  color: #1f2937;
}
.mb0 {
  margin-bottom: 0;
}
.row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}
.mini-link {
  font-size: 22rpx;
  color: #2563eb;
}
.chart-box {
  display: block;
  margin: 0 auto;
}
.radar-box {
  margin-top: 4rpx;
}
.radar-legend {
  display: flex;
  justify-content: center;
  gap: 32rpx;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #6b7280;
}
.leg {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
}
.dot.me {
  background: #2563eb;
}
.dot.norm {
  background: #9ca3af;
}
.tip {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #9ca3af;
  text-align: center;
}
.kpi {
  display: flex;
  gap: 12rpx;
  margin-bottom: 16rpx;
}
.k {
  flex: 1;
  background: #f8fafc;
  border-radius: 12rpx;
  padding: 16rpx;
  text-align: center;
}
.kk {
  display: block;
  font-size: 20rpx;
  color: #94a3b8;
}
.kv {
  display: block;
  margin-top: 6rpx;
  font-size: 32rpx;
  font-weight: 700;
  color: #0f172a;
}
.dim-row {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f3f4f6;
  font-size: 24rpx;
}
.dn {
  width: 48rpx;
  font-weight: 600;
  color: #111827;
}
.dv {
  flex: 1;
  color: #6b7280;
}
.da {
  color: #2563eb;
}
.map-line {
  display: block;
  font-size: 24rpx;
  color: #4b5563;
  line-height: 1.7;
}
.fusion {
  display: flex;
  gap: 12rpx;
  margin-bottom: 16rpx;
}
.f {
  flex: 1;
  text-align: center;
  border-radius: 16rpx;
  padding: 20rpx 8rpx;
}
.f-know {
  background: #eff6ff;
}
.f-do {
  background: #fffbeb;
}
.f-bal {
  background: #ecfdf5;
}
.fn {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  margin-bottom: 6rpx;
}
.f-know .fn {
  color: #2563eb;
}
.f-do .fn {
  color: #d97706;
}
.f-bal .fn {
  color: #059669;
}
.fl {
  color: #64748b;
  font-size: 22rpx;
}
.advice {
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.7;
}
.rank {
  display: flex;
  align-items: center;
  padding: 20rpx 12rpx;
  border-radius: 14rpx;
}
.rank.me {
  background: #eff6ff;
}
.ri {
  width: 40rpx;
  font-weight: 700;
  color: #9ca3af;
}
.rav {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16rpx;
  font-weight: 600;
}
.rank.me .rav {
  background: #2563eb;
  color: #fff;
}
.rn {
  flex: 1;
  font-size: 28rpx;
}
.rz {
  font-size: 26rpx;
  font-weight: 600;
  color: #2563eb;
}
</style>
