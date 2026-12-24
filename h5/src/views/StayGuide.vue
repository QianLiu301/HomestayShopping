<template>
  <!-- 照着小程序 pages/detail 做的入住指引页：区块顺序、配色、六种语言都和小程序一致 -->
  <div class="detail-page" :class="['lang-' + lang, { rtl: lang === 'ar' }]">
    <div class="lang-bar">
      <button
        v-for="l in GUEST_LANGUAGES"
        :key="l.code"
        type="button"
        class="lang-item"
        :class="{ active: l.code === lang }"
        @click="switchLanguage(l.code)"
      >{{ l.label }}</button>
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
        <div class="section-number">1</div>
        <div class="section-title">{{ T.address }}</div>
        <div class="info-block">
          <div class="info-label">【{{ T.address }}】</div>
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
          <div class="info-label">【{{ T.afterArrival }}】</div>
          <div class="info-content highlight">{{ text.navigation }}</div>
        </div>
      </section>

      <!-- 客服电话 -->
      <section v-if="contacts.length" class="section-card">
        <div class="section-number">{{ num.contact }}</div>
        <div class="section-title">{{ T.contactUs }}</div>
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
        <div class="section-number">{{ num.notes }}</div>
        <div class="section-title">{{ T.notes }}</div>
        <div class="notes-content"><span>{{ text.notes }}</span></div>
      </section>

      <!-- 门锁密码 + 宾客登记须知 -->
      <section class="section-card">
        <div class="section-number">{{ num.doorPassword }}</div>
        <div class="section-title">{{ hasDoor ? T.doorSection : T.registerLabel }}</div>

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
        <div class="section-number">{{ num.checkTime }}</div>
        <div class="section-title">{{ T.checkTime }}</div>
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
        <div class="section-number">{{ num.wifi }}</div>
        <div class="section-title">{{ T.wifi }}</div>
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
        <div class="section-number">{{ num.video }}</div>
        <div class="section-title">{{ T.video }}</div>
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
        <div class="section-number">{{ num.images }}</div>
        <div class="section-title">{{ T.images }}</div>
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
        <div class="section-number">{{ num.textGuide }}</div>
        <div class="section-title">{{ T.textGuide }}</div>
        <div class="info-block"><div class="info-content">{{ text.textGuide }}</div></div>
      </section>

      <!-- 房源内部视频 -->
      <section v-if="h.interiorVideoUrl" class="section-card">
        <div class="section-number">{{ num.interiorVideo }}</div>
        <div class="section-title">{{ T.interiorVideo }}</div>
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
        <div class="section-number">{{ num.interiorImages }}</div>
        <div class="section-title">{{ T.interiorImages }}</div>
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
        <div class="section-number">{{ num.transport }}</div>
        <div class="section-title">{{ T.transport }}</div>
        <div class="info-block"><div class="info-content">{{ text.publicTransport }}</div></div>
      </section>

      <!-- 停车场 -->
      <section v-if="h.parkingLatitude || h.parkingInfo" class="section-card">
        <div class="section-number">{{ num.parking }}</div>
        <div class="section-title">{{ T.parking }}</div>
        <div v-if="h.parkingLatitude && h.parkingLongitude" class="info-block">
          <div class="action-row">
            <button type="button" class="nav-btn" @click="openMap(h.parkingLatitude, h.parkingLongitude, h.parkingLocationName || T.parking, T.noParkingLocation)">
              <span>{{ T.parkingNavigate }}</span><span class="nav-icon">📍</span>
            </button>
            <button type="button" class="copy-btn" @click="copy(h.parkingInfo)">{{ T.copyAddress }}</button>
          </div>
        </div>
        <div v-if="h.parkingInfo" class="info-block">
          <div class="info-label">【{{ T.parkingInfo }}】</div>
          <div class="info-content">{{ text.parkingInfo }}</div>
        </div>
      </section>

      <!-- 房屋信息 -->
      <section v-if="houseInfo.length" class="section-card">
        <div class="section-number">{{ num.houseInfo }}</div>
        <div class="section-title">{{ T.houseInfo }}</div>
        <div class="house-info-grid">
          <div v-for="item in houseInfo" :key="item.key" class="house-info-item">
            <span class="house-info-value">{{ h[item.key] }}{{ item.unit || '' }}</span>
            <span class="house-info-label">{{ T[item.label] }}</span>
          </div>
        </div>
      </section>

      <!-- 房间设施 -->
      <section v-if="facilities.length" class="section-card">
        <div class="section-number">{{ num.facilities }}</div>
        <div class="section-title">{{ T.facilities }}</div>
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
import { GUEST_LANGUAGES, PACKS, pickGuestLanguage, saveGuestLanguage, localizeHomestay } from '../utils/guestI18n'

const route = useRoute()
const id = String(route.params.id || '')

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
const checkinLink = computed(() => ({
  path: '/checkin',
  query: {
    h: id,
    n: h.value?.name || undefined,
    lang: CHECKIN_LANGS.includes(lang.value) ? lang.value : undefined,
  },
}))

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
  const url = `${location.origin}/stay/${encodeURIComponent(id)}?lang=${lang.value}`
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
    h.value = await getHomestay(id)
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
/* 尺寸按小程序换算：750rpx = 375px，即 rpx ÷ 2 */
.detail-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  color: #333;
  font-size: 14px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  max-width: 600px;
  margin: 0 auto;
}
button { font: inherit; border: none; cursor: pointer; }
a { text-decoration: none; }

/* 语言栏：六种语言一行，滚动时固定在顶部；阿拉伯语页面里顺序也不变 */
.lang-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  justify-content: space-between;
  padding: 7px 6px;
  direction: ltr;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
}
.lang-item {
  flex: 1 0 auto;
  padding: 7px 6px;
  font-size: 13px;
  line-height: 18px;
  color: #555;
  text-align: center;
  white-space: nowrap;
  border-radius: 16px;
  background: none;
}
.lang-item.active { color: #333; font-weight: 600; background-color: #f5a623; }

.header-banner { position: relative; min-height: 115px; background: #f5a623; overflow: hidden; }
.banner-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 115px;
  padding: 20px 0 32px;
  box-sizing: border-box;
}
.welcome-text { font-size: 19px; color: #333; margin-bottom: 6px; font-weight: 500; padding: 0 16px; text-align: center; }
.page-title { font-size: 21px; font-weight: 700; color: #333; }

.content-wrap { padding: 10px; margin-top: -20px; position: relative; z-index: 10; }

.section-card {
  background-color: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  position: relative;
}
.section-card + .section-card { margin-top: 22px; }
.section-number {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, #4a90e2 0%, #357abd 100%);
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}
.section-title { text-align: center; font-size: 16px; font-weight: 600; color: #333; margin-bottom: 16px; padding-top: 10px; }

.info-block { margin-bottom: 14px; }
.info-block:last-child { margin-bottom: 0; }
.info-label { font-size: 15px; font-weight: 600; color: #333; margin-bottom: 6px; }
.info-content { font-size: 14px; color: #333; line-height: 1.6; margin-bottom: 4px; }
.info-content.highlight { color: #f5a623; font-weight: 500; }

.action-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
.nav-btn, .copy-btn, .download-btn { white-space: nowrap; flex-shrink: 0; }
.nav-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  background-color: #4a90e2;
  color: #fff;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
}
.copy-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  background-color: #f0f0f0;
  color: #666;
  border-radius: 6px;
  font-size: 14px;
}
.copy-btn.small { padding: 4px 10px; font-size: 12px; border-radius: 4px; }

.address-zh { margin-top: 8px; padding: 8px 10px; background-color: #f8f9fa; border-radius: 6px; }
.address-zh-label { font-size: 11px; color: #888; margin-bottom: 3px; }
.address-zh-text { font-size: 15px; color: #333; line-height: 1.5; direction: ltr; user-select: all; }

.contact-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 8px;
  background: linear-gradient(135deg, #f5a623 0%, #f5c842 100%);
  border-radius: 6px;
}
.contact-item:last-child { margin-bottom: 0; }
.contact-label { flex: 1; min-width: 0; font-size: 14px; color: #fff; font-weight: 500; }
.contact-right { display: flex; align-items: center; flex-shrink: 0; }
.contact-icon { display: inline-block; width: 30px; text-align: center; }
.contact-phone { min-width: 110px; font-size: 14px; color: #fff; font-weight: 600; text-align: left; }
.contact-tip { margin-top: 10px; font-size: 12px; color: #888; text-align: center; }

.notes-content { background-color: #fff8e6; border-radius: 6px; padding: 12px; border-left: 3px solid #ffc107; }
.notes-content span { font-size: 14px; color: #666; line-height: 1.8; }

.password-label { font-size: 14px; color: #666; margin-bottom: 6px; text-align: center; }
.password-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px 16px;
  background-color: #fff8e6;
  border-radius: 6px;
  border: 1px dashed #ffc107;
  min-height: 70px;
  box-sizing: border-box;
  text-align: center;
}
.password-display.compact { min-height: 0; padding: 8px 12px; }
.password-text { font-size: 18px; font-weight: 600; color: #333; letter-spacing: 2px; line-height: 1; word-break: break-all; }
.password-text.password-sentence { font-size: 15px; letter-spacing: 0; line-height: 1.5; word-break: normal; overflow-wrap: break-word; }

.register-box { margin-top: 10px; padding: 10px 12px; font-size: 13px; line-height: 1.5; color: #333; background-color: #f8f9fa; border-radius: 6px; }
.register-box.flush { margin-top: 0; }
.register-title { margin-bottom: 4px; font-size: 14px; font-weight: 600; }
.register-warn { margin: 5px 0; }
.register-btn-row { margin-top: 8px; text-align: center; }
.register-btn {
  display: inline-block;
  padding: 7px 24px;
  font-size: 14px;
  line-height: 1.4;
  color: #fff;
  background-color: #4a90e2;
  border-radius: 5px;
}

.time-box {
  display: flex;
  justify-content: space-around;
  align-items: center;
  background: linear-gradient(135deg, #fff9e6 0%, #fff3cc 100%);
  border-radius: 8px;
  padding: 16px 10px;
  margin-top: 10px;
}
.time-item { display: flex; align-items: center; flex: 1; justify-content: center; }
.time-info { display: flex; flex-direction: column; }
.time-label { font-size: 12px; color: #999; margin-bottom: 4px; }
.time-value { font-size: 18px; font-weight: bold; color: #333; }
.time-divider { width: 1px; height: 30px; background: #e0e0e0; margin: 0 10px; }

.wifi-info { background-color: #f8f9fa; border-radius: 6px; padding: 12px; }
.wifi-row { display: flex; align-items: center; margin-bottom: 8px; }
.wifi-row:last-child { margin-bottom: 0; }
.wifi-label { font-size: 14px; color: #666; min-width: 90px; margin-right: 8px; }
.wifi-value { flex: 1; min-width: 0; font-size: 14px; color: #333; font-weight: 500; word-break: break-all; }

.video-wrap { position: relative; border-radius: 8px; overflow: hidden; }
.guide-video { display: block; width: 100%; height: 200px; object-fit: cover; background: #000; }
.speed-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 4px 10px;
  border-radius: 10px;
  font-size: 12px;
  z-index: 10;
}
.media-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
.media-actions.end { justify-content: flex-end; }
.video-tip { flex: 1; min-width: 0; margin-right: 8px; font-size: 12px; color: #999; }
.download-btn {
  display: flex;
  align-items: center;
  padding: 6px 14px;
  background: linear-gradient(135deg, #4a90e2 0%, #357abd 100%);
  color: #fff;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.guide-image { width: 100%; height: 100px; object-fit: cover; border-radius: 6px; background-color: #f0f0f0; cursor: zoom-in; }

.house-info-grid { display: flex; gap: 5px; }
.house-info-item {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px 0;
  background: #fff8e6;
  border-radius: 6px;
}
.house-info-value { font-size: 16px; font-weight: 700; color: #f5a623; white-space: nowrap; }
.house-info-label { font-size: 11px; color: #666; margin-top: 3px; text-align: center; }

.facilities-list { display: flex; flex-direction: column; gap: 12px; }
.facility-item { background: #f9f9f9; border-radius: 6px; padding: 10px; }
.facility-label { font-weight: 600; color: #333; margin-bottom: 4px; font-size: 14px; }
.facility-content { color: #666; font-size: 13px; line-height: 1.6; }

.bottom-bar { padding: 10px 20px 20px; background-color: #fff; }
.share-btn-large {
  width: 100%;
  height: 48px;
  background: linear-gradient(135deg, #f5a623 0%, #f5c842 100%);
  color: #fff;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
}

.empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 100px 0; color: #999; }
.empty-icon { font-size: 50px; margin-bottom: 12px; }
.loading-wrap { text-align: center; padding: 100px 0; color: #999; }

/* 韩语按词换行 */
.lang-ko { word-break: keep-all; }

/* 每段按自身文字决定方向，英文地址在阿拉伯语页面里也能正常显示 */
.info-content, .facility-content, .notes-content span { white-space: pre-wrap; unicode-bidi: plaintext; }

/* 阿拉伯语：从右往左排版，号码和密码仍从左往右 */
.rtl { direction: rtl; }
.rtl .info-content, .rtl .facility-content, .rtl .notes-content { text-align: right; }
.rtl .notes-content { border-left: none; border-right: 3px solid #ffc107; }
.rtl .contact-phone, .rtl .wifi-value, .rtl .time-value, .rtl .password-text:not(.password-sentence) { direction: ltr; unicode-bidi: isolate; }
.rtl .wifi-value { text-align: right; }
.rtl .wifi-label, .rtl .video-tip { margin-right: 0; margin-left: 8px; }
</style>
