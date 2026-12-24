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

      <el-alert v-if="error" type="error" :closable="false" show-icon :title="$t('stayGuide.loadFailed')" :description="error" style="margin-bottom: 12px" />

      <el-table v-loading="loading && !list.length" :data="filtered" stripe>
        <el-table-column :label="$t('stayGuide.name')" min-width="140">
          <template #default="{ row }">
            <div style="font-weight: 600">{{ row.name }}</div>
            <div v-if="row.nameEn" class="muted">{{ row.nameEn }}</div>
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
import { ElMessage } from 'element-plus'
import { getHomestays } from '../utils/homestayGuide'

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

const guideUrl = row => `${SITE}/stay/${encodeURIComponent(row._id)}`
const checkinUrl = row => `${SITE}/checkin?h=${encodeURIComponent(row._id)}&n=${encodeURIComponent(row.name || '')}`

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
  } catch (err) {
    error.value = err?.message || String(err)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.head-actions { display: flex; gap: 8px; }
.title { font-size: 16px; font-weight: 600; }
.sub, .muted { font-size: 12px; color: #909399; }
.tip { margin: 12px 0 0; font-size: 12px; color: #909399; }
</style>
