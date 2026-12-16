<template>
  <view>
    <!--此页面已被确认不需要-->
    <view class="card_outer">
      <view class="card">
        <view class="av">学</view>
        <view class="meta">
          <view class="row">
            <text class="name">学生1</text>
          </view>
          <text class="sub">三(2)班 · 320803-XS-001234</text>
          <text class="sub">标签 学生1 · 文明市文明区文明小学</text>
        </view>
        <div class="button_set">
<!--          <view class="export_button">-->
<!--            导出PDF-->
<!--          </view>-->
          <view class="export_button">
            切换学生
          </view>
        </div>
      </view>
      <!--      @click="toggle"-->
      <view class="period-bar">
        <view class="period-main" >
          <!--      <text class="period-text">-->
          <!--        {{ label }}-->
          <!--      </text>-->

          <div class="period-text">
            <span>当前统计周期：2026年12月1日-2026年12月31日（本月）</span>
            <!--          <span>{{label.period}}</span><br>-->
            <!--        <span>{{label.total}}</span>-->
          </div>
          <text class="period-caret">▾</text>
          <!--        <text class="period-caret">{{ open ? '▴' : '▾' }}</text>-->
        </view>
      </view>
    </view>
    <view class="records_list">
      <view class="record_card">
        <view class="line_1">
          <view class="date">2026-12-14 16:00:00</view>
          <view class="badge_name ze">知章</view>
        </view>
        <view class="line_2">
          <div class="recognized_result">
            今天学生1又被坏学生欺负了，但是这次他选择直接向老师举报
          </div>
          <div class="result_sect ze">
            <span class="badge_name ">知章 4-3-1：</span>生气时能选择深呼吸、暂时离开或安静一会儿来冷静，不伤害自己和他人
          </div>
        </view>
        <view class="line_3">
          <view style="color: #FF6F00">可在11:59:59内修改</view>
          <view class="button_group">
            <button class="result_btn">修改</button>
            <button class="result_btn">移除</button>
          </view>
        </view>
      </view>
      <view class="record_card">
        <view class="line_1">
          <view class="date">2026-12-14 11:30:00</view>
          <view class="badge_name ze">知章（批量盖章）</view>
        </view>
        <view class="line_2">
          <div class="recognized_result">
            在今天的语文课上，全班同学都迅速进入了上课状态
          </div>
          <div class="result_sect ze">
            <span class="badge_name ">知章 1-1-1：</span>迅速进入上课状态，准备好学习用品
          </div>
        </view>
        <view class="line_3">
          <view style="color: #FF6F00">可在7:29:59内修改</view>
          <view class="button_group">
            <button class="result_btn">修改</button>
            <button class="result_btn">移除</button>
          </view>
        </view>
      </view>
      <view class="record_card">
        <view class="line_1">
          <view class="date">2026-12-13 18:00:00</view>
          <view class="badge_name xe">行章</view>
        </view>
        <view class="line_2">
<!--          <div class="recognized_result">-->
<!--            累计取得10枚知章-->
<!--          </div>-->
          <div class="result_sect xe">
            <span class="badge_name xe">行章：</span>每取得10枚知章自动获得1枚行章
          </div>
        </view>
        <view class="line_3">
          <view style="color: #666">不可修改</view>
<!--          <view class="button_group">-->
<!--            <button class="result_btn">修改</button>-->
<!--            <button class="result_btn">移除</button>-->
<!--          </view>-->
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {};
  }
}
</script>

<style lang="scss">
.card_outer{
  width: 100%;
  position: sticky;
  top: 44px;
}
.card {
  width: 100%;
  background: #fff;
  border-radius: 0 !important;
  //border-radius: 20rpx;
  padding: 28rpx;
  margin: 0 !important;
  //margin-bottom: 16rpx;
  display: flex;
  align-items: center;
  //border-bottom: 1px solid #d0d0d0;
  box-sizing: border-box;
  .av {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    background: #dbeafe;
    color: #2563eb;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 20rpx;
    &.tiny{
      width: 66rpx;
      height: 66rpx;
      font-size: 28rpx;
    }
  }
  .meta{
    flex-grow: 1;
  }
  .name {
    font-size: 30rpx;
    font-weight: 600;
  }

  .tag {
    background: #eff6ff;
    color: #2563eb;
    font-size: 20rpx;
    padding: 4rpx 12rpx;
    border-radius: 999rpx;
  }
  .button_set{
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    .export_button{
      font-size: 24rpx;
      background-color: #2563eb;
      color: white;
      padding: 12rpx 24rpx;
      border-radius: 96rpx;
    }
  }

}
.sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #9ca3af;
}
.period-bar {
  position: sticky;
  top: 88rpx;
  z-index: 20;
  //background: #2563eb;
  background: white;
  padding: 12rpx 24rpx 16rpx;
  border-bottom: 1rpx solid #d0d0d0;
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
}
.record_card {
  margin: 20rpx 24rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
  .line_1{
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 24rpx;
    .date{
      color: #666;
    }
    .badge_name{
      &.ze{
        color: #2563eb;
      }
      &.xe{
        color: #f59e0b;
      }
      &.de{
        color: #10b981;
      }
    }
  }
  .line_2{
    margin-top: 16rpx;
    .recognized_result {
      box-sizing: border-box;
      background-color: #f8f8f8;
      width: 100%;
      font-size: 28rpx;
      padding: 18rpx;
      border-radius: 8rpx;
    }
    .result_sect{
      font-size: 24rpx;
      margin-top: 16rpx;
      &.ze{
        color: #2563eb;
      }
      &.xe{
        color: #f59e0b;
      }
      &.de{
        color: #10b981;
      }
      .badge_name{
        font-weight: bold;
      }
    }

  }
  .line_3{
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 24rpx;
    margin-top: 16rpx;
    .button_group{
      display: flex;
      gap: 16rpx;
      .result_btn{
        display: flex;
        align-items: center;
        justify-content: center;
        height: 56rpx;
        font-size: 24rpx;
        background-color: #2563eb;
        color: white;
        border: none;
        border-radius: 56rpx;
      }
    }
  }
}
</style>
