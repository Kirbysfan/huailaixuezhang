<template>
  <view >
    <view class="main_sect">
      <view class="logo-wrap">
        <image class="logo-img" src="/static/logo-zze-light.png" mode="aspectFit" />
      </view>
      <text class="name">ZZE电子章系统</text>
      <text class="slogan">点击下方按钮开始盖章流程</text>
      <button class="begin" @click="stampBegin">开始盖章</button>
      <button class="begin">继续上一次盖章</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {};
  },
  methods: {
    stampBegin(){
      uni.navigateTo({url: '/pages/stamp/choose'})
    }
  },
}
</script>

<style lang="scss" scoped>
.main_sect{
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  background: #2563eb;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  .logo-wrap {
    width: 140rpx;
    height: 140rpx;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 32rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 40rpx;
  }
  .logo-img {
    width: 80rpx;
    height: 92rpx;
  }
  .name {
    color: #fff;
    font-size: 52rpx;
    //font-weight: 700;
    letter-spacing: 6rpx;
  }
  .slogan {
    margin-top: 16rpx;
    color: rgba(255, 255, 255, 0.85);
    font-size: 26rpx;
  }
  .begin{
    width: calc(100% - 224rpx);
    margin-top: 16px;
    border-radius: 64px;
    height: 48px;
    background-color: rgba(255, 255, 255, 0.2);
    border: 1px solid white;
    color: white;
  }
}
</style>
