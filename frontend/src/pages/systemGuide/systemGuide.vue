<template>
  <view class="page">
    <view class="card">
      <text class="h">第一层：评价逻辑</text>
      <text class="p">格/致看智育过程与结果；诚看德育；正看心理健康；体/美/劳对应体育、美育、劳育。老师打开七维，一眼知道「这一维代表什么、怎么积起来」。</text>
    </view>
    <view class="card">
      <text class="h">第二层：公式推演（简化）</text>
      <text class="p">阶位基准：Vn = V₁ × K^(n-1)。示例 K=10 时，知章基准1、行章10、对章100。</text>
      <text class="p">算例：500个知章 + 100个行章 + 1个对章 → ZZE = 1×500 + 10×100 + 100×1 = 1600（示意，当前界面用占位数据）。</text>
      <text class="p muted">正式换算系数待确认后替换；α 当前全为1，ZE = Z × α。</text>
    </view>
    <view class="card">
      <text class="h">第三层：编码规则</text>
      <text class="p">四角编码：左上一级维度(1–7 格致诚正体美劳)，右上二级，左下三级，右下特色（默认0）。</text>
      <text class="p">五段式数据包：评价人,时间,地区,学校学生,评价信息。段间英文逗号，段内横线。</text>
    </view>
    <view class="card">
      <text class="h">第四层：完整公式体系</text>
      <text class="p">详见发明专利 CN122573655A。场景修正因子 α、区域难度系数 β、K₁/K₂ 拆解已预留，本期前端不运算。</text>
    </view>
    <view class="card">
      <text class="h">{{ map.title }}</text>
      <view v-for="it in map.items" :key="it.short" class="map-item">
        <text class="map-k">{{ it.short }}</text>
        <text class="map-v">{{ it.text }}</text>
      </view>
      <text class="link" v-for="l in map.links" :key="l">· {{ l }}</text>
    </view>
    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { FIVE_EDU_MAP_COPY } from '@/constants/periodStats'
const map = FIVE_EDU_MAP_COPY
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f9fafb;
  padding: 24rpx;
}
.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}
.h {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12rpx;
}
.p {
  display: block;
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.7;
  margin-bottom: 8rpx;
}
.muted {
  color: #9ca3af;
  font-size: 22rpx;
}
.map-item {
  margin-bottom: 16rpx;
}
.map-k {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #1d4ed8;
  margin-bottom: 4rpx;
}
.map-v {
  display: block;
  font-size: 24rpx;
  color: #4b5563;
  line-height: 1.6;
}
.link {
  display: block;
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.7;
}
</style>
