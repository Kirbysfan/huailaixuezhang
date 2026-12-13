<template>
  <view class="wrap">
    <view class="head">
      <text class="title">{{ title }}</text>
    </view>
    <canvas
      :canvas-id="canvasId"
      :id="canvasId"
      class="canvas"
      :style="{ width: cssW + 'px', height: cssH + 'px' }"
    />
    <view class="rates" style="display: flex; flex-direction: row; justify-content: space-between;">
      <text class="rate yang-r">阳螺旋：显性轨道({{ exTotal }})<br>
        <text @click="showPosi">本期显性増值速率：{{ fmtRate(yangRate) }}👆</text>
      </text>
      <text class="rate yin-r">阴螺旋：隐性轨道({{ imTotal }})<br>
        <text @click="showNega">本期隐性增值速率：{{ fmtRate(yinRate) }}👆</text>
      </text>
    </view>
        <view class="rates" style="display: flex; flex-direction: row; justify-content: center">
          <div class="rate" style="font-weight: normal;display: flex; align-items: center; gap: 8px">增值速率 =
            <div>
              <span>本期当量-上期当量</span>
              <hr>
              <span>上期当量</span>
            </div>
            x
            100%
          </div>
        </view>
    <el-dialog v-model="isShowPosi" title="显性轨道" width="90%" align-center="true">
      <ul style="padding-inline-start: 18px; color: #0f172a; font-size: 28rpx; line-height: 42rpx;" >
        <li>上期当量：{{ yangPrev ?? '—' }} | 本期当量：{{ exTotal }}</li>

        <li>增值速率：<span style="color: #05df72; font-size: 36rpx; font-weight: bold">{{ arrow(yangRate) }}</span> {{ fmtRate(yangRate) }}</li>

        <li>评语：{{ commentOf(yangRate, '外在行为') }}</li>
      </ul>
    </el-dialog>
    <el-dialog v-model="isShowNega" title="隐性轨道" width="90%" align-center="true">
      <ul style="padding-inline-start: 18px; color: #0f172a; font-size: 28rpx; line-height: 42rpx;" >
        <li>上期当量：{{ yinPrev ?? '—' }} | 本期当量：{{ imTotal }}</li>

        <li>增值速率：<span style="color: #05df72; font-size: 36rpx; font-weight: bold">{{ arrow(yinRate) }}</span> {{ fmtRate(yinRate) }}</li>

        <li>评语：{{ commentOf(yinRate, '内在心性德行') }}</li>
      </ul>
    </el-dialog>
<!--    <view class="rates" style="display: flex; flex-direction: row; justify-content: center">-->
<!--      <text class="rate cross">交汇点：知行融合</text>-->
<!--    </view>-->
  </view>
</template>

<script setup lang="ts">
import {computed, getCurrentInstance, nextTick, ref, watch} from 'vue'
import type { HelixSeriesPoint, ZeDimStat } from '@/constants/periodStats'
const isShowPosi = ref(false);
const isShowNega = ref(false);
const props = withDefaults(
  defineProps<{
    /** 七维分布：传入后按「显隐双轨」双螺旋形态绘制（阳右阴左、中央知行融合） */
    dims?: ZeDimStat[]
    explicitTotal?: number
    implicitTotal?: number
    /** 兼容旧用法：无 dims 时按时间序列绘制折线 */
    series?: HelixSeriesPoint[]
    yangRate?: number | null
    yinRate?: number | null
    /** 上期显 / 隐当量（环比分母） */
    yangPrev?: number | null
    yinPrev?: number | null
    canvasId?: string
    title?: string
  }>(),
  {
    dims: () => [],
    series: () => [],
    yangRate: null,
    yinRate: null,
    yangPrev: null,
    yinPrev: null,
    canvasId: 'dualHelixCanvas',
    title: '阴阳双螺旋增值评价模型',
  },
)

/** 增值速率 = (本期 - 上期) / 上期 × 100%；上期为 0 时无法计算 */
function fmtRate(v: number | null | undefined) {
  if (v === null || v === undefined) return '—（上期无数据）'
  return `${v > 0 ? '+' : ''}${v}%`
}
function arrow(v: number | null | undefined) {
  if (v === null || v === undefined) return ''
  return v >= 0 ? '⇑' : '⇓'
}
function commentOf(v: number | null | undefined, what: string) {
  if (v === null || v === undefined) return '上期暂无记录，本期作为起点。'
  if (v > 0) return `${what}成长态势良好，较上期提升 ${v}%。`
  if (v === 0) return `${what}与上期持平。`
  return `${what}较上期回落 ${Math.abs(v)}%，建议关注并寻找新的突破口。`
}

const instance = getCurrentInstance()
const sys = uni.getSystemInfoSync()
const cssW = Math.min(Math.floor((sys.windowWidth || 375) - 48), 400)
const cssH = Math.round(cssW * 0.5)

const exTotal = computed(() => {
  if (props.explicitTotal != null) return props.explicitTotal
  return props.dims.filter((d) => d.track === 'ex').reduce((s, d) => s + d.value, 0)
})
const imTotal = computed(() => {
  if (props.implicitTotal != null) return props.implicitTotal
  return props.dims.filter((d) => d.track === 'im').reduce((s, d) => s + d.value, 0)
})

/** 阳（显性）上弧橙 / 下弧黄；阴（隐性）上弧青 / 下弧蓝 */
const ORANGE = '#f59e0b'
const YELLOW = '#fbbf24'
// const TEAL = '#14b8a6'
const TEAL = '#2b7fff'
const BLUE = '#2563eb'

function niceMax(v: number) {
  if (v <= 0) return 100
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  return Math.ceil(v / p) * p
}

/**
 * 图二效果：左右各两圈（一大一小），四圈全部内切于中心「知行融合」点，
 * 即只在中心相交、其余位置互不相交。每圈＝上弧+下弧相扣成完整圆环。
 * 七维数据统一标注在外（大）圈上；环心标注显/隐性当量总量。
 */
function drawHelix(ctx: any, w: number, h: number) {
  const cx = w / 2
  const cy = h / 2
  const deg = (n: number) => (n * Math.PI) / 180
  const R2 = w * 0.2 // 外（大）圈半径，左端过中心（空轨道，无数据）
  const R1 = w * 0.148 // 内（小）圈半径，左端过中心（承载七维数据）
  const RCx2 = cx + R2
  const RCx1 = cx + R1
  const LCx2 = cx - R2
  const LCx1 = cx - R1

  const ptOn = (rcx: number, r: number, aDeg: number) => ({
    x: rcx + Math.cos(deg(aDeg)) * r,
    y: cy + Math.sin(deg(aDeg)) * r,
  })

  const arcAt = (
    rcx: number,
    r: number,
    a0: number,
    a1: number,
    ccw: boolean,
    color: string,
    lw: number,
  ) => {
    ctx.beginPath()
    ctx.arc(rcx, cy, r, deg(a0), deg(a1), ccw)
    ctx.setStrokeStyle(color)
    ctx.setLineWidth(lw)
    ctx.setLineCap('round')
    ctx.stroke()
  }

  // 右环（阳）：外圈 + 内圈，上弧橙 / 下弧黄（均从中心出发、右侧相扣闭合）
  arcAt(LCx2, R2, 180, 375, false, ORANGE, 3)
  arcAt(LCx2, R2, 180, 15, true, YELLOW, 2.4)
  arcAt(LCx1, R1, 180, 375, false, ORANGE, 2.4)
  arcAt(LCx1, R1, 180, 15, true, YELLOW, 2)
  // 左环（阴）：外圈 + 内圈，上弧青 / 下弧蓝
  arcAt(RCx2, R2, 0, -195, true, TEAL, 3)
  arcAt(RCx2, R2, 0, 165, false, BLUE, 2.4)
  arcAt(RCx1, R1, 0, -195, true, TEAL, 2.4)
  arcAt(RCx1, R1, 0, 165, false, BLUE, 2)

  // 环心总量标注（显/隐性当量）
  ctx.setFontSize(11)
  ctx.setTextAlign('center')
  ctx.setTextBaseline('middle')
  ctx.setLineWidth(3)
  ctx.setStrokeStyle('#ffffff')
  ctx.strokeText(`显性当量 ${exTotal.value}`, LCx2, cy)
  ctx.setFillStyle('#6b7280')
  ctx.fillText(`显性当量 ${exTotal.value}`, LCx2, cy)
  ctx.setStrokeStyle('#ffffff')
  ctx.strokeText(`隐性当量 ${imTotal.value}`, RCx2, cy)
  ctx.setFillStyle('#6b7280')
  ctx.fillText(`隐性当量 ${imTotal.value}`, RCx2, cy)

  // 七维节点：全部标注在内（小）圈上，外圈为纯轨道
  const nodes: { rcx: number; r: number; a: number; color: string; code: number; dx: number; dy: number }[] = [
    { rcx: LCx1, r: R1, a: 270, color: ORANGE, code: 1, dx: 0, dy: -14 },
    { rcx: LCx1, r: R1, a: -135, color: ORANGE, code: 2, dx: 8, dy: -9 },
    { rcx: LCx1, r: R1, a: -175, color: ORANGE, code: 5, dx: 0, dy: 10 },
    { rcx: LCx1, r: R1, a: -270, color: YELLOW, code: 6, dx: -14, dy: 14 },
    { rcx: LCx1, r: R1, a: 135, color: YELLOW, code: 7, dx: 0, dy: 16 },
    { rcx: RCx1, r: R1, a: -50, color: TEAL, code: 3, dx: -14, dy: -10 },
    { rcx: RCx1, r: R1, a: 2, color: TEAL, code: 4, dx: 4, dy: 14 },
  ]
  const dimOf = (code: number) => props.dims.find((x) => x.code === code)
  nodes.forEach((n) => {
    const dm = dimOf(n.code)
    if (!dm) return
    const p = ptOn(n.rcx, n.r, n.a)
    ctx.beginPath()
    ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2)
    ctx.setFillStyle(n.color)
    ctx.fill()
    const label = `${dm.short}${dm.value}`
    ctx.setFontSize(11)
    ctx.setTextAlign('center')
    ctx.setTextBaseline('middle')
    ctx.setStrokeStyle('#ffffff')
    ctx.setLineWidth(3)
    ctx.strokeText(label, p.x + n.dx, p.y + n.dy)
    ctx.setFillStyle('#374151')
    ctx.fillText(label, p.x + n.dx, p.y + n.dy)
  })

  // 中央交汇点（知行融合）
  ctx.beginPath()
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
  ctx.setFillStyle('#ffffff')
  ctx.fill()
  ctx.setStrokeStyle('#64748b')
  ctx.setLineWidth(2)
  ctx.stroke()
  ctx.setFontSize(12)
  ctx.setTextAlign('center')
  ctx.setTextBaseline('middle')
  ctx.setLineWidth(3)
  ctx.setStrokeStyle('#ffffff')
  ctx.strokeText('知行融合', cx, cy + 22)
  ctx.setFillStyle('#0d9488')
  ctx.fillText('知行融合', cx, cy + 22)
}

/** 兜底：时间序列折线（无七维数据时） */
function drawSeries(ctx: any, w: number, h: number) {
  const list = props.series.length ? props.series : [{ label: '—', yang: 0, yin: 0 }]
  const n = list.length
  const pad = { l: 36, r: 16, t: 18, b: 28 }
  const plotW = w - pad.l - pad.r
  const plotH = h - pad.t - pad.b
  const maxY = niceMax(Math.max(...list.map((p) => Math.max(p.yang, p.yin)), 1) * 1.15)

  ctx.setStrokeStyle('#e5e7eb')
  ctx.setLineWidth(1)
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (plotH * i) / 4
    ctx.beginPath()
    ctx.moveTo(pad.l, y)
    ctx.lineTo(pad.l + plotW, y)
    ctx.stroke()
  }

  const xAt = (i: number) => pad.l + (n <= 1 ? plotW / 2 : (plotW * i) / (n - 1))
  const yAt = (v: number) => pad.t + plotH * (1 - v / maxY)

  const strokeSmooth = (key: 'yang' | 'yin', color: string, width: number) => {
    ctx.beginPath()
    list.forEach((p, i) => {
      const x = xAt(i)
      const y = yAt(p[key])
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.setStrokeStyle(color)
    ctx.setLineWidth(width)
    ctx.setLineJoin('round')
    ctx.setLineCap('round')
    ctx.stroke()
    list.forEach((p, i) => {
      ctx.beginPath()
      ctx.arc(xAt(i), yAt(p[key]), 3.5, 0, Math.PI * 2)
      ctx.setFillStyle(color)
      ctx.fill()
    })
  }

  // 阳黄 / 阴蓝，禁止其它色线
  strokeSmooth('yang', '#f59e0b', 2.6)
  strokeSmooth('yin', '#2563eb', 2.4)

  ctx.setFillStyle('#9ca3af')
  ctx.setFontSize(10)
  ctx.setTextAlign('center')
  list.forEach((p, i) => ctx.fillText(p.label, xAt(i), h - 8))
  ctx.setTextAlign('right')
  ctx.fillText(String(maxY), pad.l - 4, pad.t + 10)
}

function draw() {
  const w = cssW
  const h = cssH
  const ctx = uni.createCanvasContext(props.canvasId, instance?.proxy as any)
  ctx.clearRect(0, 0, w, h)
  ctx.setFillStyle('#ffffff')
  ctx.fillRect(0, 0, w, h)
  if (props.dims.length) {
    drawHelix(ctx, w, h)
  } else {
    drawSeries(ctx, w, h)
  }
  ctx.draw()
}
function showPosi(){
//   uni.showModal({
//     title: "显性轨道",
//     content: `上期当量：180 | 本期当量：170\n
// 增值速率：⬇️ -5.56% \n
// 评语：外在行为活跃度出现波动，系统已亮起“绿色关注灯”，建议寻找新兴趣突破口。`
//   })
  isShowPosi.value = true;
}
function showNega(){
//   uni.showModal({
//     title: " 隐性轨道",
//     content: `上期当量：60 | 本期当量：70\n
// 增值速率：⬆️ +16.67% \n
// 评语：内在心性德行成长态势良好，能量跃升明显。`
//   })
  isShowNega.value = true;
}
watch(
  () => [props.dims, props.explicitTotal, props.implicitTotal, props.series, props.yangRate, props.yinRate],
  () => nextTick(() => setTimeout(draw, 40)),
  { deep: true, immediate: true },
)

defineExpose({ redraw: () => nextTick(() => setTimeout(draw, 40)) })
</script>

<style scoped>
.wrap {
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}
.head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 12rpx;
}
.title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1f2937;
}
.canvas {
  display: block;
  margin: 0 auto;
}
.rates {
  margin-top: 16rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.rate {
  font-size: 22rpx;
  font-weight: 600;
  text-align: center;
}
.yang-r {
  color: #d97706;
}
.yin-r {
  color: #2563eb;
}
.cross {
  color: #0d9488;
}
</style>
