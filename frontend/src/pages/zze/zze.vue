<template>
  <view class="page">
    <text class="period-line">{{ periodLabel.period }}｜ {{periodLabel.total}}</text>
    <view class="chart-wrap" :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }">
      <canvas
        id="zzeCanvas"
        canvas-id="zzeCanvas"
        class="zze-canvas"
        :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }"
      />
      <view class="chart-center">
        <text class="cc-num">{{ total }}</text>
        <text class="cc-lab">知章当量 ZZE</text>
      </view>
    </view>
    <text class="caption">ZZE 知章当量构成图</text>
    <text class="caption sub">内圈：ZZE · 外环弧长按 ZE/XE/DE 占比</text>

    <view class="card">
      <text class="card-title">ZZE 总当量
<!--        是怎么算出来的-->
      </text>
      <view class="rule" v-for="r in rules" :key="r.unit">
        <view class="rule-head">
          <view class="dot" :style="{ background: r.color }" />
          <text class="rule-name">{{ r.label }}</text>
          <text class="rule-sum">{{ r.amount }} {{ r.unit }}</text>
        </view>
        <view class="bar">
          <view class="fill" :style="{ width: r.pct + '%', background: r.color }" />
        </view>
        <text class="rule-pct">占比 {{ r.pct }}%</text>
      </view>
      <view class="total-row">
        <text class="total-lab">合计 ZZE = w1·ZE + w2·XE + w3·DE</text>
        <text class="total-val">{{ total }} ZZE</text>
      </view>
    </view>

    <view class="card">
      <text class="card-title">{{ sideLabel }} · 参数</text>
      <text class="trace-line">α 默认 {{ params.alpha }}，k1 = {{ params.k1 }}，k2 = {{ params.k2 }}，w1 = w2 = w3 = 1.0</text>
      <text class="trace-line">看见努力频次 P = {{ p.total }}（优秀 {{ p.excellent }} · 突出 {{ p.outstanding }} · 卓越 {{ p.superb }} · 引导 {{ p.guide }} · 改进 {{ p.improve }}）</text>
      <text class="trace-line" v-if="promotion.recorded || promotion.earned">
        进阶行章：知章 {{ promotion.base }} 枚 → 应进阶 {{ promotion.earned }} 枚，本期记录 {{ promotion.recorded }} 枚（每 {{ promotion.threshold }} 枚知章进阶 1 枚，系统外奖励，不计入当量）
      </text>
    </view>

    <view class="card">
      <view class="trace-head" @click="showTrace = !showTrace">
        <text class="card-title">计算过程（按 ZZE 公式逐步代入）</text>
        <text class="trace-toggle">{{ showTrace ? '收起' : '展开' }}</text>
      </view>
      <view v-if="showTrace">
        <text v-for="(t, i) in trace" :key="i" class="trace-line" :class="{ sec: t.startsWith('【') }">{{ t }}</text>
        <text v-if="!trace.length" class="trace-line">本周期暂无盖章记录</text>
      </view>
    </view>
<!--请把这些放到"我的" -> "说明"里-->
<!--    <view class="card tip-card">-->
<!--      <text class="tip-line">· 当前为示意图占位数据，不按实时盖章折算</text>-->
<!--      <text class="tip-line">· 专利阶位式：Vn = V₁×K^(n-1)，示例 K=10 → 1 / 10 / 100</text>-->
<!--      <text class="tip-line">· α 当前全为 1；正式系数待确认后替换本页数字</text>-->
<!--    </view>-->
    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, ref } from 'vue'
import { onLoad, onReady } from '@dcloudio/uni-app'
import {
  formatPeriodLabel,
  resolvePeriod,
  splitThreePct,
  type PeriodPreset,
} from '@/constants/periodStats'
import { requireLogin } from '@/services/auth'
import { getStatsSide, loadPeriodStats, SIDE_LABEL } from '@/services/zzeStats'

const instance = getCurrentInstance()
const sysInfo = uni.getSystemInfoSync()
const chartCssW = Math.min(Math.floor((sysInfo.windowWidth || 375) * 0.72), 300)
const total = ref(0)
const ze = ref(0)
const xe = ref(0)
const de = ref(0)
const periodLabel = ref<any>('')
const trace = ref<string[]>([])
const showTrace = ref(true)
const sideLabel = ref(SIDE_LABEL[getStatsSide()])
const params = ref({ alpha: 1, k1: 10, k2: 10 })
const p = ref({ total: 0, excellent: 0, outstanding: 0, superb: 0, guide: 0, improve: 0 })
const promotion = ref({ threshold: 10, base: 0, earned: 0, recorded: 0 })

onLoad((options: any) => {
  requireLogin()
  const period = (decodeURIComponent(options?.period || '本月') || '本月') as PeriodPreset
  const range = resolvePeriod(
    ['本月', '上月', '本周', '上周', '自定义'].includes(period) ? period : '本月',
  )
  periodLabel.value = formatPeriodLabel(range)
  const side = getStatsSide()
  sideLabel.value = SIDE_LABEL[side]
  loadPeriodStats(range, { side, withRate: false })
    .then((snap) => {
      ze.value = snap.zeTotal
      xe.value = snap.xeTotal
      de.value = snap.deTotal
      total.value = snap.zzeTotal
      p.value = snap.p
      promotion.value = snap.promotion
      trace.value = snap.result?.trace || []
      if (snap.result) {
        params.value = {
          alpha: snap.result.params.alphaZ.default,
          k1: snap.result.params.k1,
          k2: snap.result.params.k2,
        }
      }
      if (ready) setTimeout(drawChart, 40)
    })
    .catch((e) => uni.showToast({ title: e?.message || '统计加载失败', icon: 'none' }))
})

let ready = false
onReady(() => {
  ready = true
  setTimeout(drawChart, 80)
})

const rules = computed(() => {
  // 与首页一致：分母用 zzeTotal，末项取差凑满 100
  const [pa, pb, pc] = splitThreePct(ze.value, xe.value, de.value, total.value)
  return [
    {
      unit: 'ZE',
      label: '知当量 ZE',
      color: '#2563eb',
      amount: ze.value,
      pct: pa,
    },
    {
      unit: 'XE',
      label: '行当量 XE',
      color: '#f59e0b',
      amount: xe.value,
      pct: pb,
    },
    {
      unit: 'DE',
      label: '对当量 DE',
      color: '#10b981',
      amount: de.value,
      pct: pc,
    },
  ]
})

/** 环上白字灰色描边（与七维图同规格；先对齐再画） */
const LABEL_STROKE = '#6b7280'
const LABEL_FILL = '#f9fafb'
const EMPTY_ARC = '#e5e7eb'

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

function drawChart() {
  const w = chartCssW
  const h = w
  const ctx = uni.createCanvasContext('zzeCanvas', instance?.proxy as any)
  const cx = w / 2
  const cy = h / 2
  const R = w * 0.38
  const r = w * 0.18
  const lw = (R - r) * 0.9
  // 弧长与百分比均以 zzeTotal 为分母（与首页一致）
  const t = Math.max(total.value, 1)
  const [pa, pb, pc] = splitThreePct(ze.value, xe.value, de.value, total.value)
  const parts = [
    { cnlabel: '知当量', label: 'ZE', value: ze.value, color: '#2563eb', pct: pa },
    { cnlabel: '行当量', label: 'XE', value: xe.value, color: '#f59e0b', pct: pb },
    { cnlabel: '对当量', label: 'DE', value: de.value, color: '#10b981', pct: pc },
  ]
  const gap = 0.05
  const usable = Math.PI * 2 - gap * parts.length
  let start = -Math.PI / 2

  ctx.clearRect(0, 0, w, h)
  ctx.setFillStyle('#f9fafb')
  ctx.fillRect(0, 0, w, h)

  parts.forEach((p) => {
    const sweep = (Math.max(p.value, 0.01) / t) * usable
    const a0 = start
    const a1 = start + sweep
    ctx.beginPath()
    ctx.arc(cx, cy, (R + r) / 2, a0, a1)
    ctx.setStrokeStyle(p.value > 0 ? p.color : EMPTY_ARC)
    ctx.setLineWidth(lw)
    ctx.stroke()

    if (p.value > 0) {
      const mid = a0 + sweep / 2
      const lx = cx + Math.cos(mid) * ((R + r) / 2)
      const ly = cy + Math.sin(mid) * ((R + r) / 2)
      paintLabel(ctx, `${p.cnlabel}`, lx, ly - 14, 12)
      paintLabel(ctx, `${p.label}=${p.value}`, lx, ly, 12)
      paintLabel(ctx, `${p.pct}%`, lx, ly + 12, 10)
    }
    start = a1 + gap
  })

  ctx.draw()
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f9fafb;
  padding: 24rpx;
  box-sizing: border-box;
}
.period-line {
  display: block;
  text-align: center;
  font-size: 20rpx;
  color: #94a3b8;
  line-height: 1.5;
  margin-bottom: 8rpx;
}
.chart-wrap {
  position: relative;
  margin: 8rpx auto 0;
}
.zze-canvas {
  display: block;
}
.chart-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  pointer-events: none;
}
.cc-num {
  display: block;
  font-size: 72rpx;
  font-weight: 700;
  color: #111827;
  line-height: 1.1;
}
.cc-lab {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #6b7280;
}
.caption {
  display: block;
  text-align: center;
  font-size: 26rpx;
  font-weight: 600;
  color: #111827;
}
.caption.sub {
  font-weight: 400;
  font-size: 22rpx;
  color: #6b7280;
  margin-top: 6rpx;
  margin-bottom: 16rpx;
}
.trace-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.trace-toggle {
  font-size: 24rpx;
  color: #2563eb;
}
.trace-line {
  display: block;
  font-size: 22rpx;
  line-height: 1.7;
  color: #4b5563;
  word-break: break-all;
}
.trace-line.sec {
  margin-top: 12rpx;
  font-weight: 600;
  color: #111827;
}
.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
}
.card-title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  margin-bottom: 24rpx;
  color: #111827;
}
.rule {
  margin-bottom: 28rpx;
}
.rule-head {
  display: flex;
  align-items: center;
  margin-bottom: 12rpx;
}
.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 12rpx;
}
.rule-name {
  font-size: 26rpx;
  color: #374151;
  flex: 1;
}
.rule-sum {
  font-size: 26rpx;
  font-weight: 700;
  color: #111827;
}
.bar {
  height: 16rpx;
  background: #f3f4f6;
  border-radius: 999rpx;
  overflow: hidden;
}
.fill {
  height: 100%;
  border-radius: 999rpx;
}
.rule-pct {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #9ca3af;
}
.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 2rpx solid #f3f4f6;
  padding-top: 24rpx;
}
.total-lab {
  font-size: 24rpx;
  color: #6b7280;
}
.total-val {
  font-size: 32rpx;
  font-weight: 700;
  color: #16a34a;
}
.tip-card {
  padding-top: 24rpx;
}
.tip-line {
  display: block;
  font-size: 24rpx;
  color: #9ca3af;
  line-height: 1.8;
}
</style>
