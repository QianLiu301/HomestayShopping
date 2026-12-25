<template>
  <div class="stay-guides">
    <el-card shadow="never">
      <template #header>
        <div class="head">
          <div>
            <div class="title">{{ $t('stayGuide.title') }}</div>
            <div class="sub">{{ $t('stayGuide.subtitle', { n: list.length }) }}</div>
          </div>
          <div class="head-actions">
            <el-input v-model="keyword" :placeholder="$t('stayGuide.search')" clearable style="width: 260px" />
            <el-button :loading="loading" @click="load">{{ $t('stayGuide.refresh') }}</el-button>
          </div>
        </div>
      </template>

      <div class="list-page-bar">
        <span>{{ $t('stayGuide.listPage') }}：<a :href="LIST_URL" target="_blank" rel="noopener">{{ LIST_URL.replace(/^https?:\/\//, '') }}</a></span>
        <el-tag v-if="listPwSet !== null" size="small" :type="listPwSet ? 'success' : 'warning'">{{ listPwSet ? $t('stayGuide.listPwSet') : $t('stayGuide.listPwUnset') }}</el-tag>
        <el-button size="small" @click="changeListPw">{{ $t('stayGuide.setListPw') }}</el-button>
        <el-button size="small" link type="primary" @click="copy(LIST_URL, $t('stayGuide.listLinkCopied'))">{{ $t('stayGuide.copyListLink') }}</el-button>
      </div>

      <el-alert v-if="error" type="error" :closable="false" show-icon :title="$t('stayGuide.loadFailed')" :description="error" style="margin-bottom: 12px" />

      <el-table v-loading="loading && !list.length" :data="filtered" stripe>
        <el-table-column :label="$t('stayGuide.name')" min-width="140">
          <template #default="{ row }">
            <div style="font-weight: 600">{{ row.name }}</div>
            <div v-if="row.nameEn" class="muted">{{ row.nameEn }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="$t('stayGuide.shortCode')" width="130">
          <template #default="{ row }">
            <span v-if="codes[row._id]" class="code" :title="$t('stayGuide.editSlug')" @click="editSlug(row)">{{ codes[row._id] }} ✎</span>
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="address" :label="$t('stayGuide.address')" min-width="260" show-overflow-tooltip />
        <el-table-column :label="$t('stayGuide.updated')" width="150">
          <template #default="{ row }">{{ fmtTime(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column :label="$t('stayGuide.actions')" width="300" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="copy(checkinUrl(row), $t('stayGuide.checkinCopied'))">{{ $t('stayGuide.copyCheckin') }}</el-button>
            <el-button size="small" @click="copy(guideUrl(row), $t('stayGuide.guideCopied'))">{{ $t('stayGuide.copyGuide') }}</el-button>
            <el-button size="small" link type="primary" @click="open(guideUrl(row))">{{ $t('stayGuide.open') }}</el-button>
          </template>
        </el-table-column>
      </el-table>

      <p class="tip">{{ $t('stayGuide.tip') }}</p>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { getHomestays } from '../utils/homestayGuide'
import { getStayLinkCodes, updateStayLinkSlug, getStayListPassword, setStayListPassword } from '../api'

// 顾客站点地址（登记链接 / 入住指南链接都指向这里）
const SITE = (import.meta.env.VITE_SITE_URL || 'https://shanghai-tour-guide.com').replace(/\/$/, '')

const list = ref([])
const loading = ref(false)
const error = ref('')
const keyword = ref('')

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return list.value
  return list.value.filter(r => [r.name, r.nameEn, r.address, r.addressEn, ...(r.tags || [])]
    .some(v => typeof v === 'string' && v.toLowerCase().includes(k)))
})

// 每套房用房名拼音做链接：/hongqiang（登记）、/g/hongqiang（指南），重复的自动加 2
// 短码还没取到时退回旧的长链接，旧链接一直可用
const codes = ref({})
const guideUrl = row => (codes.value[row._id] ? `${SITE}/g/${codes.value[row._id]}` : `${SITE}/stay/${encodeURIComponent(row._id)}`)
const checkinUrl = row => (codes.value[row._id] ? `${SITE}/${codes.value[row._id]}` : `${SITE}/checkin?h=${encodeURIComponent(row._id)}&n=${encodeURIComponent(row.name || '')}`)

const CODES_KEY = 'stay_link_codes_v2'
try { codes.value = JSON.parse(localStorage.getItem(CODES_KEY) || '{}') || {} } catch {}
const { t } = useI18n()

// 带密码的房源列表页（员工、保洁用）
const LIST_URL = `${SITE}/g`
const listPwSet = ref(null)
getStayListPassword().then(res => { listPwSet.value = Boolean(res?.data?.is_set) }).catch(() => {})
async function changeListPw() {
  let value
  try {
    ({ value } = await ElMessageBox.prompt(t('stayGuide.listPwTip'), t('stayGuide.setListPw'), {
      inputType: 'password',
      inputPattern: /^.{4,64}$/,
      inputErrorMessage: t('stayGuide.listPwInvalid'),
      confirmButtonText: t('stayGuide.save'),
      cancelButtonText: t('stayGuide.cancel'),
    }))
  } catch { return }
  const res = await setStayListPassword(value).catch(() => null)
  if (!res?.data?.is_set) return
  listPwSet.value = true
  ElMessage.success(t('stayGuide.listPwSaved'))
}
async function editSlug(row) {
  let value
  try {
    ({ value } = await ElMessageBox.prompt(t('stayGuide.editSlugTip'), `${t('stayGuide.editSlug')} · ${row.name || ''}`, {
      inputValue: codes.value[row._id],
      inputPattern: /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/,
      inputErrorMessage: t('stayGuide.slugInvalid'),
      confirmButtonText: t('stayGuide.save'),
      cancelButtonText: t('stayGuide.cancel'),
    }))
  } catch { return }
  const slug = value.trim()
  if (!slug || slug === codes.value[row._id]) return
  const res = await updateStayLinkSlug(row._id, slug).catch(() => null)
  if (!res?.data?.slug) return
  codes.value = { ...codes.value, [row._id]: res.data.slug }
  try { localStorage.setItem(CODES_KEY, JSON.stringify(codes.value)) } catch {}
  ElMessage.success(t('stayGuide.slugSaved'))
}
async function loadCodes(rows) {
  const res = await getStayLinkCodes(rows.map(r => ({ id: r._id, name: r.name || '' })))
  codes.value = { ...codes.value, ...(res?.data || {}) }
  try { localStorage.setItem(CODES_KEY, JSON.stringify(codes.value)) } catch {}
}

function fmtTime(v) {
  if (!v) return '-'
  const d = new Date(typeof v === 'object' && v.$date ? v.$date : v)
  if (isNaN(d)) return '-'
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success(msg)
  } catch {
    ElMessage.info(text)
  }
}
const open = url => window.open(url, '_blank')

// 上次的列表存在本地：再次打开时立刻显示，同时在后台刷新
const CACHE_KEY = 'stay_guides_cache_v1'
try {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
  if (Array.isArray(cached)) list.value = cached
} catch {}

async function load() {
  // 已有缓存时不挡住表格，只让刷新按钮转圈
  loading.value = true
  error.value = ''
  try {
    list.value = await getHomestays()
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(list.value)) } catch {}
    await loadCodes(list.value).catch(() => {})
  } catch (err) {
    error.value = err?.message || String(err)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.list-page-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; padding: 8px 12px; background: #faf6f0; border-radius: 8px; font-size: 13px; }
.code { font-family: ui-monospace, Menlo, monospace; font-weight: 600; cursor: pointer; color: #8a5a23; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.head-actions { display: flex; gap: 8px; }
.title { font-size: 16px; font-weight: 600; }
.sub, .muted { font-size: 12px; color: #909399; }
.tip { margin: 12px 0 0; font-size: 12px; color: #909399; }
</style>
