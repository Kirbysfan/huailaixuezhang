<template>
  <view>
    <up-navbar
        title="录入完成"
        bgColor="#2563eb"
        fixed
        placeholder
        titleStyle="font-weight: bold"
    >
<!--      <template #left>-->
<!--        <view class="u-nav-slot">-->
<!--          <up-icon-->
<!--              color="white"-->
<!--              name="arrow-left"-->
<!--              size="19"-->
<!--              @click="leftClick"-->
<!--          ></up-icon>-->
<!--        </view>-->
<!--      </template>-->
    </up-navbar>
    <view class="success_main">
        <view class="success_icon">
          <up-icon color="white" name="checkmark" size="48"></up-icon>
        </view>
      <h2>录入完成</h2>
      <p class="success_note">如有错误，您有24小时的时间修改此次盖章记录或者重新录入</p>
      <div class="button_group">
        <button class="success_btn">再次录入</button>
        <button class="success_btn" @click="toRecords">修改记录</button>
        <button class="success_btn">重新录入</button>
        <button class="success_btn" @click="toHome">返回首页</button>
      </div>

    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {};
  },
  methods: {
    toAgain(){

    },
    toRecords(){
      uni.reLaunch({url: '/pages/stamp/record_list'})
    },
    toHome(){
      uni.switchTab({url: '/pages/home/home'})
    }
  },
}
</script>

<style lang="scss">
.success_main{
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 96rpx;
  .success_note{
    text-align: center;
    width: 100%;
    max-width: 224px;
    margin-top: 16rpx;
  }
  .button_group{
    display: grid;
    width: 100%;
    padding: 0 24rpx;
    box-sizing: border-box;
    margin-top: 56rpx;
    gap: 24rpx;
    grid-template-columns: repeat(2, 1fr);
    .success_btn{
      width: 100%;
      background-color: #2563eb;
      font-size: 28rpx;
      color: white;
      height: 72rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 72rpx;
    }
  }
}
.success_icon{
  display: flex;
  background-color: #10b981;
  width: 160rpx;
  height: 160rpx;
  border-radius: 100%;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}
</style>
