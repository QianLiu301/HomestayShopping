<template>
  <div class="stay-page">
    <div v-if="loading" class="state-box"><van-loading color="#ae7b43" /> <span>{{ t('加载中…', 'Loading…') }}</span></div>

    <div v-else-if="!h" class="state-box">
      <div class="state-icon">🏠</div>
      <p>{{ loadError ? t('加载失败，请稍后刷新重试', 'Failed to load. Please refresh and try again.') : t('房源不存在', 'Guide not found') }}</p>
      <!-- 读不到云开发数据时（如域名尚未加入安全来源）退回旧的指南网站；?stay=1 让旧站不再跳回这里 -->
      <a v-if="loadError" :href="legacyUrl" class="btn btn-primary">{{ t('打开备用页面', 'Open backup page') }}</a>
    </div>

    <template v-else>
      <header class="hero">
        <div class="hero-langs">
          <button type="button" :class="{ active: lang === 'zh' }" @click="setLang('zh')">中</button>
          <button type="button" :class="{ active: lang === 'en' }" @click="setLang('en')">En</button>
        </div>
        <div class="hero-welcome">{{ t('欢迎入住', 'Welcome to') }} {{ pick('name') }}</div>
        <h1 class="hero-title">{{ t('入住指引', 'Check-in Guide') }}</h1>
      </header>

      <main class="content">
        <section class="card">
          <div class="card-head"><span class="num">{{ num('address') }}</span>{{ t('民宿地址', 'Address') }}</div>
          <p class="text">{{ pick('address') }}</p>
          <div class="actions">
            <button v-if="h.latitude && h.longitude" type="button" class="btn btn-primary" @click="openMap(h.latitude, h.longitude, h.name)">📍 {{ t('点击导航', 'Navigate') }}</button>
            <button type="button" class="btn" @click="copy(h.address)">{{ t('复制地址', 'Copy Address') }}</button>
          </div>
          <template v-if="h.navigation">
            <div class="label">{{ t('到达后', 'After Arrival') }}</div>
            <p class="text highlight">{{ pick('navigation') }}</p>
          </template>
        </section>

        <section v-if="h.doorPassword || h.roomPasswordTip" class="card">
          <div class="card-head"><span class="num">{{ num('password') }}</span>{{ t('门锁密码', 'Door Password') }}</div>
          <div v-if="h.doorPassword" class="secret">
            <span class="secret-label">🔐 {{ t('门锁密码', 'Door Password') }}</span>
            <span class="secret-value">{{ h.doorPassword }}</span>
            <button type="button" class="btn btn-sm" @click="copy(h.doorPassword)">{{ t('复制', 'Copy') }}</button>
          </div>
          <div v-if="h.roomPasswordTip" class="secret">
            <span class="secret-label">🔑 {{ t('房间密码', 'Room Password') }}</span>
            <span class="secret-value secret-value--text">{{ pick('roomPasswordTip') }}</span>
          </div>
        </section>

        <section v-if="h.checkInTime || h.checkOutTime" class="card">
          <div class="card-head"><span class="num">{{ num('time') }}</span>{{ t('入住/退房时间', 'Check-in / Check-out') }}</div>
          <div class="times">
            <div v-if="h.checkInTime" class="time"><span>🔑 {{ t('入住时间', 'Check-in') }}</span><strong>{{ h.checkInTime }}</strong></div>
            <div v-if="h.checkOutTime" class="time"><span>🚪 {{ t('退房时间', 'Check-out') }}</span><strong>{{ h.checkOutTime }}</strong></div>
          </div>
        </section>

        <section v-if="h.wifiName" class="card">
          <div class="card-head"><span class="num">{{ num('wifi') }}</span>WiFi</div>
          <div class="kv">
            <span class="k">{{ t('名称', 'Name') }}</span><span class="v">{{ h.wifiName }}</span>
            <button type="button" class="btn btn-sm" @click="copy(h.wifiName)">{{ t('复制', 'Copy') }}</button>
          </div>
          <div v-if="h.wifiPassword" class="kv">
            <span class="k">{{ t('密码', 'Password') }}</span><span class="v">{{ h.wifiPassword }}</span>
            <button type="button" class="btn btn-sm" @click="copy(h.wifiPassword)">{{ t('复制', 'Copy') }}</button>
          </div>
        </section>

        <section v-if="h.videoUrl" class="card">
          <div class="card-head"><span class="num">{{ num('video') }}</span>{{ t('入住视频指引', 'Video Guide') }}</div>
          <video :src="h.videoUrl" controls playsinline preload="metadata" class="video"></video>
        </section>

        <section v-if="h.images?.length" class="card">
          <div class="card-head"><span class="num">{{ num('images') }}</span>{{ t('图片指引', 'Photo Guide') }}</div>
          <div class="images">
            <img v-for="(img, i) in h.images" :key="i" :src="img" loading="lazy" alt="" @click="preview(h.images, i)" />
          </div>
        </section>

        <section v-if="h.interiorVideoUrl" class="card">
          <div class="card-head"><span class="num">{{ num('interiorVideo') }}</span>{{ t('房源内部视频', 'Interior Video') }}</div>
          <video :src="h.interiorVideoUrl" controls playsinline preload="metadata" class="video"></video>
        </section>

        <section v-if="h.interiorImages?.length" class="card">
          <div class="card-head"><span class="num">{{ num('interiorImages') }}</span>{{ t('房源内部图片', 'Interior Photos') }}</div>
          <div class="images">
            <img v-for="(img, i) in h.interiorImages" :key="i" :src="img" loading="lazy" alt="" @click="preview(h.interiorImages, i)" />
          </div>
        </section>

        <section v-if="h.textGuide" class="card">
          <div class="card-head"><span class="num">{{ num('textGuide') }}</span>{{ t('文本指引', 'Text Guide') }}</div>
          <p class="text">{{ pick('textGuide') }}</p>
        </section>

        <section v-if="h.publicTransport" class="card">
          <div class="card-head"><span class="num">{{ num('transport') }}</span>{{ t('公共交通', 'Public Transport') }}</div>
          <p class="text">{{ pick('publicTransport') }}</p>
        </section>

        <section v-if="h.parkingLatitude || h.parkingInfo" class="card">
          <div class="card-head"><span class="num">{{ num('parking') }}</span>{{ t('停车场', 'Parking') }}</div>
          <div v-if="h.parkingLatitude && h.parkingLongitude" class="actions">
            <button type="button" class="btn btn-primary" @click="openMap(h.parkingLatitude, h.parkingLongitude, t('停车场', 'Parking'))">📍 {{ t('导航到停车场', 'Navigate to Parking') }}</button>
          </div>
          <p v-if="h.parkingInfo" class="text">{{ pick('parkingInfo') }}</p>
        </section>

        <section v-if="h.notes" class="card">
          <div class="card-head"><span class="num">{{ num('notes') }}</span>{{ t('温馨提示', 'Notes') }}</div>
          <p class="text notes">{{ pick('notes') }}</p>
        </section>

        <section v-if="facilities.length" class="card">
          <div class="card-head"><span class="num">{{ num('facilities') }}</span>{{ t('房间设施', 'Room Facilities') }}</div>
          <div v-for="f in facilities" :key="f.key" class="facility">
            <div class="facility-label">{{ f.icon }} {{ t(f.zh, f.en) }}</div>
            <p class="text">{{ pick(f.key) }}</p>
          </div>
        </section>

        <section v-if="contacts.length" class="card">
          <div class="card-head"><span class="num">{{ num('contact') }}</span>{{ t('客服电话', 'Contact Us') }}</div>
          <a v-for="c in contacts" :key="c.key" :href="`tel:${h[c.key]}`" class="contact">
            <span>{{ t(c.zh, c.en) }}</span>
            <span class="contact-phone">{{ c.icon }} {{ h[c.key] }}</span>
          </a>
        </section>

        <router-link :to="checkinLink" class="checkin-link">
          <span class="checkin-title">📝 {{ t('住宿登记', 'Guest Registration') }}</span>
          <span class="checkin-sub">{{ t('每位入住客人需在入住后 24 小时内登记', 'Every guest must register within 24 hours of check-in') }}</span>
        </router-link>
      </main>
    </template>

    <van-action-sheet
      v-model:show="mapSheet"
      :actions="mapActions"
      :cancel-text="t('取消', 'Cancel')"
      :description="t('选择地图', 'Choose a map')"
      close-on-click-action
      @select="onMapSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { showToast, showImagePreview } from 'vant'
import { getHomestay } from '../utils/homestayGuide'

const route = useRoute()
const id = String(route.params.id || '')

// 指南内容只有中/英两种：全站语言为中文时显示中文，其余显示英文
const lang = ref(localStorage.getItem('lang') === 'zh' ? 'zh' : 'en')
const setLang = l => { lang.value = l }
const t = (zh, en) => (lang.value === 'zh' ? zh : en)

const h = ref(null)
const loading = ref(true)
const loadError = ref(false)

// 英文模式优先用 xxxEn 字段，没有就退回中文
const pick = key => (lang.value === 'en' && h.value?.[`${key}En`]) || h.value?.[key] || ''

const FACILITIES = [
  { key: 'kitchenInfo', icon: '🍳', zh: '厨房', en: 'Kitchen' },
  { key: 'washerInfo', icon: '🧺', zh: '洗衣机', en: 'Washer' },
  { key: 'acInfo', icon: '❄️', zh: '空调', en: 'Air Conditioner' },
  { key: 'heatingInfo', icon: '🔥', zh: '地暖', en: 'Floor Heating' },
  { key: 'mediaInfo', icon: '📺', zh: '媒体娱乐', en: 'Entertainment' },
  { key: 'routerInfo', icon: '📶', zh: '路由器', en: 'Router' },
  { key: 'waterHeaterInfo', icon: '🚿', zh: '热水器', en: 'Water Heater' },
  { key: 'waterValveInfo', icon: '🚰', zh: '水阀', en: 'Water Valve' },
  { key: 'gasValveInfo', icon: '🔥', zh: '煤气阀', en: 'Gas Valve' },
  { key: 'electricBoxInfo', icon: '⚡', zh: '电箱', en: 'Electric Panel' },
]
const CONTACTS = [
  { key: 'contactCn1', icon: '📞', zh: '归宿客服', en: 'Guisu Service' },
  { key: 'contactCn2', icon: '📞', zh: '中文客服', en: 'Chinese Service' },
  { key: 'contactEn', icon: '📞', zh: '英文客服', en: 'English Service' },
  { key: 'contactNight', icon: '🌙', zh: '夜间服务', en: 'Night Service' },
]
const facilities = computed(() => FACILITIES.filter(f => h.value?.[f.key]))
const contacts = computed(() => CONTACTS.filter(c => h.value?.[c.key]))

// 各区块序号：只给实际显示的区块连续编号
const numbers = computed(() => {
  const x = h.value
  if (!x) return {}
  const order = [
    ['address', true],
    ['password', x.doorPassword || x.roomPasswordTip],
    ['time', x.checkInTime || x.checkOutTime],
    ['wifi', x.wifiName],
    ['video', x.videoUrl],
    ['images', x.images?.length],
    ['interiorVideo', x.interiorVideoUrl],
    ['interiorImages', x.interiorImages?.length],
    ['textGuide', x.textGuide],
    ['transport', x.publicTransport],
    ['parking', x.parkingLatitude || x.parkingInfo],
    ['notes', x.notes],
    ['facilities', facilities.value.length],
    ['contact', contacts.value.length],
  ]
  const out = {}
  let n = 0
  order.forEach(([k, show]) => { if (show) out[k] = ++n })
  return out
})
const num = key => numbers.value[key]

const LEGACY_GUIDE = (import.meta.env.VITE_LEGACY_GUIDE_URL || 'https://homestay-web-topaz.vercel.app').replace(/\/$/, '')
const legacyUrl = `${LEGACY_GUIDE}/detail/${encodeURIComponent(id)}?stay=1`

const checkinLink = computed(() => ({ path: '/checkin', query: { h: id, n: h.value?.name || undefined } }))

async function copy(text) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // 部分内置浏览器不支持 clipboard API，退回到 execCommand
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  showToast(t('已复制', 'Copied'))
}

const preview = (images, startPosition) => showImagePreview({ images, startPosition })

// 导航：选择高德 / 谷歌 / 腾讯地图
const mapSheet = ref(false)
let mapTarget = null
const mapActions = computed(() => [
  { name: t('高德地图', 'Amap'), value: 'amap' },
  { name: t('谷歌地图', 'Google Maps'), value: 'google' },
  { name: t('腾讯地图', 'Tencent Maps'), value: 'tencent' },
])
function openMap(lat, lng, name) {
  mapTarget = { lat, lng, name: name || '' }
  mapSheet.value = true
}
function onMapSelect(action) {
  if (!mapTarget) return
  const { lat, lng } = mapTarget
  const name = encodeURIComponent(mapTarget.name)
  const urls = {
    amap: `https://uri.amap.com/marker?position=${lng},${lat}&name=${name}`,
    google: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    tencent: `https://apis.map.qq.com/uri/v1/marker?marker=coord:${lat},${lng};title:${name}&referer=homestay`,
  }
  window.open(urls[action.value], '_blank')
}

onMounted(async () => {
  try {
    h.value = await getHomestay(id)
    if (h.value) document.title = `${h.value.name} · ${t('入住指引', 'Check-in Guide')}`
  } catch (err) {
    console.error('guide load failed', err)
    loadError.value = true
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.stay-page {
  min-height: 100vh;
  background: var(--bg, #faf6ef);
  padding-bottom: 40px;
  color: #4a3728;
}

.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 120px 24px;
  color: #7a6a58;
  text-align: center;
}
.state-icon { font-size: 48px; }

.hero {
  position: relative;
  padding: 44px 20px 36px;
  text-align: center;
  color: #fff;
  background: linear-gradient(135deg, #c69a62, #ae7b43);
}
.hero-langs {
  position: absolute;
  top: 14px;
  right: 14px;
  display: flex;
  gap: 6px;
}
.hero-langs button {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.hero-langs button.active { background: #fff; color: #ae7b43; }
.hero-welcome { font-size: 15px; opacity: 0.95; }
.hero-title { margin: 8px 0 0; font-size: 26px; font-weight: 800; letter-spacing: 1px; }

.content {
  max-width: 640px;
  margin: -16px auto 0;
  padding: 0 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card {
  background: #fff;
  border-radius: 16px;
  padding: 18px 16px;
  box-shadow: 0 2px 10px rgba(74, 55, 40, 0.06);
}
.card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 17px;
  font-weight: 700;
}
.num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #fdf3e3;
  color: #ae7b43;
  font-size: 14px;
  font-weight: 800;
  flex-shrink: 0;
}

.label { margin: 14px 0 6px; font-size: 13px; font-weight: 700; color: #8a5a23; }
.text { margin: 0; font-size: 15px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.text.highlight { padding: 10px 12px; border-radius: 10px; background: #fdf3e3; }
.text.notes { padding: 10px 12px; border-radius: 10px; background: #fff8e8; }

.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.btn {
  padding: 9px 16px;
  border-radius: 999px;
  border: 1.5px solid #e2cfae;
  background: #fff;
  color: #8a5a23;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary { border: none; background: linear-gradient(135deg, #c69a62, #ae7b43); color: #fff; }
.btn-sm { padding: 5px 12px; font-size: 13px; flex-shrink: 0; }

.secret {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 12px;
  border-radius: 12px;
  background: #fdf3e3;
}
.secret + .secret { margin-top: 10px; }
.secret-label { width: 100%; font-size: 13px; color: #8a5a23; font-weight: 600; }
.secret-value { flex: 1; font-size: 26px; font-weight: 800; letter-spacing: 3px; word-break: break-all; }
.secret-value--text { font-size: 15px; font-weight: 600; letter-spacing: 0; line-height: 1.6; }

.times { display: flex; gap: 10px; }
.time {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 12px;
  background: #fdf3e3;
  font-size: 13px;
  color: #8a5a23;
}
.time strong { font-size: 20px; color: #4a3728; }

.kv {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f1e9dc;
}
.kv:last-child { border-bottom: none; }
.kv .k { width: 64px; flex-shrink: 0; font-size: 13px; color: #7a6a58; }
.kv .v { flex: 1; font-size: 16px; font-weight: 700; word-break: break-all; }

.video { width: 100%; border-radius: 12px; background: #000; }

.images { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.images img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; cursor: zoom-in; background: #f1e9dc; }

.facility + .facility { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1e9dc; }
.facility-label { margin-bottom: 4px; font-size: 14px; font-weight: 700; color: #8a5a23; }

.contact {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f1e9dc;
  color: #4a3728;
  text-decoration: none;
  font-size: 15px;
}
.contact:last-child { border-bottom: none; }
.contact-phone { font-weight: 700; color: #ae7b43; }

.checkin-link {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, #c69a62, #ae7b43);
  color: #fff;
  text-align: center;
  text-decoration: none;
  box-shadow: 0 6px 16px rgba(174, 123, 67, 0.3);
}
.checkin-title { font-size: 17px; font-weight: 700; }
.checkin-sub { font-size: 12px; opacity: 0.9; }
</style>
