<template>
  <view>
    <up-navbar
        bgColor="#2563eb"
        fixed
        placeholder
        title="记录册"
        titleStyle="font-weight: bold"
    >
      <template #left>
        <view class="u-nav-slot">
          <up-icon
              color="white"
              name="arrow-left"
              size="19"
              @click="leftClick"
          ></up-icon>
        </view>
      </template>
      <template #right>
        <view class="u-nav-slot">
          <up-icon
              color="white"
              name="question"
              size="19"
              @click="openHelp"
          ></up-icon>
        </view>
      </template>
    </up-navbar>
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
          <view class="export_button">
            导出PDF
          </view>
          <view class="export_button">
            盖章历史
          </view>
        </div>
<!--        @click="toRecords"-->
      </view>
<!--      @click="toggle"-->
      <view class="period-bar">
        <view class="period-main" >
          <!--      <text class="period-text">-->
          <!--        {{ label }}-->
          <!--      </text>-->

          <div class="period-text">
            <span>当前统计周期：2026年11月1日-2026年11月30日（本月）</span>
            <!--          <span>{{label.period}}</span><br>-->
            <!--        <span>{{label.total}}</span>-->
          </div>
          <text class="period-caret">▾</text>
          <!--        <text class="period-caret">{{ open ? '▴' : '▾' }}</text>-->
      </view>
      </view>
    </view>

    <view>

    </view>
    <div class="zoom_area">
      <table class="record_table" style="">
        <tbody>
        <tr class="row1st">
          <td class="timecol" style="">时间</td>
          <td class="stampcol" colspan="7">电子章</td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td class="timecol"></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        </tbody>
      </table>
    </div>
    <w_bottom_safe height="120"></w_bottom_safe>
    <view class="page-foot">
      <view class="safe-fixed-bottom">
        <view class="btns flex-center">
          <view class="btn flex-center" @click="toVoice">
            按住说话（语音录入）
          </view>
          <view class="btn flex-center" @click="toText">
            手动输入（文字录入）
          </view>
        </view>
      </view>
    </view>
    <el-dialog v-model="showHelp" title="帮助说明" width="90%" align-center="true">
     <div style="font-size: 28rpx; display: flex; flex-direction: column; gap: 16rpx">
       <h4>一：语音或手动输入描述学生具体行为。含：</h4>
       <ol style="padding-left: 56rpx">
         <li>具体场景：行为发生在什么情境下？例如“语文课堂”“户外体育课”；</li>
         <li>具体行为：孩子做了什么？说了什么？例如“上课主动举手发言”“在本学科的学习或回答中，引用了其他学科的知识或方法”；</li>
         <li>行为发生前的情况（可选）。例如“和同学产生矛盾”“看上去很开心”。</li>
       </ol>
       <h4>二：每次盖章后拥有 24 小时修正窗口。24 小时倒计时结束，本条电子章记录将永久锁定，任何人永久无法修改。24 小时内，点击记录旁的【重新录入】，旧记录直接清除，重新描述学生表现、重新匹配编码。</h4>
       <h4>三：匹配完成后会出现三个按钮：确认、手工调整、重新录入，需要主动操作才会生成电子章，系统不会自动盖章。<br></h4>
       <h4>四：系统会根据描述的具体行为自动匹配编码，或盖章建议，同时会读出编码含义，方便核对是否匹配正确。</h4>
     </div>
    </el-dialog>
  </view>
</template>

<script>
import w_bottom_safe from "@/components/w_bottom_safe.vue";
export default {
  components: {
    w_bottom_safe
  },
  data() {
    return {
      showHelp: false
    };
  },
  methods: {
    openHelp(){
      this.showHelp = true;
    },
    toRecords(){
      uni.redirectTo({url: '/pages/stamp/record_list'})
    },
    leftClick() {
      uni.navigateTo({url: '/pages/stamp/choose'})
    },
    toVoice(){
      uni.navigateTo({url: '/pages/stamp/record_data?mode=1'})
    },
    toText(){
      uni.navigateTo({url: '/pages/stamp/record_data?mode=2'})
    }
  },
}
</script>

<style lang="scss" scoped>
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
.record_table {
  width: 100%;
  border: 1px solid #000;
  border-collapse: collapse;
  td{
    height: 40px;
    border: 1px dashed #000
  }
  .timecol{
    border: 1px solid #000;
    width:40px;
    text-align: center;
  }
  .row1st{

    .stampcol{
      border: 1px solid #000;
      text-align: center
    }
  }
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

.zoom_area{
  background: white;
  overflow: hidden;
  min-height: 100%;
  //height: 100vh;
  padding: 24rpx;
}
.page-foot {
  .grid-box {
    // flex: 1;
    padding-right: 20rpx;

    .grid-item {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      margin: auto 8rpx;
      &.share_btn {
        background-color: none;
        border-radius: none;
        border: none !important;
        outline: none !important;
        padding: 0 !important;
        margin: 0;
        height: auto !important;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        line-height: unset !important;
      }
      .btn-kefu {
        position: absolute;
        opacity: 0;
        z-index: 2;
        left: 0;
        top: 0;
        right: 0;
        bottom: 0;
      }

      .icon-box {
        position: relative;
        width: 40rpx;
        height: 40rpx;
        display: flex;
        justify-content: center;
        align-items: center;
        &.fav {
          .icon {
            width: 40rpx;
            height: 40rpx;
          }
        }
        .icon {
          width: 36rpx;
          height: 36rpx;
        }

        .cart-number {
          position: absolute;
          z-index: 2;
          right: -20rpx;
          top: -20rpx;

          padding: 2rpx;
          min-width: 30rpx;
          background: #ff0000;
          color: #ffffff;
          border-radius: 50%;
          font-size: 20rpx;
        }
      }

      .title {
        font-size: 24rpx;
        color: #333;
        white-space: nowrap;
      }
    }
  }
.safe-fixed-bottom{
  box-sizing: border-box;
}
  .btns {
    flex-grow: 3;
    gap: 16rpx;
    .btn {
      font-family: PingFang SC, PingFang SC, sans-serif;
      // font-weight: bold;
      font-size: 28rpx;
      color: #ffffff;
      width: 100%;
      height: 80rpx;
      background: #2563eb;
      border-radius: 40rpx;

      &.btn-disabled {
        background: #dddddd;
      }

      &[disabled] {
        background: #dddddd;
      }
    }
  }
}
</style>
