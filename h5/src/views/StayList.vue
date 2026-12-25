<template>
  <!-- 带密码的房源列表页 /g：员工、保洁在手机上查全部房源的指南和登记链接 -->
  <div class="list-page">
    <header class="top">
      <div class="top-inner">
        <span class="top-title">🏡 {{ t('房源列表', 'All Properties') }}</span>
        <button type="button" class="lang-btn" @click="lang = lang === 'zh' ? 'en' : 'zh'">{{ lang === 'zh' ? 'EN' : '中文' }}</button>
      </div>
    </header>

    <!-- 输入密码 -->
    <form v-if="!token" class="login" @submit.prevent="login">
      <div class="login-icon">🔒</div>
      <div class="login-title">{{ t('请输入访问密码', 'Enter the access password') }}</div>
      <input
        v-model="password"
        type="password"
        class="login-input"
        autocomplete="current-password"
        :placeholder="t('密码', 'Password')"
      />
      <button type="submit" class="btn-primary" :disabled="!password || loggingIn">
        {{ loggingIn ? t('验证中…', 'Checking…') : t('进入', 'Enter') }}
      </button>
      <p v-if="loginError" class="login-error">{{ loginError }}</p>
    </form>

    <main v-else class="content">
      <div class="toolbar">
        <input v-model="keyword" type="search" class="search" :placeholder="t('搜索房名、拼音、地址、标签', 'Search name, address, tag')" />
        <span class="count">{{ filtered.length }} / {{ list.length }}</span>
      </div>

      <div v-if="loading && !list.length" class="state">{{ t('加载中…', 'Loading…') }}</div>
      <div v-else-if="loadError" class="state">{{ t('加载失败，请刷新重试', 'Failed to load. Please refresh.') }}</div>
      <div v-else-if="!filtered.length" class="state">{{ t('没有找到房源', 'No properties found') }}</div>

      <div v-for="row in filtered" :key="row._id" class="item">
        <router-link :to="guidePath(row)" class="item-main">
          <span class="item-name">{{ lang === 'en' && row.nameEn ? row.nameEn : row.name }}</span>
          <span v-if="links[row._id]" class="item-slug">{{ links[row._id] }}</span>
          <span class="item-addr">{{ lang === 'en' && row.addressEn ? row.addressEn : row.address }}</span>
        </router-link>
        <div class="item-actions">
          <router-link :to="guidePath(row)" class="act act-primary">{{ t('看指南', 'Guide') }}</router-link>
          <button type="button" class="act" @click="copy(checkinUrl(row), t('登记链接已复制', 'Check-in link copied'))">{{ t('复制登记链接', 'Copy check-in link') }}</button>
          <button type="button" class="act" @click="copy(guideUrl(row), t('指南链接已复制', 'Guide link copied'))">{{ t('复制指南链接', 'Copy guide link') }}</button>
        </div>
      </div>

      <button type="button" class="logout" @click="logout">{{ t('退出', 'Log out') }}</button>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { showToast } from 'vant'
import { getHomestays } from '../utils/homestayGuide'
import { stayListLogin, getStayListLinks } from '../api'

const lang = ref(localStorage.getItem('lang') === 'zh' || !localStorage.getItem('lang') ? 'zh' : 'en')
const t = (zh, en) => (lang.value === 'zh' ? zh : en)

const TOKEN_KEY = 'stay_list_token'
const token = ref(localStorage.getItem(TOKEN_KEY) || '')
const password = ref('')
const loggingIn = ref(false)
const loginError = ref('')

const list = ref([])
const links = ref({})
const loading = ref(false)
const loadError = ref(false)
const keyword = ref('')

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return list.value
  return list.value.filter(r => [r.name, r.nameEn, r.address, r.addressEn, links.value[r._id], ...(r.tags || [])]
    .some(v => typeof v === 'string' && v.toLowerCase().includes(k)))
})

const origin = window.location.origin
const guidePath = row => (links.value[row._id] ? `/g/${links.value[row._id]}` : `/stay/${encodeURIComponent(row._id)}`)
const guideUrl = row => origin + guidePath(row)
const checkinUrl = row => (links.value[row._id]
  ? `${origin}/${links.value[row._id]}`
  : `${origin}/checkin?h=${encodeURIComponent(row._id)}`)

async function login() {
  loggingIn.value = true
  loginError.value = ''
  try {
    const res = await stayListLogin(password.value)
    token.value = res?.data?.token || ''
    localStorage.setItem(TOKEN_KEY, token.value)
    password.value = ''
    load()
  } catch (err) {
    loginError.value = err?.message === '密码错误' ? t('密码错误', 'Wrong password') : (err?.message || t('验证失败', 'Failed'))
  } finally {
    loggingIn.value = false
  }
}

function logout() {
  localStorage.removeItem(TOKEN_KEY)
  token.value = ''
  list.value = []
  links.value = {}
}

async function load() {
  loading.value = true
  loadError.value = false
  try {
    // 先拿链接名：令牌过期或改过密码时这里会失败，退回输密码
    const res = await getStayListLinks(token.value)
    links.value = res?.data || {}
  } catch {
    logout()
    loading.value = false
    return
  }
  try {
    list.value = await getHomestays()
  } catch (err) {
    console.error('stay list load failed', err)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  showToast(msg)
}

onMounted(() => {
  document.title = t('房源列表', 'All Properties')
  if (token.value) load()
})
</script>

<style scoped>
.list-page {
  --gold: #ae7b43;
  --gold-light: #c69a62;
  --ink: #4a3728;
  --muted: #8a7a68;
  --soft: #fdf3e3;
  --line: #ecd3a8;
  min-height: 100vh;
  background: #faf6f0;
  color: var(--ink);
  font-size: 14px;
}
button { font: inherit; border: none; cursor: pointer; }
a { text-decoration: none; color: inherit; }

.top { position: sticky; top: 0; z-index: 10; background: linear-gradient(135deg, var(--gold-light), var(--gold)); color: #fff; }
.top-inner { display: flex; align-items: center; justify-content: space-between; max-width: 640px; margin: 0 auto; padding: 12px 14px; }
.top-title { font-size: 17px; font-weight: 700; }
.lang-btn { padding: 3px 10px; font-size: 12px; color: #fff; background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.5); border-radius: 999px; }

.login { display: flex; flex-direction: column; align-items: center; gap: 12px; max-width: 320px; margin: 70px auto 0; padding: 0 20px; }
.login-icon { font-size: 40px; }
.login-title { font-size: 16px; font-weight: 600; }
.login-input { width: 100%; box-sizing: border-box; padding: 11px 14px; font-size: 16px; border: 1px solid var(--line); border-radius: 12px; background: #fff; outline: none; }
.login-input:focus { border-color: var(--gold); }
.btn-primary { width: 100%; padding: 11px; font-size: 15px; font-weight: 700; color: #fff; background: linear-gradient(135deg, var(--gold-light), var(--gold)); border-radius: 999px; }
.btn-primary:disabled { opacity: 0.5; }
.login-error { margin: 0; color: #c0392b; font-size: 13px; }

.content { max-width: 640px; margin: 0 auto; padding: 12px 12px 30px; }
.toolbar { position: sticky; top: 49px; z-index: 5; display: flex; align-items: center; gap: 10px; padding: 6px 0 10px; background: #faf6f0; }
.search { flex: 1; min-width: 0; box-sizing: border-box; padding: 9px 14px; font-size: 15px; border: 1px solid var(--line); border-radius: 999px; background: #fff; outline: none; }
.count { flex-shrink: 0; font-size: 12px; color: var(--muted); }
.state { padding: 50px 0; text-align: center; color: var(--muted); }

.item { margin-bottom: 10px; padding: 12px; background: #fff; border-radius: 14px; box-shadow: 0 2px 8px rgba(74, 55, 40, 0.05); }
.item-main { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
.item-name { font-size: 16px; font-weight: 700; }
.item-slug { font-family: ui-monospace, Menlo, monospace; font-size: 12px; color: var(--gold); }
.item-addr { flex-basis: 100%; font-size: 12px; color: var(--muted); line-height: 1.5; }
.item-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.act { padding: 5px 12px; font-size: 13px; font-weight: 600; color: #8a5a23; background: #fff; border: 1px solid var(--line); border-radius: 999px; white-space: nowrap; }
.act-primary { color: #fff; background: linear-gradient(135deg, var(--gold-light), var(--gold)); border-color: transparent; }

.logout { display: block; margin: 20px auto 0; padding: 6px 18px; font-size: 13px; color: var(--muted); background: none; border: 1px solid #e3d8c8; border-radius: 999px; }
</style>
