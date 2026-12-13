<template>
  <view class="page">
    <view class="card">
      <text class="title">{{ SIDE_LABEL.school }}参数</text>
      <text class="sub">仅学校最高权限账号可调（PDF 注 4），作用于本校所有学生的学校端统计；家庭端使用默认参数，家长与教师不可调。</text>
      <view class="row">
        <text class="k">学校名称</text>
        <input class="inp" v-model="schoolName" placeholder="与孩子档案中的学校名称一致" @blur="reload" />
      </view>
      <text class="meta">当前版本 v{{ current.version }}{{ current.changedAt ? ' · 上次调整 ' + fmtDate(current.changedAt) : ' · 使用默认参数' }}</text>
      <text class="meta" v-if="nextAllowed">下次可调整：{{ nextAllowed }}（两次调参间隔不少于 90 天）</text>
    </view>

    <view class="card">
      <text class="title">权重系数 α（&gt;0；=1 基准，&gt;1 强化，0~1 弱化）</text>
      <view class="row">
        <text class="k">知章 α 默认</text>
        <input class="inp num" type="digit" v-model="form.alphaZ" :disabled="!canEdit" />
      </view>
      <view class="row" v-for="d in dims" :key="d.i">
        <text class="k">{{ d.short }}（{{ d.name }}）α_{{ d.i }}</text>
        <input class="inp num" type="digit" v-model="form.alphaDim[d.i]" placeholder="同默认" :disabled="!canEdit" />
      </view>
      <view class="row">
        <text class="k">行章 α_X</text>
        <input class="inp num" type="digit" v-model="form.alphaX" :disabled="!canEdit" />
      </view>
      <view class="row">
        <text class="k">对章 α_D</text>
        <input class="inp num" type="digit" v-model="form.alphaD" :disabled="!canEdit" />
      </view>
    </view>

    <view class="card">
      <text class="title">跃迁倍数（5 ≤ k ≤ 20）</text>
      <view class="row">
        <text class="k">k1 知→行</text>
        <input class="inp num" type="digit" v-model="form.k1" :disabled="!canEdit" />
      </view>
      <view class="row">
        <text class="k">k2 行→对</text>
        <input class="inp num" type="digit" v-model="form.k2" :disabled="!canEdit" />
      </view>
      <view class="row">
        <text class="k">进阶阈值（枚知章进 1 行章）</text>
        <input class="inp num" type="number" v-model="form.promotion" :disabled="!canEdit" />
      </view>
      <text class="meta">w1 = w2 = w3 = 1.0、β = 1.0 为固定值，当前不可调（β 与区域函数 F 后续开发）</text>
    </view>

    <view class="card warn-card">
      <text class="warn">参数调整后将覆盖前面数据的统计结果（原始盖章记录不变，统计按新参数实时重算），请谨慎调节。</text>
    </view>

    <button class="primary" :disabled="!canEdit || saving" :loading="saving" @click="onSave">
      {{ canEdit ? '保存参数' : '暂不可调整' }}
    </button>

    <view class="card" v-if="history.length">
      <text class="title">调整记录</text>
      <text class="meta" v-for="h in history" :key="h.version">
        v{{ h.version }} · {{ fmtDate(h.changedAt) }} · {{ h.operator || '—' }} · k1={{ h.params.k1 }} k2={{ h.params.k2 }} α={{ h.params.alphaZ.default }}
      </text>
    </view>
    <copyright-footer />
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { canAdjustParams, DIM_META, mergeParams, defaultParams, validateParams, type ZzeParams } from '@/algorithm/zze'
import { requireLogin } from '@/services/auth'
import { listParamHistory, loadParams, saveParams, type ParamScope, type ParamVersion } from '@/services/zzeParamRepo'
import { SIDE_LABEL } from '@/services/zzeStats'

const dims = DIM_META
const user = ref<any>(null)
const isSchoolAdmin = computed(() => user.value?.role === 'school')
const schoolName = ref('')
const current = ref<ParamVersion>({ params: defaultParams(), version: 0, changedAt: null, operator: '' })
const history = ref<ParamVersion[]>([])
const saving = ref(false)

const form = reactive({
  alphaZ: '1',
  alphaDim: {} as Record<number, string>,
  alphaX: '1',
  alphaD: '1',
  k1: '10',
  k2: '10',
  promotion: '10',
})

const gate = computed(() => canAdjustParams(current.value.changedAt))
/** 仅学校最高权限可调；再叠加 90 天间隔 */
const canEdit = computed(() => isSchoolAdmin.value && gate.value.ok)
const nextAllowed = computed(() => (gate.value.nextAllowed && !gate.value.ok ? fmtDate(gate.value.nextAllowed.toISOString()) : ''))

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function scope(): ParamScope {
  const u = user.value
  const demo = String(u?.id || '').startsWith('demo_')
  return { side: 'school', scopeId: demo ? 'demo' : schoolName.value.trim(), demo }
}

function fillForm(p: ZzeParams) {
  form.alphaZ = String(p.alphaZ.default)
  form.alphaDim = {}
  for (const d of DIM_META) {
    const v = p.alphaZ.byCode?.[String(d.i)]
    if (v != null) form.alphaDim[d.i] = String(v)
  }
  form.alphaX = String(p.alphaX.default)
  form.alphaD = String(p.alphaD.default)
  form.k1 = String(p.k1)
  form.k2 = String(p.k2)
  form.promotion = String(p.promotionThreshold)
}

async function reload() {
  const sc = scope()
  if (!sc.scopeId) return
  current.value = await loadParams(sc)
  history.value = await listParamHistory(sc)
  fillForm(current.value.params)
}

function readForm(): ZzeParams {
  const byCode: Record<string, number> = { ...(current.value.params.alphaZ.byCode || {}) }
  for (const d of DIM_META) {
    const raw = String(form.alphaDim[d.i] ?? '').trim()
    if (raw === '') delete byCode[String(d.i)]
    else byCode[String(d.i)] = Number(raw)
  }
  // 基线用库里已有的参数，不是 defaultParams()：
  // 页面只编辑 default 与 byCode，若从默认值起拼，会把库里已配的 byM / byN 冲成空。
  // byCode 合并后再整表覆盖：mergeParams 是 {...base,...patch}，面板里清空的维 α 否则会被基线旧键加回来。
  const next = mergeParams(current.value.params, {
    alphaZ: { default: Number(form.alphaZ), byCode },
    alphaX: { default: Number(form.alphaX) },
    alphaD: { default: Number(form.alphaD) },
    k1: Number(form.k1),
    k2: Number(form.k2),
    promotionThreshold: Math.round(Number(form.promotion)),
  })
  next.alphaZ = { default: Number(form.alphaZ), byCode }
  return next
}

function ask(title: string, content: string): Promise<boolean> {
  return new Promise((resolve) => {
    uni.showModal({ title, content, success: (r) => resolve(!!r.confirm), fail: () => resolve(false) })
  })
}

async function onSave() {
  if (!isSchoolAdmin.value) {
    uni.showToast({ title: '参数调节仅对学校最高权限开放', icon: 'none' })
    return
  }
  const sc = scope()
  if (!sc.scopeId) {
    uni.showToast({ title: '请先填写学校名称', icon: 'none' })
    return
  }
  const p = readForm()
  const errs = validateParams(p)
  if (errs.length) {
    uni.showModal({ title: '参数不合法', content: errs.join('\n'), showCancel: false })
    return
  }
  // 二次确认
  if (!(await ask('确认调整参数', '参数调整后覆盖前面数据，且 90 天内不能再次调整。确定继续？'))) return
  if (!(await ask('再次确认', `k1=${p.k1}，k2=${p.k2}，知章 α=${p.alphaZ.default}。确认保存？`))) return
  saving.value = true
  try {
    await saveParams(sc, p, {
      id: String(user.value?.id || ''),
      name: user.value?.name || '',
      role: String(user.value?.role || ''),
    })
    uni.showToast({ title: '已保存，统计已按新参数生效', icon: 'none' })
    await reload()
  } catch (e: any) {
    uni.showModal({ title: '保存失败', content: e?.message || String(e), showCancel: false })
  } finally {
    saving.value = false
  }
}

onLoad(async () => {
  const u = requireLogin()
  if (!u) return
  user.value = u
  if (u.role !== 'school') {
    uni.showToast({ title: '参数调节仅对学校最高权限开放', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 800)
    return
  }
  schoolName.value = u.name || ''
  await reload()
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 24rpx 24rpx 60rpx;
  box-sizing: border-box;
}
.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}
.title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12rpx;
}
.sub,
.meta {
  display: block;
  font-size: 22rpx;
  color: #6b7280;
  line-height: 1.7;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 0;
  border-bottom: 1rpx solid #f1f5f9;
}
.k {
  font-size: 26rpx;
  color: #374151;
}
.inp {
  flex: 1;
  margin-left: 24rpx;
  height: 64rpx;
  padding: 0 16rpx;
  border-radius: 12rpx;
  background: #f3f4f6;
  font-size: 26rpx;
}
.inp.num {
  flex: none;
  width: 180rpx;
  text-align: right;
}
.warn-card {
  background: #fffbeb;
}
.warn {
  font-size: 24rpx;
  color: #92400e;
  line-height: 1.6;
}
.primary {
  margin: 8rpx 0 24rpx;
  background: #2563eb;
  color: #fff;
  border-radius: 16rpx;
}
</style>
