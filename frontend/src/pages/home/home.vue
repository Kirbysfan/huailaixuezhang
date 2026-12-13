<template>
  <view class="page">
    <view class="header" style="position: sticky; top: 0; z-index: 600; background: #193cb8">
      <view class="brand-strip">
        <image class="brand-logo" src="/static/logo-zze-light.png" mode="aspectFit" />
        <text class="brand-text">ZZE教育评价体系</text>
      </view>
    </view>
    <view class="header">

      <view class="header-main">
        <view class="user">
          <view class="avatar">{{ parentAvatar }}</view>
          <view class="user-meta">
            <text class="name">{{ parentName }}</text>
            <text class="sub">ID：{{ parentId }}</text>
          </view>
        </view>
        <view class="bell" @click="go('/pages/message/message')">
          <text class="bell-icon">🔔</text>
          <view class="badge" v-if="unread > 0">{{ unread > 99 ? '99+' : unread }}</view>
        </view>
      </view>
      <!-- 学生1 为测试家长1下的子项 -->
      <div class="child-card-outer">
        <view class="child-card" @click="childToggle">
          <view class="child-bar" />
          <view class="child-body">
            <view class="child-left">
              <text class="child-name">学生1　文明市文明区文明小学三（2）班</text>
              <text class="child-id">ID：{{ studentId }}</text>
            </view>
            <view class="child-right">
              <text class="child-caret">{{ childStat.open ? '▴' : '▾' }}</text>
            </view>

          </view>

        </view>
        <view v-if="childStat.open" class="child-mask" @click="childStat.open = false" />
        <view v-if="childStat.open" class="child-menu">
<!--          v-for="opt in options"-->
<!--          :key="opt"-->
<!--          class="period-opt"-->
<!--          :class="{ on: opt === modelValue }"-->
<!--          @click="pick(opt)"-->
          <view class="child-opt on">
            <text class="child-name">学生1　文明市文明区文明小学三（2）班</text>
            <text class="child-id">ID：320803-XS-001234</text>
          </view>
          <view class="child-opt">
            <text class="child-name">学生2　文明市文明区文明小学三（2）班</text>
            <text class="child-id">ID：320803-XS-001235</text>
          </view>
        </view>
      </div>

    </view>

    <period-bar
      v-model="periodPreset"
      :custom-start="customStart"
      :custom-end="customEnd"
      @change="onPeriodChange"
      @custom="onCustomPeriod"
    />
    <view class="side-switch">
      <text
        v-for="sd in sides"
        :key="sd"
        class="side-opt"
        :class="{ on: statsSide === sd }"
        @click="onSidePick(sd)"
      >{{ SIDE_LABEL[sd] }}</text>
      <text class="side-tip">{{ statsSide === 'family' ? '家庭端单独统计，不计入学校' : '学校端统计' }}</text>
    </view>

    <!-- 其一：ZZE 知章当量构成图；知当量点击穿透至 ZE 七维图 -->
    <view class="card chart-card">
      <text class="chart-title">ZZE 知章当量构成图</text>
      <text class="chart-sub">
<!--        <span>二级穿透：</span>-->
        ZE知当量七维与五育映射（点「知当量」进入）</text>
      <view class="chart-wrap" :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }" >
        <canvas
          canvas-id="homeZzeCanvas"
          id="homeZzeCanvas"
          class="canvas"
          :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }"
          @click="onZzeCanvasTap"
        />
        <view class="chart-center" @click.stop="goZzeCalc">
          <text class="cc-num">{{ snapshot.zzeTotal }}</text>
          <text class="cc-lab">知章当量 ZZE</text>
        </view>
      </view>
      <view class="seg-row">
        <view class="seg ze" @click="goDimsZe">
          <text class="seg-v">{{ snapshot.zeTotal }}</text>
          <text class="seg-k">知当量 ZE ›</text>
          <text class="seg-p">{{ pcts[0] }}%</text>
        </view>
        <view class="seg xe" @click="goZzeCalc">
          <text class="seg-v">{{ snapshot.xeTotal }}</text>
          <text class="seg-k">行当量 XE</text>
          <text class="seg-p">{{ pcts[1] }}%</text>
        </view>
        <view class="seg de" @click="goZzeCalc">
          <text class="seg-v">{{ snapshot.deTotal }}</text>
          <text class="seg-k">对当量 DE</text>
          <text class="seg-p">{{ pcts[2] }}%</text>
        </view>
      </view>
    </view>
    <view class="card chart-card">
      <text class="chart-title">过程成长频次环</text>
      <text class="chart-sub">
        环心看总次数，外环看分布</text>
      <view class="chart-wrap" :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }" >
        <canvas
            canvas-id="homeRingCanvas"
            id="homeRingCanvas"
            class="canvas"
            :style="{ width: chartCssW + 'px', height: chartCssW + 'px' }"
            @click="onRingCanvasTap"
        />
        <view class="chart-center" @click.stop="goZzeCalc">
          <text class="cc-num">{{ ringValue.zetotal }}次</text>
          <text class="cc-lab">看见努力</text>
        </view>
      </view>
    </view>
    <!-- 其二：显隐双轨双螺旋图（与报告页 dual-helix 同一组件） -->
    <view class="card chart-card pad0">
      <dual-helix
        canvas-id="homeDualHelix"
        title="「显隐双轨」双螺旋图"
        :dims="snapshot.dims"
        :explicit-total="snapshot.explicitTotal"
        :implicit-total="snapshot.implicitTotal"
        :yang-rate="snapshot.yangRate"
        :yin-rate="snapshot.yinRate"
        :yang-prev="snapshot.prevExplicit"
        :yin-prev="snapshot.prevImplicit"
      />
    </view>

<!--    <view class="quick">-->
<!--      <view class="q" @click="switchTab('/pages/scan/scan')">-->
<!--        <view class="q-icon blue">拍</view>-->
<!--        <text>拍照采集</text>-->
<!--      </view>-->
<!--      <view class="q" @click="switchTab('/pages/report/report')">-->
<!--        <view class="q-icon purple">报</view>-->
<!--        <text>评价与报告</text>-->
<!--      </view>-->
<!--      <view class="q" @click="go('/pages/systemGuide/systemGuide')">-->
<!--        <view class="q-icon green">系</view>-->
<!--        <text>体系说明</text>-->
<!--      </view>-->
<!--    </view>-->

    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, ref, watch } from 'vue'
import { onReady, onShow, onLoad } from '@dcloudio/uni-app'
import { getDemoStampStats, isDemoId } from '@/constants/demoData'
import {
  emptySnapshot,
  resolvePeriod,
  splitThreePct,
  type PeriodPreset,
  type PeriodStatsSnapshot, formatPeriodLabel,
} from '@/constants/periodStats'
import { refreshCurrentUser, requireLogin } from '@/services/auth'
import { countUnreadMessages } from '@/services/messageRepo'
import { useDemoStore } from '@/stores/demo'
import { getStatsSide, loadPeriodStats, setStatsSide, SIDE_LABEL } from '@/services/zzeStats'
// import {child} from "@vue/compiler-vapor";

const store = useDemoStore()
const instance = getCurrentInstance()
const sys = uni.getSystemInfoSync()
const chartCssW = Math.min(Math.floor((sys.windowWidth || 375) - 64), 300)

const parentName = computed(() => store.profile.name || '测试家长1')
const parentAvatar = computed(() => store.profile.avatar || '测')
const parentId = '320803-JZ-000123'
const studentId = '320803-XS-001234'

const periodPreset = ref<PeriodPreset>('本月')
const customStart = ref('')
const customEnd = ref('')
const childStat = ref({
  open: false
})
const statsSide = ref(getStatsSide())
const sides = ['school', 'family'] as const
const snapshot = ref<PeriodStatsSnapshot>(emptySnapshot(statsSide.value))
/** 看见努力频次 P（算法实时计算） */
const ringValue = computed(() => ({
  zept: snapshot.value.p.excellent,
  ze2pt: snapshot.value.p.outstanding,
  ze3pt: snapshot.value.p.superb,
  ydpt: snapshot.value.p.guide,
  gjpt: snapshot.value.p.improve,
  zetotal: snapshot.value.p.total,
}))
const unread = ref(0)
const pcts = computed(() =>
  splitThreePct(
    snapshot.value.zeTotal,
    snapshot.value.xeTotal,
    snapshot.value.deTotal,
    snapshot.value.zzeTotal,
  ),
)
const total = ref(0)
const ze = ref(0)
const xe = ref(0)
const de = ref(0)
let loadSeq = 0
async function reloadPeriodStats() {
  const seq = ++loadSeq
  const custom =
    periodPreset.value === '自定义' && customStart.value && customEnd.value
      ? {
          start: new Date(customStart.value.replace(/-/g, '/')),
          end: new Date(customEnd.value.replace(/-/g, '/')),
        }
      : undefined
  try {
    const snap = await loadPeriodStats(resolvePeriod(periodPreset.value, custom), { side: statsSide.value })
    if (seq !== loadSeq) return
    snapshot.value = snap
    ze.value = snap.zeTotal
    xe.value = snap.xeTotal
    de.value = snap.deTotal
    total.value = snap.zzeTotal
  } catch (e: any) {
    uni.showToast({ title: e?.message || '统计加载失败', icon: 'none' })
  }
  nextTick(() => {
    setTimeout(() => {
      drawZze();
      drawRing()
    }, 40)
  })
}

function onSidePick(sd: 'school' | 'family') {
  if (statsSide.value === sd) return
  statsSide.value = sd
  setStatsSide(sd)
  reloadPeriodStats()
}

function onPeriodChange() {
  reloadPeriodStats()
}
function onCustomPeriod(payload: { start: string; end: string }) {
  customStart.value = payload.start
  customEnd.value = payload.end
  reloadPeriodStats()
}
watch(periodPreset, () => reloadPeriodStats())

/** 环上白字灰色描边（与七维图同规格；先对齐再画，避免首段左对齐偏移） */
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
  // 弧长按真实频次占比；每段最少占 4%；0 频次画灰弧、不写字
  const minShare = t * 0.04
  const parts = [
    { cnlabel: '优秀', label: 'ZE', fvalue: s.zept, value: Math.max(s.zept, minShare), color: '#2563eb' },
    { cnlabel: '突出', label: '2ZE', fvalue: s.ze2pt, value: Math.max(s.ze2pt, minShare), color: '#f59e0b' },
    { cnlabel: '卓越', label: '3ZE', fvalue: s.ze3pt, value: Math.max(s.ze3pt, minShare), color: '#10b981' },
    { cnlabel: '引导', label: 'Y', fvalue: s.ydpt, value: Math.max(s.ydpt, minShare), color: '#606060' },
    { cnlabel: '改进', label: 'G', fvalue: s.gjpt, value: Math.max(s.gjpt, minShare), color: '#909090' },
  ]
  const arcTotal = parts.reduce((sum, p) => sum + p.value, 0) || 1
  const gap = 0.05
  const usable = Math.PI * 2 - gap * parts.length
  let start = -Math.PI / 2

  ctx.clearRect(0, 0, w, w)
  ctx.setFillStyle('#ffffff')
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

  ctx.draw()
}
function drawZze() {
  const w = chartCssW
  const ctx = uni.createCanvasContext('homeZzeCanvas', instance?.proxy as any)
  const cx = w / 2
  const cy = w / 2
  const R = w * 0.38
  const r = w * 0.18
  const lw = (R - r) * 0.9
  const s = snapshot.value
  const t = Math.max(s.zzeTotal, 1)
  const [pa, pb, pc] = splitThreePct(ze.value, xe.value, de.value, total.value)
  const parts = [
    { cnlabel: '知当量', label: 'ZE', value: s.zeTotal, color: '#2563eb', pct: pa },
    { cnlabel: '行当量', label: 'XE', value: s.xeTotal, color: '#f59e0b', pct: pb },
    { cnlabel: '对当量', label: 'DE', value: s.deTotal, color: '#10b981', pct: pc },
  ]
  const gap = 0.05
  const usable = Math.PI * 2 - gap * parts.length
  let start = -Math.PI / 2

  ctx.clearRect(0, 0, w, w)
  ctx.setFillStyle('#ffffff')
  ctx.fillRect(0, 0, w, w)

  parts.forEach((p) => {
    const sweep = (Math.max(p.value, 0.01) / t) * usable
    const a0 = start
    const a1 = start + sweep
    ctx.beginPath()
    ctx.arc(cx, cy, (R + r) / 2, a0, a1)
    ctx.setStrokeStyle(p.value > 0 ? p.color : EMPTY_ARC)
    ctx.setLineWidth(lw)
    ctx.stroke()
    start = a1 + gap
    if (p.value <= 0) return
    const mid = a0 + sweep / 2
    const lx = cx + Math.cos(mid) * ((R + r) / 2)
    const ly = cy + Math.sin(mid) * ((R + r) / 2)
    paintLabel(ctx, `${p.cnlabel}`, lx, ly - 14, 12)
    paintLabel(ctx, `${p.label}=${p.value}`, lx, ly, 12)
    paintLabel(ctx, `${p.pct}%`, lx, ly + 12, 10)
  })

  ctx.draw()
}

/** 点击构成图：优先引导至知当量七维穿透（与文案一致） */
function onZzeCanvasTap() {
  goDimsZe()
}
function onRingCanvasTap() {
  uni.switchTab({
    url: `/pages/dims/ring`,
  })
}
function goDimsZe() {
  uni.switchTab({
    url: `/pages/dims/dims?type=ze&period=${encodeURIComponent(periodPreset.value)}`,
  })
}
function goZzeCalc() {
  // uni.switchTab({
  //   url: `/pages/zze/zze?period=${encodeURIComponent(periodPreset.value)}`,
  // })
  uni.switchTab({
    url: `/pages/zze/zze?period=${encodeURIComponent(periodPreset.value)}`,
  })
}
function go(url: string) {
  uni.navigateTo({ url })
}
function switchTab(url: string) {
  uni.switchTab({ url })
}
function childToggle(){
  childStat.value.open = !childStat.value.open;
}

onReady(() => reloadPeriodStats())

onShow(async () => {
  const user = requireLogin()
  if (!user) return
  await refreshCurrentUser()
  statsSide.value = getStatsSide()
  reloadPeriodStats()
  if (isDemoId(user.id)) {
    unread.value = getDemoStampStats().unread
    return
  }
  unread.value = await countUnreadMessages(user.id).catch(() => 0)
})
</script>

<style lang="scss" scoped>
.side-switch {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin: 0 24rpx 16rpx;
}
.side-opt {
  padding: 8rpx 24rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  color: #4b5563;
  background: #eef2f7;
}
.side-opt.on {
  color: #fff;
  background: #2563eb;
}
.side-tip {
  font-size: 22rpx;
  color: #9ca3af;
}
.page {
  min-height: 100vh;
  background: #f9fafb;
  padding-bottom: 30rpx;
  //width: 100vw;
  //width: 100%;
}
.header {
  background: #2563eb;
  padding: 24rpx 32rpx 20rpx;
  color: #fff;
  //width: 100%;
}
.brand-strip {
  display: flex;
  align-items: center;
  //margin-bottom: 20rpx;
}
.brand-logo {
  width: 40rpx;
  height: 46rpx;
  margin-right: 12rpx;
}
.brand-text {
  font-size: 24rpx;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.92);
}
.header-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.user {
  display: flex;
  align-items: center;
  flex: 1;
}
.avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  font-weight: 700;
  margin-right: 18rpx;
}
.user-meta {
  flex: 1;
}
.name {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
}
.sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  opacity: 0.9;
  letter-spacing: 0.5rpx;
}
.bell {
  position: relative;
  padding: 12rpx;
}
.bell-icon {
  font-size: 40rpx;
}
.badge {
  position: absolute;
  top: 0;
  right: 0;
  min-width: 32rpx;
  height: 32rpx;
  background: #ef4444;
  border-radius: 999rpx;
  font-size: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8rpx;
}
.child-card-outer{
  position: relative;
  .child-mask {
    position: fixed;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
  }
  .child-menu {
    position: absolute;
    width: 100%;
    //left: 24rpx;
    //right: 24rpx;
    top: 100%;
    margin-top: 8rpx;
    background: #fff;
    border-radius: 16rpx;
    box-shadow: 0 12rpx 40rpx rgba(15, 23, 42, 0.18);
    overflow: hidden;
    z-index: 40;
    .child-opt{
      position: relative;
      padding: 16rpx 20rpx 16rpx 28rpx;
      &.on{
        *{
          color: #2563eb !important;
          font-weight: 600;
        }

        background: #eff6ff;
        &:before{
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          background-color: #2563eb;
          content: '';
          width: 8rpx;
        }
      }
      .child-name {
        display: block;
        font-size: 24rpx;
        color: black;
        line-height: 1.45;
      }
      .child-id {
        display: block;
        margin-top: 6rpx;
        font-size: 22rpx;
        opacity: 0.9;
        color: black;
      }
    }
  }
}
.child-card {
  margin-top: 20rpx;
  display: flex;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 14rpx;
  overflow: hidden;

}
.child-bar {
  width: 8rpx;
  background: rgba(255, 255, 255, 0.65);
}
.child-body {
  padding: 16rpx 20rpx;
  flex: 1;
  display: flex;
  .child-left{
    flex-grow: 1;
  }
  .child-right{
    flex-shrink: 0;
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.85);
    padding-top: 2rpx;
    .child-caret{
      font-size: 24rpx;
      color: rgba(255, 255, 255, 0.85);
      padding-top: 2rpx;
    }
  }
}
.child-name {
  display: block;
  font-size: 24rpx;
  color: #fff;
  line-height: 1.45;
}
.child-id {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  opacity: 0.9;
}
.card {
  margin: 20rpx 24rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}
.chart-card {
  margin-top: 16rpx;
}
.pad0 {
  padding: 0;
  overflow: hidden;
}
.chart-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #111827;
}
.chart-sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #94a3b8;
}
.chart-wrap {
  position: relative;
  margin: 16rpx auto 8rpx;
}
.canvas {
  display: block;
}
.chart-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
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
.seg-row {
  display: flex;
  gap: 12rpx;
  margin-top: 8rpx;
}
.seg {
  flex: 1;
  text-align: center;
  background: #f8fafc;
  border-radius: 12rpx;
  padding: 14rpx 6rpx;
}
.seg-v {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
}
.seg-k {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #6b7280;
}
.seg-p {
  display: block;
  margin-top: 2rpx;
  font-size: 20rpx;
  color: #94a3b8;
}
.seg.ze .seg-v {
  color: #2563eb;
}
.seg.xe .seg-v {
  color: #f59e0b;
}
.seg.de .seg-v {
  color: #10b981;
}
.quick {
  display: flex;
  margin: 8rpx 24rpx 24rpx;
  gap: 16rpx;
}
.q {
  flex: 1;
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx 12rpx;
  text-align: center;
  font-size: 24rpx;
  color: #374151;
}
.q-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 20rpx;
  color: #fff;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12rpx;
}
.q-icon.blue {
  background: #2563eb;
}
.q-icon.purple {
  background: #7c3aed;
}
.q-icon.green {
  background: #10b981;
}
</style>
