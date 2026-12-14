<template>
  <view>
    <up-navbar
        :title="mode == 1 || mode == 3? '语音录入' : '文字录入'"
        bgColor="#2563eb"
        fixed
        placeholder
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
    </up-navbar>
    <view class="voice_sect">
      <view class="info_list">
        <view class="info">
          <view class="info_inner" v-if="mode == 1 || mode == 3">
            <div class="recognized_result" v-if="mode == 3">在今天的语文课上，全班同学都迅速进入了上课状态</div>
            <div class="recognized_result" v-if="mode == 1">今天学生1又被坏学生欺负了，但是这次他选择直接向老师举报</div>

            <!--            <span>-->
            <!--            <up-icon-->
            <!--                color="#2563eb"-->
            <!--                name="edit-pen"-->
            <!--                size="28"-->
            <!--                @click="leftClick"-->
            <!--            ></up-icon>-->
            <!--          </span>-->
          </view>
          <view class="text_info_inner" v-else>
            <up-textarea v-model="text_cont" maxlength="100" count></up-textarea>
            <div class="flex" style="gap: 8rpx">
              <button class="detect_btn empty">清空</button>
              <button class="detect_btn">识别</button>
            </div>

          </view>
          <!--          <view class="info_result ze">-->
          <!--            系统匹配编码：知章1-1-1，迅速进入上课状态，准备好学习用品-->
          <!--          </view>-->
          <view class="info_final">
            <p class="info_sect "><span>章型：</span><span class="ze">知章</span></p>
            <div class="info_multiline">
              <span style="flex-shrink: 0">编码：</span>
              <div class="multi_codes" v-if="mode == 1 || mode == 2">
                <p>
                  <span>4-3-1，生气时能选择深呼吸、暂时离开或安静一会儿来冷静，不伤害自己和他人</span>
                  <up-checkbox-group>
                    <up-checkbox checked
                    >
                    </up-checkbox>
                  </up-checkbox-group>

                </p>
                <p>
                  <span>4-3-3，课间活动遵守规则，不追逐打闹</span>
                  <up-checkbox-group>
                    <up-checkbox
                    >
                    </up-checkbox>
                  </up-checkbox-group>
                </p>
                <p>
                  <span>4-3-2，与同学发生矛盾时，能先冷静，再尝试用语言沟通解决</span>
                  <up-checkbox-group>
                    <up-checkbox
                    >
                    </up-checkbox>
                  </up-checkbox-group>
                </p>
              </div>
              <span v-else>1-1-1，迅速进入上课状态，准备好学习用品</span>
            </div>
<!--            <p class="info_multiline"><span style="flex-shrink: 0">编码：</span><span>1-1-1，迅速进入上课状态，准备好学习用品</span></p>-->
            <p class="low_confidence_warning" v-if="mode == 1 || mode == 2">本次分析存在多种可能结果，请选择最匹配的一项</p>
            <p class="low_confidence_warning" v-else>检测到群体行为特征，轻触确认录入将为50名学生盖章</p>
<!--            <p class="info_sect"><span>数量：</span><span>5枚</span></p>-->
            <hr v-if="mode == 3 || mode == 4">
            <div class="multiselect_outer" v-if="mode == 3 || mode == 4">
              <div class="multiselect_title">
                <p>请选择学生</p>
                <button class="detect_btn">全不选</button>
              </div>
              <up-checkbox-group class="multiselect_sect">
                <up-checkbox v-for="(item, index) in 50" checked :key="index" :label="`学生${index + 1}`">
                </up-checkbox>
              </up-checkbox-group>
            </div>
            <hr>
            <p class="info_sect total">
<!--              <span>总当量：</span><span class="ze_total" style="margin-bottom: -8rpx">5ZE</span>-->
              <span style="flex-shrink: 0; display: flex; align-items: center;">
                <up-icon
                    color="#2563eb"
                    name="edit-pen"
                    size="24"
                    @click="leftClick"
                ></up-icon>
                编辑结果
              </span>
            </p>
          </view>

        </view>
      </view>
    </view>
    <w_bottom_safe height="240px"></w_bottom_safe>
    <view v-if="mode == 1 || mode == 3" class="page-foot">

      <view class="safe-fixed-bottom">
        <view style="width: 100%">
<!--          <view style="text-align: center; color: #333; font-size: 24rpx; margin-bottom: 16rpx">-->
<!--            按住下方按钮开始录音，每次可录制最多10秒钟-->
<!--          </view>-->
          <view style="text-align: center; color: #333; font-size: 24rpx; margin-bottom: 16rpx">
            请确认识别结果，若有异议可编辑或重新识别
          </view>
          <view class="mic-btn">
            <up-icon
                color="#2563eb"
                name="mic"
                size="32"
            ></up-icon>
          </view>
          <view class="btns flex-center">
            <view class="btn flex-center" @click="toSuccess()">
              {{mode ==3 || mode ==4? '批量' : '确认'}}录入
            </view>
            <view class="btn flex-center">
              重新录入
            </view>
          </view>
        </view>

      </view>
    </view>
    <view v-else class="page-foot">

      <view class="safe-fixed-bottom">
        <view style="width: 100%">
          <!--          <view style="text-align: center; color: #333; font-size: 24rpx; margin-bottom: 16rpx">-->
          <!--            按住下方按钮开始录音，每次可录制最多10秒钟-->
          <!--          </view>-->
          <view class="btns flex-center">
            <view class="btn flex-center" @click="toSuccess()">
              {{mode ==3 || mode ==4? '批量' : '确认'}}录入
            </view>
          </view>
        </view>

      </view>
    </view>
  </view>
</template>

<script>
import W_bottom_safe from "@/components/w_bottom_safe.vue";

export default {
  components: {W_bottom_safe},
  data() {
    return {
      mode: 1, //1:语音录入 2:文字录入 3:批量录入（语音） 4:批量录入（文字）
      text_cont: '今天学生1又被坏学生欺负了，但是这次他选择直接向老师举报'
    };
  },
  methods: {
    leftClick() {
      uni.navigateTo({url: '/pages/stamp/record'})
    },
    toSuccess(){
      uni.navigateTo({url: '/pages/stamp/e_success'})
    }
  },
  onLoad(option) {
    this.mode = option.mode
    if (this.mode == 4){
      this.text_cont = '在今天的语文课上，全班同学都迅速进入了上课状态'
    }
  },
}
</script>

<style lang="scss">
:deep(.u-textarea){
  border: 1px solid #f0f0f0 !important;
  background-color: #f8f8f8 !important;
  width: 100%;
  box-sizing: border-box;
}
:deep(.u-textarea__count){
  background: transparent !important;
}
:deep(.u-textarea__field){
  color: black !important;
  font-size: 28rpx !important;
}
.text_info_inner{
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  overflow: hidden;
  gap: 16rpx;
}
.detect_btn{
  margin: 0;
  font-size: 24rpx;
  border: none;
  color: white;
  background-color: #2563eb;
  border-radius: 40rpx;
  &.empty{
    background: #dddddd;
    color: #333;
  }
}
.multiselect_outer{
  .multiselect_title{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8rpx;
    p{
      font-size: 28rpx;

    }
  }

  .multiselect_sect{
    display: grid !important;
    grid-template-columns: repeat(3, 1fr);

    :deep(.u-checkbox__icon-wrap){
      width: 16px !important;
      height: 16px !important;
    }
    :deep(.u-checkbox__label-wrap){
      span{
        color: #333 !important;
        font-size: 28rpx;
      }
    }
  }
}

.info_list {
  padding: 24rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 24rpx;

  .info {
    width: 100%;
    padding: 32rpx;
    box-sizing: border-box;
    background-color: white;
    box-shadow: 0 0 10rpx 1rpx rgba(0, 0, 0, 0.1);
    border-radius: 8rpx;

    .info_inner {
      display: flex;
      align-items: center;
      gap: 8rpx;

      .recognized_result {
        background-color: #f8f8f8;
        width: 100%;
        font-size: 28rpx;
        padding: 24rpx;
        border-radius: 8rpx;
      }
    }

    .info_result {
      font-size: 24rpx;
      margin-top: 8rpx;

      &.ze {
        color: #2563eb;
      }
    }

    .info_final {
      margin-top: 24rpx;
      display: flex;
      flex-direction: column;
      gap: 12rpx;
      .info_sect {
        display: flex;
        &.total{
          align-items: flex-end;
        }
        //justify-content: space-between;
        //align-items: flex-start;
        .ze{
          color: #2563eb;
          font-weight: bold;
        }
        .ze_total{
          font-size: 38rpx;
          font-weight: bold;
          color: #2563eb;
          flex-grow: 1;
        }
      }
      .low_confidence_warning{
        font-size: 24rpx;
        color: #EF5350;
      }
      .info_multiline{
        display: flex;
        align-items: flex-start;
        //flex-direction: column;
        //gap: 12rpx;
        .multi_codes{
          display: flex;
          flex-direction: column;
          gap: 16rpx;
          p{
            display: flex;
            align-items: flex-start;
            gap: 16rpx;
            span{
              flex-grow: 1;
            }
            :deep(.u-checkbox){
              margin-top: 0;
            }
          }
        }
      }
    }
  }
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

  .safe-fixed-bottom {
    box-sizing: border-box;
    height: max-content;
  }

  .mic-btn {
    margin: 0 auto 24rpx;
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid #2563eb;
    border-radius: 100%;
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
