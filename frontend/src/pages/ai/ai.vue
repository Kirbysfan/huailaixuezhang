<template>
  <view class="page">
    <view class="hero">
      <view class="badge">AI</view>
      <text class="title">AI 互动</text>
      <text class="desc">功能建设中，敬请期待</text>
    </view>
    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f9fafb;
}
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 220rpx;
}
.badge {
  width: 140rpx;
  height: 140rpx;
  border-radius: 36rpx;
  background: #eff6ff;
  color: #2563eb;
  font-size: 52rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.title {
  margin-top: 32rpx;
  font-size: 36rpx;
  font-weight: 600;
  color: #111827;
}
.desc {
  margin-top: 16rpx;
  font-size: 26rpx;
  color: #9ca3af;
}
</style>
