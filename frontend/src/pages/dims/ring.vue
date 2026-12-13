<template>
  <view class="page">
    <text class="page-title">过程成长频次环</text>
    <text class="period-line">
      {{ periodLabel.period }}｜ {{ periodLabel.total }}
      <text class="child-caret">▾</text>
    </text>
    <view class="chart-wrap" :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }">
      <canvas
          id="homeRingCanvas"
          canvas-id="homeRingCanvas"
          class="dim-canvas"
          :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }"
      />
      <view class="chart-center">
        <text class="cc-num">{{ ringValue.zetotal }}次</text>
        <text class="cc-lab">看见努力</text>
      </view>
    </view>
<!--    <template>-->
      <view class="ring-desc">
        <div>
          <text class="rd-title">过程成长频次环 · 图例说明</text>
          <text class="rd-text">
            环心：本周期盖章总频次——孩子这一周期被确认的努力总频次。<br>
            外环一圈：按五类章分段，各段弧长对应该类章的盖章频次占比：

          </text>
        </div>
        <div>
          <text class="rd-title">
            优秀章
          </text>
          <text class="rd-text">行为表现优秀频次，频次最高</text>
        </div>
        <div>
          <text class="rd-title" style="color: #f59e0b">
            突出章
          </text>
          <text class="rd-text">行为表现突出频次</text>
        </div>
        <div>
          <text class="rd-title" style="color: #10b981">
            卓越章
          </text>
          <text class="rd-text">行为表现卓越频次</text>
        </div>
        <div>
          <text class="rd-title" style="color: #606060">
            引导章
          </text>
          <text class="rd-text">提醒这方面继续努力，是关注与引导</text>
        </div>
        <div>
          <text class="rd-title" style="color: #909090">
            改进章
          </text>
          <text class="rd-text">在引导基础上改进完成后的确认</text>
        </div>
      </view>
    <view class="legend">
      <view class="lg" v-for="(d, index) in allParts" :key="index">
        <view class="dot" :style="{ background: d.color }" />
        <text class="lg-name">{{ d.cnlabel }} {{ d.fvalue }}</text>
<!--        <text class="lg-track">{{ d.}}</text>-->
      </view>
    </view>
<!--    </template>-->
  </view>
</template>

<script setup lang="ts">
import {getCurrentInstance, nextTick, ref} from "vue";
import { onLoad, onReady } from '@dcloudio/uni-app'
import {
  formatPeriodLabel,
  type PeriodPreset,
  resolvePeriod,
} from "@/constants/periodStats";
import { loadPeriodStats } from '@/services/zzeStats'

const EMPTY_ARC = '#e5e7eb'

const sys = uni.getSystemInfoSync()
const chartCssW = Math.min(Math.floor((sys.windowWidth || 375) - 48), 360)
const periodLabel = ref<any>('')
const periodPreset = ref<PeriodPreset>('本月')
const instance = getCurrentInstance()
/** 看见努力频次 P（ZZE 算法实时计算） */
const ringValue = ref({
  zept: 0,
  ze2pt: 0,
  ze3pt: 0,
  ydpt: 0,
  gjpt: 0,
  zetotal: 0
})
const allParts = ref<any[]>([
])
async function reloadPeriodStats() {
  try {
    const snap = await loadPeriodStats(resolvePeriod(periodPreset.value), { withRate: false })
    ringValue.value = {
      zept: snap.p.excellent,
      ze2pt: snap.p.outstanding,
      ze3pt: snap.p.superb,
      ydpt: snap.p.guide,
      gjpt: snap.p.improve,
      zetotal: snap.p.total,
    }
  } catch (e: any) {
    uni.showToast({ title: e?.message || '统计加载失败', icon: 'none' })
  }
  nextTick(() => {
    setTimeout(() => {
      drawRing()
    }, 40)
  })
}
/** 环上白字灰色描边（与七维图 paintLabel 同规格） */
const LABEL_STROKE = '#6b7280'
const LABEL_FILL = '#f9fafb'

function paintLabel(ctx: any, text: string, x: number, y: number, fontSize: number) {
  ctx.setTextAlign('center')
  ctx.setTextBaseline('middle')
  ctx.setFontSize(fontSize)
  ctx.setLineWidth(Math.max(3, Math.round(fontSize / 4)))
  ctx.setLineJoin('round')
  ctx.setStrokeStyle(LABEL_STROKE)
  ctx.strokeText(text, x, y)
  ctx.setFillStyle(LABEL_FILL)
  ctx.fillText(text, x, y)
}

function drawRing() {
  const w = chartCssW
  const ctx = uni.createCanvasContext('homeRingCanvas', instance?.proxy as any)
  const cx = w / 2
  const cy = w / 2
  const R = w * 0.38
  const r = w * 0.18
  const lw = (R - r) * 0.9
  const s = ringValue.value
  const t = Math.max(s.zetotal, 1)
  // 弧长按真实频次占比；每段最少占 4% 以便阅读；0 频次画灰弧、不写字
  const minShare = t * 0.04
  const parts = [
    { cnlabel: '优秀', label: 'ZE', fvalue: s.zept, value: Math.max(s.zept, minShare), color: '#2563eb' },
    { cnlabel: '突出', label: '2ZE', fvalue: s.ze2pt, value: Math.max(s.ze2pt, minShare), color: '#f59e0b' },
    { cnlabel: '卓越', label: '3ZE', fvalue: s.ze3pt, value: Math.max(s.ze3pt, minShare), color: '#10b981' },
    { cnlabel: '引导', label: 'Y', fvalue: s.ydpt, value: Math.max(s.ydpt, minShare), color: '#606060' },
    { cnlabel: '改进', label: 'G', fvalue: s.gjpt, value: Math.max(s.gjpt, minShare), color: '#909090' },
  ]
  const arcTotal = parts.reduce((sum, p) => sum + p.value, 0) || 1
  allParts.value = parts
  const gap = 0.05
  const usable = Math.PI * 2 - gap * parts.length
  let start = -Math.PI / 2

  ctx.clearRect(0, 0, w, w)
  ctx.setFillStyle('#f9fafb')
  ctx.fillRect(0, 0, w, w)

  parts.forEach((p) => {
    const sweep = (p.value / arcTotal) * usable
    const a0 = start
    const a1 = start + sweep
    ctx.beginPath()
    ctx.arc(cx, cy, (R + r) / 2, a0, a1)
    ctx.setStrokeStyle(p.fvalue > 0 ? p.color : EMPTY_ARC)
    ctx.setLineWidth(lw)
    ctx.stroke()
    start = a1 + gap
    if (p.fvalue <= 0) return
    const mid = a0 + sweep / 2
    const lx = cx + Math.cos(mid) * ((R + r) / 2)
    const ly = cy + Math.sin(mid) * ((R + r) / 2)
    paintLabel(ctx, `${p.cnlabel}`, lx, ly - 7, 12)
    paintLabel(ctx, `${p.fvalue}`, lx, ly + 9, 12)
  })

  // 不再画浅绿内圈，避免看起来像第四段数据
  ctx.draw()
}
onLoad((options: any) => {
  const period = (decodeURIComponent(options?.period || '本月') || '本月')
  const range = resolvePeriod(
      (['本月', '上月', '本周', '上周', '自定义'].includes(period) ? period : '本月') as PeriodPreset,
  )
  periodLabel.value = formatPeriodLabel(range)
  reloadPeriodStats();
})
</script>

<style scoped>
.tip-card {
  padding-top: 24rpx;
}
.tip-line {
  display: block;
  font-size: 24rpx;
  color: #9ca3af;
  line-height: 1.8;
}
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
