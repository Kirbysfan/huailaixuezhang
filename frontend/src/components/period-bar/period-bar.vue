<template>
  <view class="period-bar">

    <view class="period-main"  @click="toggle">
<!--      <text class="period-text">-->
<!--        {{ label }}-->
<!--      </text>-->

      <div class="period-text">
        <span>{{label.period}}</span><br>
<!--        <span>{{label.total}}</span>-->
      </div>
      <text class="period-caret">{{ open ? '▴' : '▾' }}</text>
    </view>
    <view v-if="open" class="period-mask" @click="open = false" />
    <view v-if="open" class="period-menu">
      <text
        v-for="opt in options"
        :key="opt"
        class="period-opt"
        :class="{ on: opt === modelValue }"
        @click="pick(opt)"
      >{{ opt }}</text>
    </view>
    <view class="period-main" v-if="!show" @click="show = true">
      <div class="period-text">
        <div>👉本周期自动评价</div>
      </div>
    </view>
    <view v-else>
      <div class="period-text">
        <span>{{label.based}}</span>
      </div>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  PERIOD_OPTIONS,
  formatPeriodLabel,
  resolvePeriod,
  type PeriodPreset,
} from '@/constants/periodStats'

const props = defineProps<{
  modelValue: PeriodPreset
  customStart?: string
  customEnd?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: PeriodPreset): void
  (e: 'change', v: PeriodPreset): void
  (e: 'custom', payload: { start: string; end: string }): void
}>()
const show = ref(false)
const open = ref(false)
const options = PERIOD_OPTIONS

const label = computed(() => {
  const custom =
    props.modelValue === '自定义' && props.customStart && props.customEnd
      ? {
          start: new Date(props.customStart.replace(/-/g, '/')),
          end: new Date(props.customEnd.replace(/-/g, '/')),
        }
      : undefined
  return formatPeriodLabel(resolvePeriod(props.modelValue, custom))
})

function toggle() {
  open.value = !open.value
}

function pick(opt: PeriodPreset) {
  open.value = false
  if (opt === '自定义') {
    pickCustom()
    return
  }
  emit('update:modelValue', opt)
  emit('change', opt)
}

function pickCustom() {
  const now = resolvePeriod('本月')
  const toStr = (d: Date) => {
    const m = `${d.getMonth() + 1}`.padStart(2, '0')
    const day = `${d.getDate()}`.padStart(2, '0')
    return `${d.getFullYear()}-${m}-${day}`
  }
  // H5 / 小程序统一：先选起止日（简化为两段弹窗）
  uni.showModal({
    title: '自定义起始日',
    editable: true,
    placeholderText: 'YYYY-MM-DD',
    content: props.customStart || toStr(now.start),
    success: (res1) => {
      if (!res1.confirm) return
      const start = (res1.content || '').trim() || toStr(now.start)
      uni.showModal({
        title: '自定义结束日',
        editable: true,
        placeholderText: 'YYYY-MM-DD',
        content: props.customEnd || toStr(now.end),
        success: (res2) => {
          if (!res2.confirm) return
          const end = (res2.content || '').trim() || toStr(now.end)
          emit('update:modelValue', '自定义')
          emit('custom', { start, end })
          emit('change', '自定义')
        },
      })
    },
  })
}
</script>

<style lang="scss" scoped>
.period-bar {
  position: sticky;
  top: 88rpx;
  z-index: 20;
  //background: #2563eb;
  background: white;
  padding: 12rpx 24rpx 16rpx;
  border-bottom: 1rpx solid #d0d0d0;
}
.period-main {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
}
.period-text {
  flex: 1;
  font-size: 22rpx;
  line-height: 1.55;
  //color: rgba(255, 255, 255, 0.95);
  //color: black;
  color: #2563eb;
  font-weight: 600;
}
.period-caret {
  font-size: 24rpx;
  //color: rgba(255, 255, 255, 0.85);
  //color: black;
  color: #2563eb;
  padding-top: 2rpx;
}
.period-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
}
.period-menu {
  position: absolute;
  left: 24rpx;
  right: 24rpx;
  top: 100%;
  margin-top: 8rpx;
  background: #fff;
  border-radius: 16rpx;
  box-shadow: 0 12rpx 40rpx rgba(15, 23, 42, 0.18);
  overflow: hidden;
  z-index: 40;
}
.period-opt {
  display: block;
  padding: 24rpx 28rpx;
  font-size: 28rpx;
  color: #374151;
  border-bottom: 1rpx solid #f3f4f6;
}
.period-opt:last-child {
  border-bottom: none;
}
.period-opt.on {
  color: #2563eb;
  font-weight: 600;
  background: #eff6ff;
}
</style>
