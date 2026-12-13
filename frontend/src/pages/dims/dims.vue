<template>
  <view class="page">
    <text class="page-title">{{ pageTitle }}</text>
    <text class="period-line">
      {{ periodLabel.period }}｜ {{ periodLabel.total }}
      <text class="child-caret">▾</text>
    </text>

    <view class="chart-wrap" :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }">
      <canvas
        id="dimCanvas"
        canvas-id="dimCanvas"
        class="dim-canvas"
        :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }"
        @click="onChartTap"
      />
      <view class="chart-center" @click.stop="activeRing = 'center'">
        <text class="cc-num">{{ total }}</text>
        <text class="cc-lab">{{ unitLabel }}</text>
      </view>
    </view>
    <text class="caption">{{ caption }}</text>

    <template v-if="unitKey === 'ZE'">
<!--      <view class="ring-tabs">-->
<!--        <text-->
<!--          v-for="t in RING_TABS"-->
<!--          :key="t.key"-->
<!--          class="ring-tab"-->
<!--          :class="{ on: activeRing === t.key }"-->
<!--          @click="activeRing = t.key"-->
<!--        >{{ t.label }}</text>-->
<!--      </view>-->
      <view class="ring-desc">
        <div v-for="(item, index) in ringArray" :key="index">
          <text class="rd-title">{{ item.title }}</text>
          <text class="rd-text">{{ item.text }}</text>
        </div>
<!--        <text class="rd-title">{{ activeInfo.title }}</text>-->
<!--        <text class="rd-text">{{ activeInfo.text }}</text>-->
      </view>

      <view class="map-card">
        <text class="map-title">七维 → 五育映射</text>
        <view v-for="f in fiveRows" :key="f.label" class="map-row">
          <text class="map-k">{{ f.label }}</text>
          <text class="map-v">= {{ f.detail }} = {{ f.value }}</text>
        </view>
<!--        <text class="map-note">注：正（正心）映射心理健康，不纳入本图。</text>-->
      </view>

      <view class="legend">
        <view class="lg" v-for="d in sortedDim" :key="d.code">
          <view class="dot" :style="{ background: d.color }" />
          <text class="lg-name">{{ d.short }} {{ d.value }}</text>
          <text class="lg-track">{{ d.track === 'ex' ? '阳' : '阴' }}</text>
        </view>
      </view>
    </template>

    <view v-else class="unit-card">
      <text class="unit-line">{{ unitKey === 'XE' ? '行章' : '对章' }}只统计个数及叠章数</text>
      <text class="unit-line">不参与知章七维拆解，本页仅展示周期合计</text>
      <text class="unit-total">本期合计 {{ total }} {{ unitKey }}</text>
    </view>

    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, reactive, ref } from 'vue'
import { onLoad, onReady } from '@dcloudio/uni-app'
import {
  dimStrokeColor,
  formatPeriodLabel,
  resolvePeriod,
  type PeriodPreset,
  type PeriodStatsSnapshot,
} from '@/constants/periodStats'
import { requireLogin } from '@/services/auth'
import { loadPeriodStats } from '@/services/zzeStats'

type RingKey = 'center' | 'ring1' | 'ring2' | 'ring3'

const RING_TABS: { key: RingKey; label: string }[] = [
  { key: 'center', label: '圆心' },
  { key: 'ring1', label: '一环 · 显隐双轨' },
  { key: 'ring2', label: '二环 · 七维框架' },
  { key: 'ring3', label: '三环 · 五育并举' },
]
const ringArray = [
  {
    title: '圆心 · 知当量总数（ZE）',
    text: '表示本周期累计的知当量总量。',
  },
  {
    title: '第一环 · 显隐双轨',
    text: '显性轨道与隐性轨道，分别对应外显行为与内隐心性。',
  },
  {
    title: '第二环 · 七维框架',
    text: '格、致、诚、正、体、美、劳，表示知当量在各维度上的分布。',
  },
  {
    title: '第三环 · 五育并举',
    text: '智育、德育、心理、体育、美育、劳育，表示七维向五育（含心理）的映射结果。',
  },
];
const RING_DESC: Record<RingKey, { title: string; text: string }> = {
  center: {
    title: '圆心 · 知当量总数（ZE）',
    text: '表示本周期累计的知当量总量。',
  },
  ring1: {
    title: '第一环 · 显隐双轨',
    text: '显性轨道与隐性轨道，分别对应外显行为与内隐心性。',
  },
  ring2: {
    title: '第二环 · 七维框架',
    text: '格、致、诚、正、体、美、劳，表示知当量在各维度上的分布。',
  },
  ring3: {
    title: '第三环 · 五育并举',
    text: '智育、德育、心理、体育、美育、劳育，表示七维向五育（含心理）的映射结果。',
  },
}

const RING_ORDER: RingKey[] = ['center', 'ring1', 'ring2', 'ring3']

const instance = getCurrentInstance()
const sysInfo = uni.getSystemInfoSync()
const chartCssW = Math.min(Math.floor((sysInfo.windowWidth || 375) - 48), 360)

const total = ref(0)
const unitKey = ref<'ZE' | 'XE' | 'DE'>('ZE')
const unitLabel = ref('知当量 ZE')
const pageTitle = ref('ZE 知当量七维与五育映射')
const caption = ref('圆心 ZE 总量 · 一环显隐双轨 · 二环七维框架 · 三环五育并举')
const periodLabel = ref<any>('')
const ringColor = ref('#2563eb')
const activeRing = ref<RingKey>('center')
const exTotal = ref(0)
const imTotal = ref(0)
const dims = reactive<
  {
    code: number
    short: string
    name: string
    value: number
    color: string
    track: 'ex' | 'im'
  }[]
>([])

const activeInfo = computed(() => RING_DESC[activeRing.value])

/**
 * 七维绘制顺序（只决定视觉起点，不参与映射）：体育在 12 点起，
 * 与设计图一致。五育取角度时按 code 反查，改这里的顺序不会错位。
 */
const DIM_DRAW_ORDER = [5, 6, 7, 1, 2, 3, 4] as const

/**
 * 五育与七维对应（角度上盖在对应维外侧）：
 * 智育=格+致 · 德育=诚 · 心理=正 · 体育=体 · 美育=美 · 劳育=劳
 */
const FIVE_OVER_DIMS: { label: string; codes: number[]; color: string }[] = [
  { label: '智育', codes: [1, 2], color: '#e17100' },
  { label: '德育', codes: [3], color: '#2563eb' },
  { label: '心理', codes: [4], color: '#00a6f4' },
  { label: '体育', codes: [5], color: '#ffb900' },
  { label: '美育', codes: [6], color: '#f0b100' },
  { label: '劳育', codes: [7], color: '#fdc700' },
]

const fiveRows = computed(() => {
  const dv = (code: number) => dims.find((d) => d.code === code)?.value ?? 0
  return FIVE_OVER_DIMS.map((f) => ({
    label: f.label,
    value: f.codes.reduce((s, c) => s + dv(c), 0),
    detail:
      f.codes.length === 1
        ? `${dims.find((d) => d.code === f.codes[0])?.short || f.codes[0]} ${dv(f.codes[0])}`
        : f.codes.map((c) => `${dims.find((d) => d.code === c)?.short || c} ${dv(c)}`).join(' + '),
    color: f.color,
    codes: f.codes,
  }))
})

let canvasRect = { left: 0, top: 0 }
let rectReady = false
const sortedDim = reactive<
    {
      code: number
      short: string
      name: string
      value: number
      color: string
      track: 'ex' | 'im'
    }[]
>([])
function refreshCanvasRect() {
  uni
    .createSelectorQuery()
    .in(instance?.proxy as any)
    .select('#dimCanvas')
    .boundingClientRect((rect: any) => {
      if (rect) {
        canvasRect = { left: rect.left, top: rect.top }
        rectReady = true
      }
    })
    .exec()
}

onLoad((options: any) => {
  const type = ['ze', 'xe', 'de'].includes(options?.type) ? options.type : 'ze'
  unitKey.value = type === 'xe' ? 'XE' : type === 'de' ? 'DE' : 'ZE'
  const period = (decodeURIComponent(options?.period || '本月') || '本月') as PeriodPreset
  const range = resolvePeriod(
    ['本月', '上月', '本周', '上周', '自定义'].includes(period) ? period : '本月',
  )
  periodLabel.value = formatPeriodLabel(range)
  requireLogin()
  loadPeriodStats(range, { withRate: false })
    .then((snap) => {
      applySnap(snap)
      if (ready) {
        setTimeout(drawChart, 40)
        setTimeout(refreshCanvasRect, 120)
      }
    })
    .catch((e) => uni.showToast({ title: e?.message || '统计加载失败', icon: 'none' }))
})

let ready = false
function applySnap(snap: PeriodStatsSnapshot) {
  dims.splice(0, dims.length)
  sortedDim.splice(0, sortedDim.length)

  if (unitKey.value === 'ZE') {
    unitLabel.value = '知当量 ZE'
    pageTitle.value = 'ZE 知当量七维与五育映射'
    caption.value = '圆心 ZE 总量 · 一环显隐双轨 · 二环七维框架 · 三环五育并举'
    ringColor.value = '#2563eb'
    total.value = snap.zeTotal
    exTotal.value = snap.explicitTotal
    imTotal.value = snap.implicitTotal
    dims.push(
      ...snap.dims.map((d) => ({
        ...d,
        color: dimStrokeColor(d.code),
      })),
    )
    sortedDim.push(
        ...snap.dims.map((d) => ({
          ...d,
          color: dimStrokeColor(d.code),
        })),
    )
    sortedDim.sort((a,b) => {return a.code - b.code})
  } else if (unitKey.value === 'XE') {
    unitLabel.value = '行当量 XE'
    pageTitle.value = 'XE 行当量'
    caption.value = '单圈合计 · 行章不参与七维拆解'
    ringColor.value = '#f59e0b'
    total.value = snap.xeTotal
  } else {
    unitLabel.value = '对当量 DE'
    pageTitle.value = 'DE 对当量'
    caption.value = '单圈合计 · 对章不参与七维拆解'
    ringColor.value = '#10b981'
    total.value = snap.deTotal
  }
}

onReady(() => {
  ready = true
  setTimeout(drawChart, 80)
  setTimeout(refreshCanvasRect, 160)
})

/** 每环段间角间隙（rad） */
const RING_GAP = 0.035
/** 弧长过短时不画段内文字，避免与邻段叠字（约 8°） */
const LABEL_MIN_SWEEP = 0.14
/** 图内白字灰色描边（对标双螺旋黑字白描边：先 stroke 再 fill） */
const LABEL_STROKE = '#6b7280'
const LABEL_FILL = '#f9fafb'

function paintLabel(ctx: any, text: string, x: number, y: number, fontSize: number) {
  ctx.setTextAlign('center')
  ctx.setTextBaseline('middle')
  ctx.setFontSize(fontSize)
  // 与双螺旋一致：11 号字配 3px 白描边，这里换成灰色；圆角连接避免汉字锐角出毛刺
  ctx.setLineWidth(Math.max(3, Math.round(fontSize / 4)))
  ctx.setLineJoin('round')
  ctx.setStrokeStyle(LABEL_STROKE)
  ctx.strokeText(text, x, y)
  ctx.setFillStyle(LABEL_FILL)
  ctx.fillText(text, x, y)
}

/** 按七维值算各段起止角（从正上方起算），供二环 / 三环共用，保证五育盖住对应维 */
function dimAngles(
  dimSegs: { value: number }[],
): { a0: number; a1: number; mid: number }[] {
  const sum = dimSegs.reduce((s, g) => s + Math.max(g.value, 0.01), 0) || 1
  const usable = Math.PI * 2 - RING_GAP * dimSegs.length
  let start = -Math.PI / 2
  return dimSegs.map((seg) => {
    const sweep = (Math.max(seg.value, 0.01) / sum) * usable
    const a0 = start
    const a1 = start + sweep
    const mid = a0 + sweep / 2
    start = a1 + RING_GAP
    return { a0, a1, mid }
  })
}

function drawArcSeg(
  ctx: any,
  cx: number,
  cy: number,
  a0: number,
  a1: number,
  rIn: number,
  rOut: number,
  color: string,
  label: string,
  value: number,
  fontBig: number,
  fontSmall: number,
) {
  const rm = (rIn + rOut) / 2
  const lw = rOut - rIn
  ctx.beginPath()
  ctx.arc(cx, cy, rm, a0, a1)
  ctx.setStrokeStyle(color)
  ctx.setLineWidth(lw)
  ctx.stroke()

  // value=0 或弧过短：只留色段，不写字
  if (value <= 0 || a1 - a0 < LABEL_MIN_SWEEP) return
  const mid = (a0 + a1) / 2
  const lx = cx + Math.cos(mid) * rm
  const ly = cy + Math.sin(mid) * rm
  paintLabel(ctx, label, lx, ly - (fontBig + fontSmall) / 2 + 2, fontBig)
  paintLabel(ctx, String(value), lx, ly + (fontBig + fontSmall) / 2 - 2, fontSmall)
}

function drawRing(
  ctx: any,
  cx: number,
  cy: number,
  segs: { label: string; value: number; color: string }[],
  rIn: number,
  rOut: number,
  fontBig: number,
  fontSmall: number,
) {
  if (!segs.length) return
  const angs = dimAngles(segs)
  segs.forEach((seg, i) => {
    const { a0, a1 } = angs[i]
    drawArcSeg(ctx, cx, cy, a0, a1, rIn, rOut, seg.color, seg.label, seg.value, fontBig, fontSmall)
  })
}

function drawChart() {
  const w = chartCssW
  const ctx = uni.createCanvasContext('dimCanvas', instance?.proxy as any)
  const cx = w / 2
  const cy = w / 2

  ctx.clearRect(0, 0, w, w)
  ctx.setFillStyle('#f9fafb')
  ctx.fillRect(0, 0, w, w)

  // 行章/对章：单圈总数，不拆七维
  if (unitKey.value !== 'ZE') {
    const R = w * 0.38
    const r = w * 0.22
    const lw = (R - r) * 0.95
    ctx.beginPath()
    ctx.arc(cx, cy, (R + r) / 2, 0, Math.PI * 2)
    ctx.setStrokeStyle(ringColor.value)
    ctx.setLineWidth(lw)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.setStrokeStyle(ringColor.value)
    ctx.setLineWidth(2)
    ctx.stroke()
    ctx.draw()
    return
  }

  // 第一环：显隐双轨（按总量占比，不要求与七维同角）
  drawRing(
    ctx,
    cx,
    cy,
    [
      { label: '显性', value: exTotal.value, color: '#f59e0b' },
      { label: '隐性', value: imTotal.value, color: '#2563eb' },
    ],
    w * 0.155,
    w * 0.235,
    12,
    10,
  )

  // 第二环：七维框架（固定 格致诚正体美劳，作角度骨干）
  const dimSegs = DIM_DRAW_ORDER.map((code) => {
    const d = dims.find((x) => x.code === code)
    return {
      code,
      label: d?.short || String(code),
      value: d?.value ?? 0,
      color: d?.color || dimStrokeColor(code),
    }
  })
  const angs = dimAngles(dimSegs)
  dimSegs.forEach((seg, i) => {
    const { a0, a1 } = angs[i]
    drawArcSeg(ctx, cx, cy, a0, a1, w * 0.255, w * 0.335, seg.color, seg.label, seg.value, 12, 10)
  })

  // 第三环：五育盖在对应七维外侧（智育=格+致 等），起止角与二环对齐
  const codeIndex = new Map<number, number>(DIM_DRAW_ORDER.map((c, i) => [c, i]))
  fiveRows.value.forEach((f) => {
    const idxs = f.codes.map((c) => codeIndex.get(c)!).filter((i) => i != null)
    if (!idxs.length) return
    const a0 = angs[Math.min(...idxs)].a0
    const a1 = angs[Math.max(...idxs)].a1
    drawArcSeg(ctx, cx, cy, a0, a1, w * 0.355, w * 0.44, f.color, f.label, f.value, 11, 10)
  })

  // 圆心托盘描边
  ctx.beginPath()
  ctx.arc(cx, cy, w * 0.145, 0, Math.PI * 2)
  ctx.setStrokeStyle('#e5e7eb')
  ctx.setLineWidth(1.5)
  ctx.stroke()

  ctx.draw()
}

function cycleRing() {
  const i = RING_ORDER.indexOf(activeRing.value)
  activeRing.value = RING_ORDER[(i + 1) % RING_ORDER.length]
}

/** 点圆心总量/各环分别出现对应文字说明 */
function onChartTap(e: any) {
  if (unitKey.value !== 'ZE') return
  const t =
    (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || null
  const px = t ? t.clientX ?? t.pageX ?? t.x : e.detail ? e.detail.x : null
  const py = t ? t.clientY ?? t.pageY ?? t.y : e.detail ? e.detail.y : null
  if (px == null || py == null || !rectReady) {
    cycleRing()
    return
  }
  const x = px - canvasRect.left
  const y = py - canvasRect.top
  const cx = chartCssW / 2
  const cy = chartCssW / 2
  const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
  if (dist <= chartCssW * 0.155) activeRing.value = 'center'
  else if (dist <= chartCssW * 0.255) activeRing.value = 'ring1'
  else if (dist <= chartCssW * 0.355) activeRing.value = 'ring2'
  else if (dist <= chartCssW * 0.46) activeRing.value = 'ring3'
  else cycleRing()
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f9fafb;
  padding: 32rpx 24rpx 24rpx;
  box-sizing: border-box;
}
.page-title {
  display: block;
  text-align: center;
  font-size: 30rpx;
  font-weight: 600;
  color: #111827;
}
.period-line {
  display: block;
  text-align: center;
  margin-top: 10rpx;
  font-size: 20rpx;
  color: #94a3b8;
  line-height: 1.5;
}
.chart-wrap {
  position: relative;
  margin: 24rpx auto 8rpx;
  background: #fff;
  border-radius: 24rpx;
}
.dim-canvas {
  display: block;
}
.chart-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  pointer-events: auto;
}
.cc-num {
  display: block;
  font-size: 56rpx;
  font-weight: 700;
  color: #111827;
  line-height: 1.1;
}
.cc-lab {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #6b7280;
}
.caption {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: #6b7280;
  margin-bottom: 8rpx;
}
.ring-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin: 16rpx 8rpx 0;
}
.ring-tab {
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: #fff;
  color: #6b7280;
  font-size: 22rpx;
  border: 1rpx solid #e5e7eb;
}
.ring-tab.on {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.ring-desc {
  margin: 6rpx 8rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
}
.ring-desc{
  .rd-title{
    padding-top: 10rpx;
  }

}
.rd-title {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #1d4ed8;

}
.rd-text {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #4b5563;
  line-height: 1.7;
}
.legend {
  display: flex;
  flex-wrap: wrap;
  margin: 16rpx 8rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 16rpx;
}
.lg {
  width: 50%;
  display: flex;
  align-items: center;
  padding: 14rpx 8rpx;
  box-sizing: border-box;
}
.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 12rpx;
  flex-shrink: 0;
}
.lg-name {
  font-size: 24rpx;
  color: #374151;
  flex: 1;
}
.lg-track {
  font-size: 20rpx;
  color: #9ca3af;
}
.map-card {
  margin: 16rpx 8rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
}
.map-title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  margin-bottom: 12rpx;
}
.map-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10rpx 0;
}
.map-k {
  font-size: 24rpx;
  font-weight: 600;
  color: #1d4ed8;
}
.map-v {
  font-size: 24rpx;
  color: #4b5563;
}
.map-note {
  display: block;
  margin-top: 12rpx;
  font-size: 20rpx;
  color: #b45309;
  line-height: 1.6;
}
.unit-card {
  margin: 16rpx 8rpx 0;
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  text-align: center;
}
.unit-line {
  display: block;
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.7;
}
.unit-total {
  display: block;
  margin-top: 16rpx;
  font-size: 36rpx;
  font-weight: 700;
  color: #111827;
}
</style>
