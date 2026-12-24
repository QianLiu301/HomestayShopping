<template>
  <!-- 内容、区块顺序和六种语言照小程序 pages/detail；样式按我们网站的米金色，手机优先 -->
  <div class="detail-page" :class="['lang-' + lang, { rtl: lang === 'ar' }]">
    <div class="lang-bar">
      <div class="lang-inner">
      <button
        v-for="l in GUEST_LANGUAGES"
        :key="l.code"
        type="button"
        class="lang-item"
        :class="{ active: l.code === lang }"
        @click="switchLanguage(l.code)"
      >{{ l.label }}</button>
      </div>
    </div>

    <div class="header-banner">
      <div class="banner-content">
        <span v-if="h" class="welcome-text">{{ T.welcome.replace('{name}', () => text.name) }}</span>
        <span class="page-title">{{ T.checkinGuide }}</span>
      </div>
    </div>

    <div v-if="h" class="content-wrap">
      <!-- 1 民宿地址 -->
      <section class="section-card">
        <div class="section-head"><span class="section-number">1</span><span class="section-title">{{ T.address }}</span></div>
        <div class="info-block">
          <div class="info-content">{{ text.address }}</div>
          <div v-if="lang !== 'zh' && text.address !== h.address" class="address-zh">
            <div class="address-zh-label">{{ T.addressZh }}</div>
            <div class="address-zh-text">{{ h.address }}</div>
          </div>
          <div class="action-row">
            <button type="button" class="nav-btn" @click="openMap(h.latitude, h.longitude, h.locationName || h.address, T.noLocation)">
              <span>{{ T.navigate }}</span><span class="nav-icon">📍</span>
            </button>
            <button type="button" class="copy-btn" @click="copy(h.address)">{{ T.copyAddress }}</button>
          </div>
        </div>
        <div v-if="h.navigation" class="info-block">
          <div class="info-label">{{ T.afterArrival }}</div>
          <div class="info-content highlight">{{ text.navigation }}</div>
        </div>
      </section>

      <!-- 客服电话 -->
      <section v-if="contacts.length" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.contact }}</span><span class="section-title">{{ T.contactUs }}</span></div>
        <div class="contact-list">
          <a v-for="c in contacts" :key="c.key" :href="`tel:${h[c.key]}`" class="contact-item">
            <span class="contact-label">{{ T[c.label] }}</span>
            <span class="contact-right">
              <span class="contact-icon">{{ c.icon }}</span>
              <span class="contact-phone">{{ h[c.key] }}</span>
            </span>
          </a>
        </div>
        <div v-if="T.serviceLanguages" class="contact-tip">{{ T.serviceLanguages }}</div>
      </section>

      <!-- 温馨提示 -->
      <section v-if="h.notes" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.notes }}</span><span class="section-title">{{ T.notes }}</span></div>
        <div class="notes-content"><span>{{ text.notes }}</span></div>
      </section>

      <!-- 门锁密码 + 宾客登记须知 -->
      <section class="section-card">
        <div class="section-head"><span class="section-number">{{ num.doorPassword }}</span><span class="section-title">{{ hasDoor ? T.doorSection : T.registerLabel }}</span></div>

        <div v-if="h.doorPassword">
          <div class="password-label">🔐 {{ T.doorPassword }}</div>
          <div class="password-display">
            <span class="password-text">{{ h.doorPassword }}</span>
            <button type="button" class="copy-btn small" @click="copy(h.doorPassword)">{{ T.copy }}</button>
          </div>
        </div>

        <div v-if="h.roomPasswordTip" :style="{ marginTop: h.doorPassword ? '12px' : 0 }">
          <div class="password-label">🔑 {{ T.roomPassword }}</div>
          <div class="password-display compact">
            <span class="password-text password-sentence">{{ text.roomPasswordTip }}</span>
          </div>
        </div>

        <!-- 小程序里要复制链接到浏览器；网站上直接打开这套房的登记页 -->
        <div class="register-box" :class="{ flush: !hasDoor }">
          <div class="register-title">📝 {{ T.registerLabel }}</div>
          <div>{{ T.registerLaw }}</div>
          <div class="register-warn">
            <div>{{ T.registerWithout }}</div>
            <div v-if="h.roomPasswordTip">• {{ T.registerNoCode }}</div>
            <div>• {{ T.registerNoEntry }}</div>
          </div>
          <div>{{ T.registerHere }}</div>
          <div class="register-btn-row">
            <router-link :to="checkinLink" class="register-btn">{{ T.registerNow }}</router-link>
          </div>
        </div>
      </section>

      <!-- 入住/退房时间 -->
      <section v-if="h.checkInTime || h.checkOutTime" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.checkTime }}</span><span class="section-title">{{ T.checkTime }}</span></div>
        <div class="time-box">
          <div v-if="h.checkInTime" class="time-item">
            <div class="time-info">
              <span class="time-label">{{ T.checkIn }}</span>
              <span class="time-value">{{ h.checkInTime }}</span>
            </div>
          </div>
          <div v-if="h.checkInTime && h.checkOutTime" class="time-divider"></div>
          <div v-if="h.checkOutTime" class="time-item">
            <div class="time-info">
              <span class="time-label">{{ T.checkOut }}</span>
              <span class="time-value">{{ h.checkOutTime }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- WiFi -->
      <section v-if="h.wifiName" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.wifi }}</span><span class="section-title">{{ T.wifi }}</span></div>
        <div class="wifi-info">
          <div class="wifi-row">
            <span class="wifi-label">{{ T.wifiName }}:</span>
            <span class="wifi-value">{{ h.wifiName }}</span>
            <button type="button" class="copy-btn small" @click="copy(h.wifiName)">{{ T.copy }}</button>
          </div>
          <div class="wifi-row">
            <span class="wifi-label">{{ T.wifiPassword }}:</span>
            <span class="wifi-value">{{ h.wifiPassword }}</span>
            <button type="button" class="copy-btn small" @click="copy(h.wifiPassword)">{{ T.copy }}</button>
          </div>
        </div>
      </section>

      <!-- 视频指引 -->
      <section v-if="h.videoUrl" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.video }}</span><span class="section-title">{{ T.video }}</span></div>
        <div class="video-wrap">
          <video ref="guideVideo" :src="h.videoUrl" controls playsinline preload="metadata" class="guide-video"></video>
          <button type="button" class="speed-btn" @click="cycleSpeed('guideVideo')">{{ speeds.guideVideo }}x</button>
        </div>
        <div class="media-actions">
          <div class="video-tip">{{ T.watchVideo }}</div>
          <a :href="h.videoUrl" target="_blank" rel="noopener" class="download-btn">{{ T.saveVideoWeb }}</a>
        </div>
      </section>

      <!-- 图片指引 -->
      <section v-if="h.images?.length" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.images }}</span><span class="section-title">{{ T.images }}</span></div>
        <div class="images-grid">
          <img
            v-for="(img, i) in h.images"
            :key="i"
            :src="thumb(img)"
            loading="lazy"
            alt=""
            class="guide-image"
            @error="onThumbError($event, img)"
            @click="preview(h.images, i)"
          />
        </div>
      </section>

      <!-- 文本指引 -->
      <section v-if="h.textGuide" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.textGuide }}</span><span class="section-title">{{ T.textGuide }}</span></div>
        <div class="info-block"><div class="info-content">{{ text.textGuide }}</div></div>
      </section>

      <!-- 房源内部视频 -->
      <section v-if="h.interiorVideoUrl" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.interiorVideo }}</span><span class="section-title">{{ T.interiorVideo }}</span></div>
        <div class="video-wrap">
          <video ref="interiorVideo" :src="h.interiorVideoUrl" controls playsinline preload="metadata" class="guide-video"></video>
          <button type="button" class="speed-btn" @click="cycleSpeed('interiorVideo')">{{ speeds.interiorVideo }}x</button>
        </div>
        <div class="media-actions end">
          <a :href="h.interiorVideoUrl" target="_blank" rel="noopener" class="download-btn">{{ T.saveVideoWeb }}</a>
        </div>
      </section>

      <!-- 房源内部图片 -->
      <section v-if="h.interiorImages?.length" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.interiorImages }}</span><span class="section-title">{{ T.interiorImages }}</span></div>
        <div class="images-grid">
          <img
            v-for="(img, i) in h.interiorImages"
            :key="i"
            :src="thumb(img)"
            loading="lazy"
            alt=""
            class="guide-image"
            @error="onThumbError($event, img)"
            @click="preview(h.interiorImages, i)"
          />
        </div>
      </section>

      <!-- 公共交通 -->
      <section v-if="h.publicTransport" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.transport }}</span><span class="section-title">{{ T.transport }}</span></div>
        <div class="info-block"><div class="info-content">{{ text.publicTransport }}</div></div>
      </section>

      <!-- 停车场 -->
      <section v-if="h.parkingLatitude || h.parkingInfo" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.parking }}</span><span class="section-title">{{ T.parking }}</span></div>
        <div v-if="h.parkingLatitude && h.parkingLongitude" class="info-block">
          <div class="action-row">
            <button type="button" class="nav-btn" @click="openMap(h.parkingLatitude, h.parkingLongitude, h.parkingLocationName || T.parking, T.noParkingLocation)">
              <span>{{ T.parkingNavigate }}</span><span class="nav-icon">📍</span>
            </button>
            <button type="button" class="copy-btn" @click="copy(h.parkingInfo)">{{ T.copyAddress }}</button>
          </div>
        </div>
        <div v-if="h.parkingInfo" class="info-block">
          <div class="info-label">{{ T.parkingInfo }}</div>
          <div class="info-content">{{ text.parkingInfo }}</div>
        </div>
      </section>

      <!-- 房屋信息 -->
      <section v-if="houseInfo.length" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.houseInfo }}</span><span class="section-title">{{ T.houseInfo }}</span></div>
        <div class="house-info-grid">
          <div v-for="item in houseInfo" :key="item.key" class="house-info-item">
            <span class="house-info-value">{{ h[item.key] }}{{ item.unit || '' }}</span>
            <span class="house-info-label">{{ T[item.label] }}</span>
          </div>
        </div>
      </section>

      <!-- 房间设施 -->
      <section v-if="facilities.length" class="section-card">
        <div class="section-head"><span class="section-number">{{ num.facilities }}</span><span class="section-title">{{ T.facilities }}</span></div>
        <div class="facilities-list">
          <div v-for="f in facilities" :key="f.key" class="facility-item">
            <div class="facility-label">{{ f.icon }} {{ T[f.label] }}</div>
            <div class="facility-content">{{ text[f.key] }}</div>
          </div>
        </div>
      </section>
    </div>

    <div v-else-if="loading" class="loading-wrap">{{ T.loading }}</div>
    <div v-else class="empty">
      <span class="empty-icon">🏠</span>
      <span>{{ loadError ? T.loadFailed : T.notFound }}</span>
    </div>

    <div v-if="h" class="bottom-bar">
      <button type="button" class="share-btn-large" @click="share">{{ T.share }}</button>
    </div>

    <van-action-sheet
      v-model:show="mapSheet"
      :actions="mapActions"
      :cancel-text="T.cancel"
      :description="T.chooseMap"
      close-on-click-action
      @select="onMapSelect"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { showToast, showImagePreview } from 'vant'
import { getHomestay } from '../utils/homestayGuide'
import { getStayLink } from '../api'
import { GUEST_LANGUAGES, PACKS, pickGuestLanguage, saveGuestLanguage, localizeHomestay } from '../utils/guestI18n'

const route = useRoute()
// /stay/<房源ID> 或短链接 /g/hongqiang（房名拼音，第一版的随机短码也可以）
const code = ref(String(route.params.code || ''))
const id = ref(String(route.params.id || ''))

const lang = ref(pickGuestLanguage(String(route.query.lang || '')))
const T = computed(() => PACKS[lang.value])
function switchLanguage(code) {
  lang.value = code
  saveGuestLanguage(code)
}

const h = ref(null)
const loading = ref(true)
const loadError = ref(false)
const text = computed(() => (h.value ? localizeHomestay(h.value, lang.value) : {}))

const CONTACTS = [
  { key: 'contactCn1', label: 'serviceGuisu', icon: '📞' },
  { key: 'contactCn2', label: 'serviceZh', icon: '📞' },
  { key: 'contactEn', label: 'serviceEn', icon: '📞' },
  { key: 'contactNight', label: 'serviceNight', icon: '🌙' },
]
const HOUSE_INFO = [
  { key: 'bedroomCount', label: 'bedrooms' },
  { key: 'bedCount', label: 'beds' },
  { key: 'bathroomCount', label: 'bathrooms' },
  { key: 'kitchenCount', label: 'kitchens' },
  { key: 'area', label: 'area', unit: '㎡' },
]
const FACILITIES = [
  { key: 'kitchenInfo', label: 'kitchen', icon: '🍳' },
  { key: 'washerInfo', label: 'washer', icon: '🧺' },
  { key: 'acInfo', label: 'ac', icon: '❄️' },
  { key: 'heatingInfo', label: 'heating', icon: '🔥' },
  { key: 'mediaInfo', label: 'media', icon: '📺' },
  { key: 'routerInfo', label: 'router', icon: '📶' },
  { key: 'waterHeaterInfo', label: 'waterHeater', icon: '🚿' },
  { key: 'waterValveInfo', label: 'waterValve', icon: '🚰' },
  { key: 'gasValveInfo', label: 'gasValve', icon: '🔥' },
  { key: 'electricBoxInfo', label: 'electricBox', icon: '⚡' },
]
const contacts = computed(() => CONTACTS.filter(c => h.value?.[c.key]))
const houseInfo = computed(() => HOUSE_INFO.filter(c => h.value?.[c.key]))
const facilities = computed(() => FACILITIES.filter(c => h.value?.[c.key]))
const hasDoor = computed(() => Boolean(h.value?.doorPassword || h.value?.roomPasswordTip))

// 序号和小程序 calculateSectionNumbers 一样：地址固定为 1，其余按显示的区块连续编号
// 网站上登记须知总是显示，所以门锁那一块即使没有密码也占一个序号
const num = computed(() => {
  const x = h.value
  if (!x) return {}
  const order = [
    ['contact', contacts.value.length],
    ['notes', x.notes],
    ['doorPassword', true],
    ['checkTime', x.checkInTime || x.checkOutTime],
    ['wifi', x.wifiName],
    ['video', x.videoUrl],
    ['images', x.images?.length],
    ['textGuide', x.textGuide],
    ['interiorVideo', x.interiorVideoUrl],
    ['interiorImages', x.interiorImages?.length],
    ['transport', x.publicTransport],
    ['parking', x.parkingLatitude || x.parkingInfo],
    ['houseInfo', houseInfo.value.length],
    ['facilities', facilities.value.length],
  ]
  const out = {}
  let n = 1
  order.forEach(([k, show]) => { if (show) out[k] = ++n })
  return out
})

// 登记页支持的语言里有的就带过去
const CHECKIN_LANGS = ['zh', 'en', 'ko', 'ru']
const checkinLink = computed(() => {
  const l = CHECKIN_LANGS.includes(lang.value) ? lang.value : undefined
  if (code.value) return { path: `/c/${code.value}`, query: { lang: l } }
  return { path: '/checkin', query: { h: id.value, n: h.value?.name || undefined, lang: l } }
})

// 网格里用缩略图（腾讯云数据万象），点开预览用原图；缩略图打不开时换回原图
const thumb = url => (/^https?:\/\//.test(url || '') ? url + (url.includes('?') ? '&' : '?') + 'imageMogr2/thumbnail/400x/quality/80' : url)
function onThumbError(e, original) {
  if (e.target.src !== original) e.target.src = original
}
const preview = (images, startPosition) => showImagePreview({ images, startPosition })

// 视频倍速 1x → 2x → 3x
const guideVideo = ref(null)
const interiorVideo = ref(null)
const speeds = reactive({ guideVideo: 1, interiorVideo: 1 })
function cycleSpeed(which) {
  const next = { 1: 2, 2: 3, 3: 1 }[speeds[which]]
  speeds[which] = next
  const el = which === 'guideVideo' ? guideVideo.value : interiorVideo.value
  if (el) el.playbackRate = next
}

async function copy(value) {
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    // 部分内置浏览器不支持 clipboard API，退回到 execCommand
    const ta = document.createElement('textarea')
    ta.value = value
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  showToast(T.value.copied)
}

// 分享：手机浏览器用系统分享，不支持时复制链接
async function share() {
  const url = `${location.origin}${code.value ? `/g/${code.value}` : `/stay/${encodeURIComponent(id.value)}`}?lang=${lang.value}`
  const title = `${text.value.name} - ${T.value.checkinGuide}`
  if (navigator.share) {
    try { await navigator.share({ title, url }); return } catch (e) { if (e?.name === 'AbortError') return }
  }
  await copy(url)
  showToast(T.value.linkCopied)
}

// 导航：选择高德 / 谷歌 / 腾讯地图
const mapSheet = ref(false)
let mapTarget = null
const mapActions = computed(() => [
  { name: lang.value === 'zh' ? '高德地图' : 'Amap', value: 'amap' },
  { name: lang.value === 'zh' ? '谷歌地图' : 'Google Maps', value: 'google' },
  { name: lang.value === 'zh' ? '腾讯地图' : 'Tencent Maps', value: 'tencent' },
])
function openMap(lat, lng, name, missingMsg) {
  if (!lat || !lng) { showToast(missingMsg); return }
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
    if (code.value) {
      const res = await getStayLink(code.value).catch(() => null)
      id.value = res?.data?.homestay_id || ''
      // 统一用拼音生成登记 / 分享链接
      code.value = res?.data?.slug || res?.data?.code || code.value
    }
    h.value = id.value ? await getHomestay(id.value) : null
    if (h.value) document.title = `${localizeHomestay(h.value, lang.value).name} - ${T.value.checkinGuide}`
  } catch (err) {
    console.error('guide load failed', err)
    loadError.value = true
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
/* 网站样式：米色底、金棕色按钮，手机优先；电脑上顶部通栏，内容居中 */
.detail-page {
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
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
button { font: inherit; border: none; cursor: pointer; }
a { text-decoration: none; }

/* 语言栏：滚动时固定在顶部，手机上可以左右滑 */
.lang-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid #f0e6d8;
  direction: ltr;
}
.lang-inner {
  display: flex;
  gap: 6px;
  max-width: 640px;
  margin: 0 auto;
  padding: 8px 12px;
  overflow-x: auto;
  scrollbar-width: none;
}
.lang-inner::-webkit-scrollbar { display: none; }
.lang-item {
  flex: 0 0 auto;
  padding: 5px 12px;
  font-size: 13px;
  color: var(--ink);
  background: #fff;
  border: 1px solid #e8dccb;
  border-radius: 999px;
  white-space: nowrap;
}
.lang-item.active { color: #fff; font-weight: 600; background: linear-gradient(135deg, var(--gold-light), var(--gold)); border-color: transparent; }

.header-banner { background: linear-gradient(135deg, var(--gold-light) 0%, var(--gold) 100%); color: #fff; }
.banner-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 640px;
  margin: 0 auto;
  padding: 22px 16px 38px;
  text-align: center;
}
.welcome-text { font-size: 14px; opacity: 0.92; margin-bottom: 4px; }
.page-title { font-size: 22px; font-weight: 700; letter-spacing: 1px; }

.content-wrap { max-width: 640px; margin: -22px auto 0; padding: 0 12px; position: relative; z-index: 10; }

.section-card {
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 12px;
  box-shadow: 0 2px 10px rgba(74, 55, 40, 0.06);
}
.section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.section-number {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--gold);
  background: var(--soft);
  border-radius: 50%;
}
.section-title { font-size: 16px; font-weight: 700; }

.info-block { margin-bottom: 12px; }
.info-block:last-child { margin-bottom: 0; }
.info-label { font-size: 13px; font-weight: 600; color: var(--muted); margin-bottom: 4px; }
.info-content { font-size: 14px; line-height: 1.65; }
.info-content.highlight { padding: 8px 10px; color: #8a5a23; background: var(--soft); border-radius: 8px; }

.action-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.nav-btn, .copy-btn, .download-btn { white-space: nowrap; flex-shrink: 0; }
.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, var(--gold-light), var(--gold));
  border-radius: 999px;
}
.copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 15px;
  font-size: 14px;
  font-weight: 600;
  color: #8a5a23;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 999px;
}
.copy-btn.small { padding: 3px 10px; font-size: 12px; }

.address-zh { margin-top: 8px; padding: 8px 10px; background: #f8f4ee; border-radius: 8px; }
.address-zh-label { font-size: 11px; color: var(--muted); margin-bottom: 2px; }
.address-zh-text { font-size: 15px; line-height: 1.5; direction: ltr; user-select: all; }

.contact-list { display: flex; flex-direction: column; gap: 6px; }
.contact-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  color: var(--ink);
  background: var(--soft);
  border-radius: 10px;
}
.contact-label { flex: 1; min-width: 0; font-size: 14px; }
.contact-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
.contact-phone { font-size: 15px; font-weight: 700; color: var(--gold); }
.contact-tip { margin-top: 8px; font-size: 12px; color: var(--muted); text-align: center; }

.notes-content { padding: 10px 12px; background: var(--soft); border-left: 3px solid var(--gold-light); border-radius: 8px; }
.notes-content span { font-size: 14px; line-height: 1.75; }

.password-label { font-size: 13px; color: var(--muted); margin-bottom: 6px; }
.password-display {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  background: var(--soft);
  border: 1px dashed var(--gold-light);
  border-radius: 10px;
}
.password-display.compact { justify-content: flex-start; padding: 10px 12px; }
.password-text { font-size: 20px; font-weight: 700; letter-spacing: 2px; word-break: break-all; }
.password-text.password-sentence { font-size: 14px; font-weight: 600; letter-spacing: 0; line-height: 1.5; word-break: normal; overflow-wrap: break-word; }

.register-box { margin-top: 10px; padding: 12px; font-size: 13px; line-height: 1.6; background: #f8f4ee; border-radius: 10px; }
.register-box.flush { margin-top: 0; }
.register-title { margin-bottom: 4px; font-size: 14px; font-weight: 700; }
.register-warn { margin: 4px 0; color: #b4532a; }
.register-btn-row { margin-top: 10px; }
.register-btn {
  display: block;
  padding: 10px 16px;
  font-size: 15px;
  font-weight: 700;
  text-align: center;
  color: #fff;
  background: linear-gradient(135deg, var(--gold-light), var(--gold));
  border-radius: 999px;
  box-shadow: 0 4px 10px rgba(174, 123, 67, 0.28);
}

.time-box { display: flex; gap: 8px; }
.time-item { flex: 1; padding: 10px 12px; background: var(--soft); border-radius: 10px; }
.time-info { display: flex; flex-direction: column; }
.time-label { font-size: 12px; color: var(--muted); margin-bottom: 2px; }
.time-value { font-size: 20px; font-weight: 700; }
.time-divider { display: none; }

.wifi-info { display: flex; flex-direction: column; gap: 8px; }
.wifi-row { display: flex; align-items: center; gap: 8px; }
.wifi-label { width: 64px; flex-shrink: 0; font-size: 13px; color: var(--muted); }
.wifi-value { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; word-break: break-all; }

.video-wrap { position: relative; border-radius: 10px; overflow: hidden; background: #000; }
.guide-video { display: block; width: 100%; aspect-ratio: 16 / 9; max-height: 70vh; object-fit: contain; background: #000; }
.speed-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 3px 9px;
  font-size: 12px;
  color: #fff;
  background: rgba(0, 0, 0, 0.55);
  border-radius: 999px;
}
.media-actions { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px; }
.media-actions.end { justify-content: flex-end; }
.video-tip { flex: 1; min-width: 0; font-size: 12px; color: var(--muted); }
.download-btn { padding: 4px 12px; font-size: 12px; font-weight: 600; color: #8a5a23; border: 1px solid var(--line); border-radius: 999px; }

.images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.guide-image { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 8px; background: #f0ebe3; cursor: zoom-in; }

.house-info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(56px, 1fr)); gap: 6px; }
.house-info-item { display: flex; flex-direction: column; align-items: center; padding: 8px 4px; background: var(--soft); border-radius: 10px; }
.house-info-value { font-size: 16px; font-weight: 700; color: var(--gold); white-space: nowrap; }
.house-info-label { font-size: 11px; color: var(--muted); margin-top: 2px; text-align: center; }

.facilities-list { display: flex; flex-direction: column; gap: 8px; }
.facility-item { padding: 10px 12px; background: #f8f4ee; border-radius: 10px; }
.facility-label { font-size: 14px; font-weight: 600; margin-bottom: 2px; }
.facility-content { font-size: 13px; line-height: 1.6; color: #5f4f40; }

.bottom-bar { max-width: 640px; margin: 4px auto 0; padding: 4px 12px 28px; }
.share-btn-large {
  width: 100%;
  height: 44px;
  font-size: 15px;
  font-weight: 700;
  color: #8a5a23;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 999px;
}

.empty { display: flex; flex-direction: column; align-items: center; padding: 90px 0; color: var(--muted); }
.empty-icon { font-size: 46px; margin-bottom: 10px; }
.loading-wrap { text-align: center; padding: 90px 0; color: var(--muted); }

/* 平板、电脑上留白多一点 */
@media (min-width: 700px) {
  .section-card { padding: 18px 20px; }
  .banner-content { padding: 30px 16px 46px; }
  .page-title { font-size: 26px; }
  .images-grid { grid-template-columns: repeat(4, 1fr); }
}

/* 韩语按词换行 */
.lang-ko { word-break: keep-all; }

/* 每段按自身文字决定方向，英文地址在阿拉伯语页面里也能正常显示 */
.info-content, .facility-content, .notes-content span { white-space: pre-wrap; unicode-bidi: plaintext; }

/* 阿拉伯语：从右往左排版，号码和密码仍从左往右 */
.rtl { direction: rtl; }
.rtl .info-content, .rtl .facility-content, .rtl .notes-content { text-align: right; }
.rtl .notes-content { border-left: none; border-right: 3px solid var(--gold-light); }
.rtl .contact-phone, .rtl .wifi-value, .rtl .time-value, .rtl .password-text:not(.password-sentence) { direction: ltr; unicode-bidi: isolate; }
.rtl .wifi-value { text-align: right; }
</style>
