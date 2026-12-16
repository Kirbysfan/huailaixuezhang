<template>
  <view>
    <view class="select_top">
      <!--      @rightClick="leftClick"-->
      <!--      :autoBack="true"-->
      <up-navbar
          bgColor="#2563eb"

          placeholder
          title="请选择学生"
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
    </view>
    <div v-if="!teacherMode" class="select_main">
      <view class="filter_box">
        <view class="filter">
          按笔画排序
          <text class="caret">▾</text>
        </view>
      </view>

      <view
          v-for="c in kids"
          :key="String(c.Id)"
          class="card"
          @click="toRecord"
      >
        <!--        @click="onSelect(c)"-->
        <!--        @longpress="setCurrent(c)"-->
        <view class="av">{{ c.avatar_text || c.name.slice(0, 1) }}</view>
        <view class="meta">
          <view class="row">
            <text class="name">{{ c.name }}</text>
            <!--            <text class="tag" v-if="Number(c.is_current) === 1">当前</text>-->
          </view>
          <text class="sub">{{ c.class_name || '未填班级' }} · {{ c.card_no }}</text>
          <text class="sub">标签 {{ c.tag || '-' }} · {{ c.school || '未填学校' }}</text>
        </view>
        <!--        <text class="del" @click.stop="onDelete(c)">删除</text>-->
      </view>
    </div>
    <div v-else class="select_main" style="padding-top: 0">

      <view style="position: sticky; top: 120rpx; left: 0; background: #f9fafb; padding-top: 0">
        <!--        <up-search actionText="" actionStyle="display: none" inputStyle="width: 100%" placeholder="搜索学生" v-model="keyword"></up-search>-->
        <view class="filter_box" style="margin-top: 24rpx">
          <view class="filter">
            按笔画排序
            <text class="caret">▾</text>
          </view>
          <view class="filter">
            选择班级
            <text class="caret">▾</text>
          </view>
        </view>
      </view>
      <view style="color: #1d4ed8; font-weight: bold; font-size: 32rpx; padding: 24rpx 0">
        文明市文明区文明小学三(2)班
      </view>
      <!--      c in teacherData-->
      <view class="cards_for_teacher">
        <view
            v-for="c in 50"
            :key="c"
            class="card"
            @click="toRecord"
        >
          <!--        @click="onSelect(c)"-->
          <!--        @longpress="setCurrent(c)"-->
          <view class="av tiny">学</view>
          <!--          <view class="av tiny">{{ c.avatar_text || c.name.slice(0, 1) }}</view>-->
          <view class="meta">
            <view class="row">
              <text class="name">学生{{ c }}</text>
              <!--              <text class="name">{{ c.name }}</text>-->
              <!--            <text class="tag" v-if="Number(c.is_current) === 1">当前</text>-->
            </view>
            <!--            <text class="sub">{{ c.class_name || '未填班级' }} · {{ c.card_no }}</text>-->
            <!--          <text class="sub">标签 {{ c.tag || '-' }} · {{ c.school || '未填学校' }}</text>-->
          </view>
          <!--        <text class="del" @click.stop="onDelete(c)">删除</text>-->
        </view>
      </view>
    </div>
  </view>
</template>

<script lang="ts">
import {ref} from "vue";
import type {ChildRow} from "@/types/user";
import {listChildrenByParent} from "@/services/childRepo";
import {requireLogin} from "@/services/auth";
import {DEMO_CHILDREN, isDemoId} from "@/constants/demoData";


export default {
  setup() {
    const kidsList = ref<ChildRow[]>([]);
    return {kidsList}
  },
  data() {
    return {
      kids: this.kidsList,
      parent_id: '',
      teacherMode: true,
      mode: 0,
      teacherData: [
        {
          Id: '1',
          name: '学生1',
          avatar_text: '学',
          student_no: '320803-XS-001234',
          school: '文明市文明区文明小学',
          class_name: '三(2)班',
          class_code: 'HA-G3-02',
          card_no: '320803-XS-001234',
          tag: '学生1',
          is_current: 1,
          // created_at: daysAgo(60),
        },
        {
          Id: '2',
          name: '学生2',
          avatar_text: '学',
          student_no: '320803-XS-001235',
          school: '文明市文明区文明小学',
          class_name: '三(2)班',
          class_code: 'HA-G1-01',
          card_no: '320803-XS-001235',
          tag: '学生2',
          is_current: 0,
          // created_at: daysAgo(40),
        },
        // {
        //   Id: '3',
        //   name: '学生3',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001236',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001236',
        //   tag: '学生3',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
        // {
        //   Id: '4',
        //   name: '学生4',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001237',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001237',
        //   tag: '学生4',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
        // {
        //   Id: '5',
        //   name: '学生5',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001238',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001238',
        //   tag: '学生5',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
        // {
        //   Id: '6',
        //   name: '学生6',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001239',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001239',
        //   tag: '学生6',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
        // {
        //   Id: '7',
        //   name: '学生7',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001240',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001240',
        //   tag: '学生7',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
        // {
        //   Id: '8',
        //   name: '学生8',
        //   avatar_text: '学',
        //   student_no: '320803-XS-001241',
        //   school: '文明市文明区文明小学',
        //   class_name: '三(2)班',
        //   class_code: 'HA-G1-01',
        //   card_no: '320803-XS-001240',
        //   tag: '学生8',
        //   is_current: 0,
        //   // created_at: daysAgo(40),
        // },
      ]
    };

  },
  methods: {
    getMode() {
      let info = uni.getStorageSync('hlxz_session_user');
      this.teacherMode = info.role == 'school' ? true : false
      // console.log(mode)
    },
    toRecord() {
      uni.navigateTo({url: '/pages/stamp/record'})
    },
    leftClick() {
      uni.switchTab({url: '/pages/stamp/estamp'})
    },
    async reload() {
      if (!this.parentId) {
        this.kids = []
        return
      }
      if (isDemoId(this.parentId)) {
        this.kids = DEMO_CHILDREN.map((c) => ({...c}))
        return
      }
      try {
        this.kids = await listChildrenByParent(parentId.value)
      } catch (e: any) {
        uni.showToast({title: e.message || '加载失败', icon: 'none'})
      }
    },
    toNext() {
    }
  },
  async mounted() {
    this.getMode()
    const user = requireLogin()
    if (!user) return
    this.parentId = user.id
    await this.reload()
    // this.kids = await listChildrenByParent()
  },
}
</script>

<style lang="scss" scoped>
.select_main {
  padding: 24rpx;

  .filter_box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 24rpx;
  }

  .filter {
    font-size: 28rpx;
    color: #9ca3af;
    margin-bottom: 24rpx;

    .caret {
      font-size: 24rpx;
      //color: rgba(255, 255, 255, 0.85);
      padding-top: 2rpx;
    }
  }
}

.cards_for_teacher {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16rpx;

  .card {
    flex-direction: column;
    margin-bottom: 0;
    padding: 22rpx;

    .av {
      margin-right: 0;
    }

    .name {
      font-size: 24rpx;
      text-wrap: nowrap;
    }
  }
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 16rpx;
  display: flex;
  align-items: center;

}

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

  &.tiny {
    width: 66rpx;
    height: 66rpx;
    font-size: 28rpx;
  }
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

.sub {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #9ca3af;
}

.del {
  color: #ef4444;
  font-size: 24rpx;
  padding: 12rpx;
}
</style>
