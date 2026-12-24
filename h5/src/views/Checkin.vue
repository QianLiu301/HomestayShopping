<template>
  <div class="checkin-page">
    <van-nav-bar :title="L.title" left-arrow @click-left="$router.back()" />

    <!-- 语言切换 -->
    <div class="lang-bar">
      <button
        v-for="l in langs"
        :key="l.value"
        type="button"
        class="lang-chip"
        :class="{ active: lang === l.value }"
        @click="lang = l.value"
      >{{ l.label }}</button>
    </div>

    <!-- 登记须知弹窗 -->
    <van-popup v-model:show="showNotice" round :close-on-click-overlay="false" class="notice-popup">
      <div class="notice-box">
        <div class="notice-langs">
          <button
            v-for="l in langs"
            :key="l.value"
            type="button"
            class="lang-chip lang-chip--sm"
            :class="{ active: lang === l.value }"
            @click="lang = l.value"
          >{{ l.label }}</button>
        </div>
        <h2 class="notice-title">{{ L.noticeTitle }}</h2>
        <div class="notice-body">
          {{ L.noticeBody }}
          <div class="notice-source">{{ L.noticeSource }}</div>
        </div>
        <label class="notice-agree">
          <van-checkbox v-model="agreed" shape="square" icon-size="18px" />
          <span>{{ L.agreeLabel }}</span>
        </label>
        <button type="button" class="notice-btn" :disabled="!agreed" @click="showNotice = false">
          {{ L.continueBtn }}
        </button>
      </div>
    </van-popup>

    <!-- 登记成功 -->
    <div v-if="submitted" class="success-box">
      <div class="success-icon">✅</div>
      <h2 class="success-title">{{ L.successTitle }}</h2>
      <p class="success-desc">{{ L.successDesc }}</p>
      <a v-if="guideUrl" :href="guideUrl" target="_blank" rel="noopener" class="stay-card stay-card--done">
        <span class="stay-card-icon">🏡</span>
        <span class="stay-card-text">
          <span class="stay-card-tag">{{ L.guideTagDone }}</span>
          <span class="stay-card-title">{{ L.guideReady }}</span>
          <span class="stay-card-chips">{{ L.guideChips.join(' · ') }}</span>
        </span>
        <span class="stay-card-btn">{{ L.guideBtnShort }} <span class="stay-card-arrow">→</span></span>
      </a>
      <div class="register-again-box">
        <p class="register-again-tip">⚠️ {{ L.registerAllTip }}</p>
        <button type="button" class="register-again-btn" @click="registerAnother">
          ＋ {{ L.registerAgain }}
        </button>
      </div>
      <div class="success-links">
        <button type="button" class="success-link primary" @click="goAfterSuccess('/guides')">
          <span class="link-title">{{ L.linkGuides }}</span>
          <span class="link-sub">{{ L.linkGuidesSub }}</span>
        </button>
        <button type="button" class="success-link" @click="goAfterSuccess('/transfer')">
          <span class="link-title">{{ L.linkTransfer }}</span>
          <span class="link-sub">{{ L.linkTransferSub }}</span>
        </button>
        <button type="button" class="success-link" @click="goAfterSuccess('/tickets')">
          <span class="link-title">{{ L.linkTickets }}</span>
          <span class="link-sub">{{ L.linkTicketsSub }}</span>
        </button>
        <button type="button" class="success-link" @click="goAfterSuccess('/shop')">
          <span class="link-title">{{ L.linkShop }}</span>
          <span class="link-sub">{{ L.linkShopSub }}</span>
        </button>
      </div>
    </div>

    <!-- 登记表单 -->
    <div v-else class="form-body">
      <a v-if="guideUrl" :href="guideUrl" target="_blank" rel="noopener" class="stay-card">
        <span class="stay-card-icon">🏡</span>
        <span class="stay-card-text">
          <span class="stay-card-tag">{{ L.guideTag }}</span>
          <span class="stay-card-title">{{ L.guideReady }}</span>
          <span class="stay-card-chips">{{ L.guideChips.join(' · ') }}</span>
        </span>
        <span class="stay-card-btn">{{ L.guideBtnShort }} <span class="stay-card-arrow">→</span></span>
      </a>
      <div class="card">
        <div class="card-title">{{ L.platformLabel }} <span class="required">*</span></div>
        <div class="platform-grid">
          <button
            v-for="p in platforms"
            :key="p.value"
            type="button"
            class="platform-btn"
            :class="{ active: form.platform === p.value }"
            @click="form.platform = p.value"
          >{{ p.label }}</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">{{ L.bookingNoLabel }} <span class="required">*</span></div>
        <input v-model.trim="form.booking_no" class="text-input" :placeholder="L.bookingNoPlaceholder" maxlength="100" autocomplete="off" />
      </div>

      <!-- 证件类型 → 证件照（自动识别）→ 手持照 → 核对信息 -->
      <div class="card">
        <div class="card-title">{{ L.docTypeLabel }} <span class="required">*</span></div>
        <div class="doc-grid">
          <button
            v-for="d in docTypes"
            :key="d.value"
            type="button"
            class="doc-btn"
            :class="{ active: form.document_type === d.value }"
            @click="selectDocType(d.value)"
          >
            <span class="doc-icon">{{ d.icon }}</span>
            <span class="doc-name">{{ L[d.labelKey] }}</span>
          </button>
        </div>
      </div>

      <div class="card" ref="docPhotoCard">
        <div class="card-title">{{ docPhotoLabel }} <span class="required">*</span></div>
        <div class="upload-row">
          <div class="sample-box">
            <img :key="docSampleSrc" :src="docSampleSrc" class="sample-img" @error="passportSampleMissing = true" @load="passportSampleMissing = false" v-show="!passportSampleMissing" />
            <div v-if="passportSampleMissing" class="sample-fallback">🛂<br />{{ L.sampleLabel }}</div>
            <div class="sample-caption">{{ L.sampleLabel }}</div>
          </div>
          <div class="upload-box" @click="pickFile('passport')">
            <template v-if="passportPreview">
              <img :src="passportPreview" class="upload-preview" />
              <div v-if="uploading.passport" class="upload-mask"><van-loading size="20px" color="#fff" /></div>
            </template>
            <template v-else>
              <span class="upload-plus">＋</span>
              <span class="upload-text">{{ L.uploadBtn }}</span>
            </template>
          </div>
        </div>
        <div v-if="ocrState === 'loading'" class="ocr-banner ocr-loading">
          <van-loading size="14px" color="#8a5a23" /> {{ L.ocrLoading }}
        </div>
        <div v-else-if="ocrState === 'done'" class="ocr-banner ocr-done">✓ {{ L.ocrDone }}</div>
        <div v-if="docTip" class="doc-tip">
          <p>💡 {{ docTip.text }}</p>
          <div class="doc-tip-actions">
            <button v-for="b in docTip.buttons" :key="b.to" type="button" class="doc-tip-btn" @click="selectDocType(b.to)">{{ b.label }}</button>
          </div>
        </div>
        <p class="privacy-note">🔒 {{ L.privacyNoteDoc }}</p>
      </div>

      <div class="card">
        <div class="card-title">{{ handheldPhotoLabel }} <span class="required">*</span></div>
        <div class="upload-row">
          <div class="sample-box">
            <img :src="'/checkin/handheld-sample.png'" class="sample-img" @error="handheldSampleMissing = true" v-show="!handheldSampleMissing" />
            <div v-if="handheldSampleMissing" class="sample-fallback">🤳<br />{{ L.sampleLabel }}</div>
            <div class="sample-caption">{{ L.sampleLabel }}</div>
          </div>
          <div class="upload-box" @click="pickFile('handheld')">
            <template v-if="handheldPreview">
              <img :src="handheldPreview" class="upload-preview" />
              <div v-if="uploading.handheld" class="upload-mask"><van-loading size="20px" color="#fff" /></div>
            </template>
            <template v-else>
              <span class="upload-plus">＋</span>
              <span class="upload-text">{{ L.uploadBtn }}</span>
            </template>
          </div>
        </div>
        <p class="privacy-note">🔒 {{ L.privacyNote }}</p>
      </div>

      <div class="card">
        <div class="card-title">{{ L.docNoLabel }} <span class="required">*</span></div>
        <input
          v-model.trim="form.document_no"
          class="text-input"
          :class="{ 'ocr-filled': ocrFilled.document_no }"
          :placeholder="isIdCard ? L.idNoPlaceholder : L.docNoPlaceholder"
          :maxlength="isIdCard ? 18 : 50"
          autocomplete="off"
          name="guest-doc-no"
        />
      </div>

      <div class="card">
        <div class="card-title">{{ L.nameLabel }} <span class="required">*</span></div>
        <div v-if="hasChineseName" class="field" :style="isIdCard ? '' : 'margin-bottom:14px'">
          <label class="field-label">{{ isIdCard ? L.nameCnLabel + ' *' : L.nameCnOptional }}</label>
          <input v-model.trim="form.name_cn" class="text-input" :class="{ 'ocr-filled': ocrFilled.name_cn }" :placeholder="L.nameCnPlaceholder" maxlength="50" autocomplete="off" name="guest-name-cn" />
        </div>
        <template v-if="!isIdCard">
          <div class="name-grid" :class="{ 'name-grid--two': form.document_type !== 'passport' }">
            <div class="field">
              <label class="field-label">{{ L.surname }} *</label>
              <input v-model.trim="form.surname" class="text-input" :class="{ 'ocr-filled': ocrFilled.surname }" :placeholder="L.surnamePlaceholder" maxlength="100" autocomplete="off" name="guest-surname" />
            </div>
            <div class="field">
              <label class="field-label">{{ L.givenName }} *</label>
              <input v-model.trim="form.given_name" class="text-input" :class="{ 'ocr-filled': ocrFilled.given_name }" :placeholder="L.givenNamePlaceholder" maxlength="100" autocomplete="off" name="guest-given-name" />
            </div>
            <div v-if="form.document_type === 'passport'" class="field">
              <label class="field-label">{{ L.middleName }}</label>
              <input v-model.trim="form.middle_name" class="text-input" :placeholder="L.middleNamePlaceholder" maxlength="100" autocomplete="off" name="guest-middle-name" />
            </div>
          </div>
          <p class="field-hint">{{ L.nameHint }}</p>
        </template>
      </div>

      <div v-if="!isIdCard" class="card">
        <div class="card-title">{{ L.dobLabel }} <span class="required">*</span></div>
        <div class="dob-row">
          <div class="dob-field">
            <label class="field-label">{{ L.dobDay }}</label>
            <input
              v-model.trim="dob.day"
              class="text-input dob-input"
              :class="{ 'ocr-filled': ocrFilled.dob }"
              type="text"
              inputmode="numeric"
              maxlength="2"
              placeholder="DD"
              autocomplete="off"
            />
          </div>
          <div class="dob-field dob-field--month">
            <label class="field-label">{{ L.dobMonth }}</label>
            <select v-model="dob.month" class="text-input dob-select" :class="{ 'ocr-filled': ocrFilled.dob }">
              <option value="" disabled>{{ L.dobMonthPlaceholder }}</option>
              <option v-for="(m, idx) in L.months" :key="idx" :value="String(idx + 1).padStart(2, '0')">
                {{ String(idx + 1).padStart(2, '0') }} — {{ m }}
              </option>
            </select>
          </div>
          <div class="dob-field">
            <label class="field-label">{{ L.dobYear }}</label>
            <input
              v-model.trim="dob.year"
              class="text-input dob-input"
              :class="{ 'ocr-filled': ocrFilled.dob }"
              type="text"
              inputmode="numeric"
              maxlength="4"
              placeholder="YYYY"
              autocomplete="off"
            />
          </div>
        </div>
        <p class="field-hint">{{ L.dobHint }}</p>
      </div>

      <div class="card">
        <div class="card-title">{{ L.stayLabel }} <span class="required">*</span></div>
        <div class="field">
          <label class="field-label">{{ L.checkinDate }}</label>
          <div class="text-input date-display" :class="{ empty: !form.checkin_date }" @click="openCalendar('in')">
            {{ form.checkin_date || L.selectDate }}
          </div>
        </div>
        <!-- 选完入住日期后才出现入住时间，避免空框占位 -->
        <transition name="fade-slide">
          <div v-if="form.checkin_date" class="field" style="margin-top:14px">
            <label class="field-label">{{ L.checkinTime }}</label>
            <select v-model="form.checkin_time" class="text-input dob-select">
              <option value="" disabled>{{ L.selectTime }}</option>
              <option v-for="t in checkinTimeOptions" :key="t" :value="t">{{ t }}</option>
            </select>
          </div>
        </transition>
        <div class="field" style="margin-top:14px">
          <label class="field-label">{{ L.checkoutDate }}</label>
          <div class="text-input date-display" :class="{ empty: !form.checkout_date }" @click="openCalendar('out')">
            {{ form.checkout_date || L.selectDate }}
          </div>
        </div>
      </div>

      <button type="button" class="submit-btn" :disabled="submitting" @click="onSubmit">
        <van-loading v-if="submitting" size="18px" color="#fff" style="margin-right:6px" />
        {{ L.submitBtn }}
      </button>

      <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="onFileChange" />

      <van-calendar
        v-model:show="showCalendar"
        :min-date="calMinDate"
        :max-date="calMaxDate"
        color="#c8a97e"
        :show-confirm="false"
        @confirm="onCalendarConfirm"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { showToast } from 'vant'
import { uploadGuestDoc, submitGuestRegistration, getStayLink } from '../api'

const lang = ref('en')
const langs = [
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'ru', label: 'Русский' },
  { value: 'es', label: 'Español' },
]

const DICT = {
  en: {
    title: 'Guest Check-in Registration',
    noticeTitle: 'Registration Notice',
    noticeBody: 'According to Chinese law, foreign nationals staying in accommodation other than hotels must register their stay with the local Public Security Bureau within 24 hours of check-in. This is your legal obligation and an important record for future visa applications. Please fill in the information truthfully. False declarations, late declarations or failure to declare may be subject to penalties under the law.',
    noticeSource: '— Source: Shanghai Municipal Public Security Bureau, Accommodation Registration System for Overseas Personnel',
    agreeLabel: 'I have read and agree',
    continueBtn: 'Continue',
    platformLabel: 'Booking Platform',
    bookingNoLabel: 'Booking / Reservation Number',
    bookingNoPlaceholder: 'Enter your booking confirmation number',
    docNoLabel: 'Document Number',
    docNoPlaceholder: 'Enter your passport / permit number',
    errDocNo: 'Please enter your document number',
    nameLabel: 'Name (as shown on your document)',
    surname: 'Surname',
    givenName: 'Given Name',
    middleName: 'Middle Name (optional)',
    surnamePlaceholder: 'e.g. SMITH',
    givenNamePlaceholder: 'e.g. JOHN',
    middleNamePlaceholder: 'Optional',
    nameHint: 'Please enter your name exactly as it appears on your document.',
    dobLabel: 'Date of Birth',
    dobDay: 'Day',
    dobMonth: 'Month',
    dobYear: 'Year',
    dobMonthPlaceholder: 'Select month',
    dobHint: 'Day / Month / Year, as shown on your document.',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    docTypeLabel: 'Document Type',
    docPassport: 'Passport (Foreign Nationals)',
    docHkMo: 'HK/Macao Resident Mainland Travel Permit',
    docTaiwan: 'Taiwan Resident Mainland Travel Permit',
    passportLabel: 'Passport Photo Page',
    permitLabel: 'Travel Permit Photo Page',
    handheldLabel: 'Photo of You Holding Your Passport',
    handheldPermitLabel: 'Photo of You Holding Your Permit',
    registerAgain: 'Register Another Guest',
    registerAllTip: 'Every guest staying must register separately',
    alreadyRegistered: 'This guest has already been registered for this booking. To correct any information, please contact us.',
    stayLabel: 'Stay Dates',
    checkinDate: 'Check-in Date',
    checkinTime: 'Check-in Time',
    checkoutDate: 'Check-out Date',
    selectDate: 'Select date',
    selectTime: 'Select time',
    errCheckinDate: 'Please select your check-in date',
    errCheckinTime: 'Please select your check-in time',
    errCheckoutDate: 'Please select your check-out date',
    errDateOrder: 'Check-out date must be after check-in date',
    sampleLabel: 'Example',
    uploadBtn: 'Upload Photo',
    privacyNote: 'This photo is used only for the homestay accommodation registration required by law. It will not be used for any other purpose.',
    submitBtn: 'Submit Registration',
    successTitle: 'Registration Successful!',
    successDesc: 'Thank you. We will file your accommodation registration with the authorities. Enjoy your stay in Shanghai!',
    linkGuides: 'Free Guides', linkGuidesSub: 'Shanghai Travel Guides / Free',
    linkTransfer: 'Book Transfer', linkTransferSub: 'Airport Transfer / On Time',
    linkTickets: 'Tickets & Experiences', linkTicketsSub: 'Attractions / Transfer',
    linkShop: 'Explore Shop', linkShopSub: 'Curated Gifts / Delivery',
    errPlatform: 'Please select your booking platform',
    errBookingNo: 'Please enter your booking number',
    errName: 'Please enter your surname and given name',
    errDob: 'Please enter a valid date of birth',
    errPassport: 'Please upload your passport photo page',
    errHandheld: 'Please upload the photo of you holding your passport',
    errUploadFail: 'Upload failed, please try again',
    errImageOnly: 'Please upload an image file',
    docIdCard: "Chinese Resident ID Card",
    idcardLabel: "ID Card (Photo Side)",
    handheldIdLabel: "Photo of You Holding Your ID Card",
    nameCnLabel: "Chinese Name",
    nameCnOptional: "Chinese Name (if shown on your permit)",
    nameCnPlaceholder: "e.g. 张三",
    idNoPlaceholder: "18-digit ID number",
    ocrLoading: "Reading your document…",
    ocrDone: "Details filled in from your photo. Please check them below and correct anything that is wrong.",
    privacyNoteDoc: "This photo is used only for the accommodation registration required by law, including reading your document details automatically. It will not be used for any other purpose.",
    twPassportTip: "Friendly reminder: for accommodation registration in mainland China, guests from Taiwan need to register with the Mainland Travel Permit for Taiwan Residents (台胞证). A passport cannot be used for this registration. Thank you for understanding!",
    cnPassportTip: "Friendly reminder: Chinese citizens please register with your Resident ID Card, and Hong Kong / Macao residents with your Mainland Travel Permit (回乡证).",
    switchToTaiwan: "Use Taiwan Permit",
    switchToIdCard: "Use ID Card",
    switchToHkMo: "Use HK/Macao Permit",
    twBlock: "Please register with your Taiwan Residents Mainland Travel Permit instead of a passport.",
    errNameCn: "Please enter your name",
    errIdNo: "Please check your ID number",
    guideTitle: "Your Check-in Guide",
    guideSub: "Address, directions, Wi-Fi and house tips",
    guideBtn: "View Your Check-in Guide",
    guideTag: "Your booked stay",
    guideTagDone: "Registered · Next step",
    guideReady: "Your check-in guide is ready",
    guideChips: ["📍 Directions", "🔑 Entry", "📶 Wi-Fi", "🎬 Video"],
    guideBtnShort: "View",
  },
  zh: {
    title: '住宿登记',
    noticeTitle: '登记须知',
    noticeBody: '根据中国法律有关规定，境外人员在旅馆业以外场所入住后24小时内申报住宿登记是您应遵守的法律义务，也是您将来申请签证证件的重要依据。请如实填报相关信息。恶意虚假申报、超时申报或不申报均将被依法查处。',
    noticeSource: '— 信息来源：上海市公安局境外人员住宿登记申报系统',
    agreeLabel: '我已阅读并同意',
    continueBtn: '继续',
    platformLabel: '预订平台',
    bookingNoLabel: '平台预约单号',
    bookingNoPlaceholder: '请输入预订确认单号',
    docNoLabel: '证件号码',
    docNoPlaceholder: '请输入护照/通行证号码',
    errDocNo: '请输入证件号码',
    nameLabel: '姓名（按证件填写）',
    surname: '姓',
    givenName: '名',
    middleName: '中间名（选填）',
    surnamePlaceholder: '如：ZHANG',
    givenNamePlaceholder: '如：SAN',
    middleNamePlaceholder: '选填',
    nameHint: '请严格按照证件上的拼写填写姓名。',
    dobLabel: '出生日期',
    dobDay: '日',
    dobMonth: '月',
    dobYear: '年',
    dobMonthPlaceholder: '选择月份',
    dobHint: '按 日 / 月 / 年 填写，与证件一致。',
    months: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
    docTypeLabel: '证件类型',
    docPassport: '外国人护照',
    docHkMo: '港澳居民来往内地通行证',
    docTaiwan: '台湾居民来往大陆通行证',
    passportLabel: '护照信息页照片',
    permitLabel: '通行证信息页照片',
    handheldLabel: '手持护照照片',
    handheldPermitLabel: '手持通行证照片',
    registerAgain: '继续登记下一位',
    registerAllTip: '每位入住的客人都需单独登记',
    alreadyRegistered: '该客人在此订单中已登记过，无需重复登记。如需修改信息请联系我们。',
    stayLabel: '住宿日期',
    checkinDate: '入住日期',
    checkinTime: '入住时间',
    checkoutDate: '离开日期',
    selectDate: '请选择日期',
    selectTime: '请选择时间',
    errCheckinDate: '请选择入住日期',
    errCheckinTime: '请选择入住时间',
    errCheckoutDate: '请选择离开日期',
    errDateOrder: '离开日期需晚于入住日期',
    sampleLabel: '示例',
    uploadBtn: '上传照片',
    privacyNote: '照片仅用于法律要求的民宿住宿登记申报，不作任何其他用途。',
    submitBtn: '提交登记',
    successTitle: '登记成功！',
    successDesc: '感谢配合，我们会为您完成住宿登记申报。祝您在上海旅途愉快！',
    linkGuides: '免费攻略', linkGuidesSub: '上海旅游攻略 / 免费',
    linkTransfer: '预约接送机', linkTransferSub: '机场接送 / 准时',
    linkTickets: '门票玩乐', linkTicketsSub: '景点门票 / 接送',
    linkShop: '逛逛商城', linkShopSub: '精选好物 / 送货上门',
    errPlatform: '请选择预订平台',
    errBookingNo: '请输入预约单号',
    errName: '请填写姓和名',
    errDob: '请填写正确的出生日期',
    errPassport: '请上传护照信息页照片',
    errHandheld: '请上传手持护照照片',
    errUploadFail: '上传失败，请重试',
    errImageOnly: '请上传图片文件',
    docIdCard: "中国居民身份证",
    idcardLabel: "身份证人像面照片",
    handheldIdLabel: "手持身份证照片",
    nameCnLabel: "中文姓名",
    nameCnOptional: "中文姓名（证件上有则填写）",
    nameCnPlaceholder: "如：张三",
    idNoPlaceholder: "18 位身份证号码",
    ocrLoading: "正在识别证件信息…",
    ocrDone: "已根据照片自动填写，请在下方核对，有误可直接修改。",
    privacyNoteDoc: "照片仅用于法律要求的民宿住宿登记申报（包括自动识别证件信息），不作任何其他用途。",
    twPassportTip: "温馨提示：根据大陆住宿登记要求，台湾同胞入住请使用\"台湾居民来往大陆通行证（台胞证）\"登记，护照暂无法用于登记，感谢理解！",
    cnPassportTip: "温馨提示：中国公民请使用居民身份证登记，港澳居民请使用\"港澳居民来往内地通行证（回乡证）\"登记。",
    switchToTaiwan: "改用台胞证",
    switchToIdCard: "改用身份证",
    switchToHkMo: "改用回乡证",
    twBlock: "请改用台胞证登记，护照暂无法用于登记",
    errNameCn: "请填写姓名",
    errIdNo: "请核对身份证号码",
    guideTitle: "您的入住指南",
    guideSub: "地址、路线、WiFi 和入住须知",
    guideBtn: "查看入住指南",
    guideTag: "您预订的房源",
    guideTagDone: "登记完成 · 下一步",
    guideReady: "专属入住指南已为您准备好",
    guideChips: ["📍 导航", "🔑 入住方式", "📶 WiFi", "🎬 视频"],
    guideBtnShort: "查看",
  },
  ja: {
    title: '宿泊登録',
    noticeTitle: '登録に関するご案内',
    noticeBody: '中国の法律により、ホテル以外の場所に宿泊する外国人は、チェックイン後24時間以内に現地の公安機関へ宿泊登録を申告する法的義務があります。これは将来のビザ申請の重要な記録にもなります。情報は正確にご記入ください。虚偽申告・期限超過・未申告は法律により処罰される場合があります。',
    noticeSource: '— 出典：上海市公安局 境外人員宿泊登録申告システム',
    agreeLabel: '内容を読み、同意します',
    continueBtn: '続ける',
    platformLabel: '予約プラットフォーム',
    bookingNoLabel: '予約番号',
    bookingNoPlaceholder: '予約確認番号を入力してください',
    docNoLabel: '証明書番号',
    docNoPlaceholder: 'パスポート/通行証番号を入力してください',
    errDocNo: '証明書番号を入力してください',
    nameLabel: '氏名（証明書記載通り）',
    surname: '姓',
    givenName: '名',
    middleName: 'ミドルネーム（任意）',
    surnamePlaceholder: '例：YAMADA',
    givenNamePlaceholder: '例：TARO',
    middleNamePlaceholder: '任意',
    nameHint: '証明書に記載されている通りに氏名をご記入ください。',
    dobLabel: '生年月日',
    dobDay: '日',
    dobMonth: '月',
    dobYear: '年',
    dobMonthPlaceholder: '月を選択',
    dobHint: '日 / 月 / 年 の順で、証明書記載通りにご入力ください。',
    months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    docTypeLabel: '証明書の種類',
    docPassport: '外国人パスポート',
    docHkMo: '香港・マカオ居民来往内地通行証',
    docTaiwan: '台湾居民来往大陸通行証',
    passportLabel: 'パスポート写真ページ',
    permitLabel: '通行証情報ページの写真',
    handheldLabel: 'パスポートを持った本人の写真',
    handheldPermitLabel: '通行証を持った本人の写真',
    registerAgain: '続けて別の方を登録',
    registerAllTip: '宿泊者全員の登録が必要です',
    alreadyRegistered: 'この方はこの予約で既に登録済みです。情報の修正はお問い合わせください。',
    stayLabel: '宿泊期間',
    checkinDate: 'チェックイン日',
    checkinTime: 'チェックイン時刻',
    checkoutDate: 'チェックアウト日',
    selectDate: '日付を選択',
    selectTime: '時刻を選択',
    errCheckinDate: 'チェックイン日を選択してください',
    errCheckinTime: 'チェックイン時刻を選択してください',
    errCheckoutDate: 'チェックアウト日を選択してください',
    errDateOrder: 'チェックアウト日はチェックイン日より後にしてください',
    sampleLabel: '見本',
    uploadBtn: '写真をアップロード',
    privacyNote: 'この写真は法律で義務付けられた民泊の宿泊登録のみに使用され、他の用途には一切使用されません。',
    submitBtn: '登録を送信',
    successTitle: '登録が完了しました！',
    successDesc: 'ご協力ありがとうございます。当方にて宿泊登録の申告を行います。上海でのご滞在をお楽しみください！',
    linkGuides: '無料ガイド', linkGuidesSub: '上海旅行ガイド / 無料',
    linkTransfer: '送迎を予約', linkTransferSub: '空港送迎 / 時間厳守',
    linkTickets: 'チケット・体験', linkTicketsSub: '観光チケット / 送迎',
    linkShop: 'ショップを見る', linkShopSub: '厳選ギフト / 配達',
    errPlatform: '予約プラットフォームを選択してください',
    errBookingNo: '予約番号を入力してください',
    errName: '姓と名を入力してください',
    errDob: '正しい生年月日を入力してください',
    errPassport: 'パスポート写真ページをアップロードしてください',
    errHandheld: 'パスポートを持った写真をアップロードしてください',
    errUploadFail: 'アップロードに失敗しました。もう一度お試しください',
    errImageOnly: '画像ファイルをアップロードしてください',
    docIdCard: "中国居民身分証",
    idcardLabel: "身分証（顔写真面）",
    handheldIdLabel: "身分証を持った本人の写真",
    nameCnLabel: "中国語氏名",
    nameCnOptional: "中国語氏名（通行証に記載があれば）",
    nameCnPlaceholder: "例：张三",
    idNoPlaceholder: "18桁の身分証番号",
    ocrLoading: "証明書を読み取り中…",
    ocrDone: "写真から自動入力しました。下記をご確認のうえ、誤りがあれば修正してください。",
    privacyNoteDoc: "この写真は法律で義務付けられた宿泊登録（証明書情報の自動読み取りを含む）のみに使用され、他の用途には一切使用されません。",
    twPassportTip: "ご案内：中国大陸での宿泊登録では、台湾からのお客様は「台湾居民来往大陸通行証（台胞証）」でのご登録が必要です。パスポートではご登録いただけません。ご理解のほどお願いいたします。",
    cnPassportTip: "ご案内：中国籍の方は居民身分証、香港・マカオ居民の方は「回郷証」でご登録ください。",
    switchToTaiwan: "台胞証に切り替え",
    switchToIdCard: "身分証に切り替え",
    switchToHkMo: "回郷証に切り替え",
    twBlock: "パスポートではなく台胞証でご登録ください",
    errNameCn: "氏名をご入力ください",
    errIdNo: "身分証番号をご確認ください",
    guideTitle: "チェックインガイド",
    guideSub: "住所・アクセス・Wi-Fi・ご利用案内",
    guideBtn: "チェックインガイドを見る",
    guideTag: "ご予約の宿泊先",
    guideTagDone: "登録完了 · 次のステップ",
    guideReady: "チェックインガイドをご用意しました",
    guideChips: ["📍 アクセス", "🔑 入室方法", "📶 Wi-Fi", "🎬 動画"],
    guideBtnShort: "見る",
  },
  ko: {
    title: '숙박 등록',
    noticeTitle: '등록 안내',
    noticeBody: '중국 법률에 따라 호텔 이외의 장소에 숙박하는 외국인은 체크인 후 24시간 이내에 현지 공안 기관에 숙박 등록을 신고해야 할 법적 의무가 있습니다. 이는 향후 비자 신청의 중요한 기록이기도 합니다. 정보를 사실대로 기입해 주세요. 허위 신고, 기한 초과 또는 미신고 시 법에 따라 처벌될 수 있습니다.',
    noticeSource: '— 출처: 상하이시 공안국 외국인 숙박 등록 신고 시스템',
    agreeLabel: '내용을 읽고 동의합니다',
    continueBtn: '계속하기',
    platformLabel: '예약 플랫폼',
    bookingNoLabel: '예약 번호',
    bookingNoPlaceholder: '예약 확인 번호를 입력하세요',
    docNoLabel: '증명서 번호',
    docNoPlaceholder: '여권/통행증 번호를 입력해 주세요',
    errDocNo: '증명서 번호를 입력해 주세요',
    nameLabel: '이름 (증명서 기재대로)',
    surname: '성',
    givenName: '이름',
    middleName: '중간 이름 (선택)',
    surnamePlaceholder: '예: KIM',
    givenNamePlaceholder: '예: MINSU',
    middleNamePlaceholder: '선택 사항',
    nameHint: '증명서에 기재된 것과 동일하게 이름을 입력해 주세요.',
    dobLabel: '생년월일',
    dobDay: '일',
    dobMonth: '월',
    dobYear: '년',
    dobMonthPlaceholder: '월 선택',
    dobHint: '일 / 월 / 년 순서로 증명서 기재대로 입력해 주세요.',
    months: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    docTypeLabel: '증명서 유형',
    docPassport: '외국인 여권',
    docHkMo: '홍콩·마카오 주민 내지 왕래 통행증',
    docTaiwan: '대만 주민 대륙 왕래 통행증',
    passportLabel: '여권 사진면',
    permitLabel: '통행증 정보면 사진',
    handheldLabel: '여권을 든 본인 사진',
    handheldPermitLabel: '통행증을 든 본인 사진',
    registerAgain: '다른 투숙객 등록하기',
    registerAllTip: '투숙객 전원 개별 등록이 필요합니다',
    alreadyRegistered: '이 투숙객은 이미 이 예약에 등록되어 있습니다. 정보 수정이 필요하면 문의해 주세요.',
    stayLabel: '숙박 기간',
    checkinDate: '체크인 날짜',
    checkinTime: '체크인 시간',
    checkoutDate: '체크아웃 날짜',
    selectDate: '날짜 선택',
    selectTime: '시간 선택',
    errCheckinDate: '체크인 날짜를 선택해 주세요',
    errCheckinTime: '체크인 시간을 선택해 주세요',
    errCheckoutDate: '체크아웃 날짜를 선택해 주세요',
    errDateOrder: '체크아웃 날짜는 체크인 날짜 이후여야 합니다',
    sampleLabel: '예시',
    uploadBtn: '사진 업로드',
    privacyNote: '이 사진은 법률상 요구되는 민박 숙박 등록 신고에만 사용되며, 다른 용도로는 일절 사용되지 않습니다.',
    submitBtn: '등록 제출',
    successTitle: '등록이 완료되었습니다!',
    successDesc: '협조해 주셔서 감사합니다. 저희가 숙박 등록 신고를 진행하겠습니다. 상하이에서 즐거운 여행 되세요!',
    linkGuides: '무료 가이드', linkGuidesSub: '상하이 여행 가이드 / 무료',
    linkTransfer: '픽업 예약', linkTransferSub: '공항 픽업 / 정시',
    linkTickets: '티켓 & 체험', linkTicketsSub: '관광지 티켓 / 픽업',
    linkShop: '쇼핑하기', linkShopSub: '엄선한 선물 / 배송',
    errPlatform: '예약 플랫폼을 선택해 주세요',
    errBookingNo: '예약 번호를 입력해 주세요',
    errName: '성과 이름을 입력해 주세요',
    errDob: '올바른 생년월일을 입력해 주세요',
    errPassport: '여권 사진면을 업로드해 주세요',
    errHandheld: '여권을 든 사진을 업로드해 주세요',
    errUploadFail: '업로드에 실패했습니다. 다시 시도해 주세요',
    errImageOnly: '이미지 파일을 업로드해 주세요',
    docIdCard: "중국 주민신분증",
    idcardLabel: "신분증 (사진면)",
    handheldIdLabel: "신분증을 든 본인 사진",
    nameCnLabel: "중국어 이름",
    nameCnOptional: "중국어 이름 (통행증에 있는 경우)",
    nameCnPlaceholder: "예: 张三",
    idNoPlaceholder: "18자리 신분증 번호",
    ocrLoading: "증명서를 인식하는 중…",
    ocrDone: "사진에서 자동으로 입력했습니다. 아래 내용을 확인하고 틀린 부분은 수정해 주세요.",
    privacyNoteDoc: "이 사진은 법률상 요구되는 숙박 등록(증명서 정보 자동 인식 포함)에만 사용되며, 다른 용도로는 일절 사용되지 않습니다.",
    twPassportTip: "안내: 중국 대륙 숙박 등록 규정에 따라 대만 고객께서는 \"대만 주민 대륙 왕래 통행증(대포증)\"으로 등록해 주셔야 하며, 여권으로는 등록할 수 없습니다. 양해 부탁드립니다.",
    cnPassportTip: "안내: 중국 국적자는 주민신분증으로, 홍콩·마카오 주민은 \"회향증\"으로 등록해 주세요.",
    switchToTaiwan: "대포증으로 변경",
    switchToIdCard: "신분증으로 변경",
    switchToHkMo: "회향증으로 변경",
    twBlock: "여권 대신 대포증으로 등록해 주세요",
    errNameCn: "이름을 입력해 주세요",
    errIdNo: "신분증 번호를 확인해 주세요",
    guideTitle: "체크인 안내",
    guideSub: "주소, 오시는 길, Wi-Fi, 이용 안내",
    guideBtn: "체크인 안내 보기",
    guideTag: "예약하신 숙소",
    guideTagDone: "등록 완료 · 다음 단계",
    guideReady: "체크인 안내가 준비되었습니다",
    guideChips: ["📍 길찾기", "🔑 입실 방법", "📶 Wi-Fi", "🎬 영상"],
    guideBtnShort: "보기",
  },
  ru: {
    title: 'Регистрация проживания',
    noticeTitle: 'Уведомление о регистрации',
    noticeBody: 'Согласно законодательству Китая, иностранные граждане, проживающие не в гостиницах, обязаны зарегистрировать своё проживание в местном отделении общественной безопасности в течение 24 часов после заселения. Это ваша юридическая обязанность и важная запись для будущих визовых заявлений. Пожалуйста, указывайте достоверную информацию. Ложные сведения, просрочка или отсутствие регистрации могут повлечь ответственность по закону.',
    noticeSource: '— Источник: Управление общественной безопасности Шанхая, система регистрации проживания иностранных граждан',
    agreeLabel: 'Я прочитал(а) и согласен(на)',
    continueBtn: 'Продолжить',
    platformLabel: 'Платформа бронирования',
    bookingNoLabel: 'Номер бронирования',
    bookingNoPlaceholder: 'Введите номер подтверждения бронирования',
    docNoLabel: 'Номер документа',
    docNoPlaceholder: 'Введите номер паспорта/разрешения',
    errDocNo: 'Введите номер документа',
    nameLabel: 'Имя (как в документе)',
    surname: 'Фамилия',
    givenName: 'Имя',
    middleName: 'Отчество / среднее имя (необязательно)',
    surnamePlaceholder: 'напр. IVANOV',
    givenNamePlaceholder: 'напр. IVAN',
    middleNamePlaceholder: 'Необязательно',
    nameHint: 'Пожалуйста, введите имя точно так, как оно указано в документе.',
    dobLabel: 'Дата рождения',
    dobDay: 'День',
    dobMonth: 'Месяц',
    dobYear: 'Год',
    dobMonthPlaceholder: 'Выберите месяц',
    dobHint: 'День / Месяц / Год, как в документе.',
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    docTypeLabel: 'Тип документа',
    docPassport: 'Паспорт иностранного гражданина',
    docHkMo: 'Разрешение для жителей Гонконга/Макао',
    docTaiwan: 'Разрешение для жителей Тайваня',
    passportLabel: 'Страница паспорта с фото',
    permitLabel: 'Страница разрешения с фото',
    handheldLabel: 'Фото с паспортом в руках',
    handheldPermitLabel: 'Фото с разрешением в руках',
    registerAgain: 'Зарегистрировать ещё одного гостя',
    registerAllTip: 'Каждый гость обязан зарегистрироваться отдельно',
    alreadyRegistered: 'Этот гость уже зарегистрирован по данному бронированию. Для исправления данных свяжитесь с нами.',
    stayLabel: 'Даты проживания',
    checkinDate: 'Дата заезда',
    checkinTime: 'Время заезда',
    checkoutDate: 'Дата выезда',
    selectDate: 'Выберите дату',
    selectTime: 'Выберите время',
    errCheckinDate: 'Выберите дату заезда',
    errCheckinTime: 'Выберите время заезда',
    errCheckoutDate: 'Выберите дату выезда',
    errDateOrder: 'Дата выезда должна быть позже даты заезда',
    sampleLabel: 'Пример',
    uploadBtn: 'Загрузить фото',
    privacyNote: 'Фото используется только для обязательной по закону регистрации проживания и ни для каких других целей.',
    submitBtn: 'Отправить регистрацию',
    successTitle: 'Регистрация успешна!',
    successDesc: 'Спасибо! Мы подадим вашу регистрацию проживания в органы. Приятного пребывания в Шанхае!',
    linkGuides: 'Бесплатные гиды', linkGuidesSub: 'Путеводители по Шанхаю / Бесплатно',
    linkTransfer: 'Заказать трансфер', linkTransferSub: 'Трансфер из аэропорта / Вовремя',
    linkTickets: 'Билеты и впечатления', linkTicketsSub: 'Достопримечательности / Трансфер',
    linkShop: 'Магазин', linkShopSub: 'Подарки / Доставка',
    errPlatform: 'Выберите платформу бронирования',
    errBookingNo: 'Введите номер бронирования',
    errName: 'Введите фамилию и имя',
    errDob: 'Введите корректную дату рождения',
    errPassport: 'Загрузите страницу паспорта с фото',
    errHandheld: 'Загрузите фото с паспортом в руках',
    errUploadFail: 'Ошибка загрузки, попробуйте ещё раз',
    errImageOnly: 'Загрузите файл изображения',
    docIdCard: "Удостоверение личности гражданина КНР",
    idcardLabel: "Удостоверение личности (сторона с фото)",
    handheldIdLabel: "Фото с удостоверением личности в руках",
    nameCnLabel: "Имя на китайском",
    nameCnOptional: "Имя на китайском (если указано в разрешении)",
    nameCnPlaceholder: "напр. 张三",
    idNoPlaceholder: "18-значный номер",
    ocrLoading: "Распознаём документ…",
    ocrDone: "Данные заполнены по фото. Проверьте их ниже и исправьте, если что-то не так.",
    privacyNoteDoc: "Фото используется только для обязательной по закону регистрации проживания, включая автоматическое распознавание данных документа, и ни для каких других целей.",
    twPassportTip: "Обратите внимание: для регистрации проживания в материковом Китае жителям Тайваня нужно использовать разрешение для въезда на материк (台胞证). Паспорт для регистрации не подходит. Спасибо за понимание!",
    cnPassportTip: "Обратите внимание: граждане КНР регистрируются по удостоверению личности, жители Гонконга и Макао — по разрешению 回乡证.",
    switchToTaiwan: "Использовать 台胞证",
    switchToIdCard: "Использовать удостоверение",
    switchToHkMo: "Использовать 回乡证",
    twBlock: "Пожалуйста, зарегистрируйтесь по разрешению 台胞证 вместо паспорта",
    errNameCn: "Введите имя",
    errIdNo: "Проверьте номер удостоверения",
    guideTitle: "Ваш гид по заселению",
    guideSub: "Адрес, как добраться, Wi-Fi и правила",
    guideBtn: "Открыть гид по заселению",
    guideTag: "Ваше жильё",
    guideTagDone: "Регистрация завершена · Далее",
    guideReady: "Гид по заселению готов",
    guideChips: ["📍 Маршрут", "🔑 Вход", "📶 Wi-Fi", "🎬 Видео"],
    guideBtnShort: "Открыть",
  },
  es: {
    title: 'Registro de alojamiento',
    noticeTitle: 'Aviso de registro',
    noticeBody: 'Según la ley china, los extranjeros que se alojen en lugares distintos de hoteles deben registrar su estancia ante la oficina de seguridad pública local dentro de las 24 horas posteriores a su llegada. Es su obligación legal y un registro importante para futuras solicitudes de visado. Por favor, proporcione información veraz. Las declaraciones falsas, tardías o la falta de declaración pueden ser sancionadas por la ley.',
    noticeSource: '— Fuente: Oficina de Seguridad Pública de Shanghái, Sistema de Registro de Alojamiento para Personal Extranjero',
    agreeLabel: 'He leído y acepto',
    continueBtn: 'Continuar',
    platformLabel: 'Plataforma de reserva',
    bookingNoLabel: 'Número de reserva',
    bookingNoPlaceholder: 'Introduzca su número de confirmación',
    docNoLabel: 'Número de documento',
    docNoPlaceholder: 'Introduzca el número de su pasaporte/permiso',
    errDocNo: 'Introduzca el número de su documento',
    nameLabel: 'Nombre (como aparece en el documento)',
    surname: 'Apellido',
    givenName: 'Nombre',
    middleName: 'Segundo nombre (opcional)',
    surnamePlaceholder: 'ej. GARCÍA',
    givenNamePlaceholder: 'ej. CARLOS',
    middleNamePlaceholder: 'Opcional',
    nameHint: 'Introduzca su nombre exactamente como aparece en su documento.',
    dobLabel: 'Fecha de nacimiento',
    dobDay: 'Día',
    dobMonth: 'Mes',
    dobYear: 'Año',
    dobMonthPlaceholder: 'Seleccione el mes',
    dobHint: 'Día / Mes / Año, como en su documento.',
    months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    docTypeLabel: 'Tipo de documento',
    docPassport: 'Pasaporte (extranjeros)',
    docHkMo: 'Permiso de viaje para residentes de Hong Kong/Macao',
    docTaiwan: 'Permiso de viaje para residentes de Taiwán',
    passportLabel: 'Página de foto del pasaporte',
    permitLabel: 'Página de foto del permiso',
    handheldLabel: 'Foto sosteniendo su pasaporte',
    handheldPermitLabel: 'Foto sosteniendo su permiso',
    registerAgain: 'Registrar a otro huésped',
    registerAllTip: 'Cada huésped debe registrarse por separado',
    alreadyRegistered: 'Este huésped ya está registrado en esta reserva. Para corregir información, contáctenos.',
    stayLabel: 'Fechas de estancia',
    checkinDate: 'Fecha de entrada',
    checkinTime: 'Hora de entrada',
    checkoutDate: 'Fecha de salida',
    selectDate: 'Seleccione fecha',
    selectTime: 'Seleccione hora',
    errCheckinDate: 'Seleccione la fecha de entrada',
    errCheckinTime: 'Seleccione la hora de entrada',
    errCheckoutDate: 'Seleccione la fecha de salida',
    errDateOrder: 'La fecha de salida debe ser posterior a la de entrada',
    sampleLabel: 'Ejemplo',
    uploadBtn: 'Subir foto',
    privacyNote: 'Esta foto se usa únicamente para el registro de alojamiento exigido por la ley y para ningún otro fin.',
    submitBtn: 'Enviar registro',
    successTitle: '¡Registro exitoso!',
    successDesc: '¡Gracias! Presentaremos su registro de alojamiento ante las autoridades. ¡Disfrute su estancia en Shanghái!',
    linkGuides: 'Guías gratis', linkGuidesSub: 'Guías de viaje de Shanghai / Gratis',
    linkTransfer: 'Reservar traslado', linkTransferSub: 'Traslado al aeropuerto / Puntual',
    linkTickets: 'Entradas y experiencias', linkTicketsSub: 'Atracciones / Traslado',
    linkShop: 'Explorar tienda', linkShopSub: 'Regalos seleccionados / Entrega',
    errPlatform: 'Seleccione su plataforma de reserva',
    errBookingNo: 'Introduzca su número de reserva',
    errName: 'Introduzca su apellido y nombre',
    errDob: 'Introduzca una fecha de nacimiento válida',
    errPassport: 'Suba la página de foto de su pasaporte',
    errHandheld: 'Suba la foto sosteniendo su pasaporte',
    errUploadFail: 'Error al subir, inténtelo de nuevo',
    errImageOnly: 'Suba un archivo de imagen',
    docIdCard: "Documento de identidad chino",
    idcardLabel: "Documento de identidad (lado con foto)",
    handheldIdLabel: "Foto sosteniendo su documento de identidad",
    nameCnLabel: "Nombre en chino",
    nameCnOptional: "Nombre en chino (si figura en su permiso)",
    nameCnPlaceholder: "p. ej. 张三",
    idNoPlaceholder: "Número de 18 dígitos",
    ocrLoading: "Leyendo su documento…",
    ocrDone: "Datos rellenados a partir de su foto. Revíselos abajo y corrija lo que no esté bien.",
    privacyNoteDoc: "Esta foto se usa únicamente para el registro de alojamiento exigido por la ley, incluida la lectura automática de los datos del documento, y para ningún otro fin.",
    twPassportTip: "Aviso: para el registro de alojamiento en China continental, los huéspedes de Taiwán deben registrarse con el Permiso de Viaje al Continente para Residentes de Taiwán (台胞证). El pasaporte no sirve para este registro. ¡Gracias por su comprensión!",
    cnPassportTip: "Aviso: los ciudadanos chinos deben registrarse con su documento de identidad, y los residentes de Hong Kong / Macao con su permiso 回乡证.",
    switchToTaiwan: "Usar permiso de Taiwán",
    switchToIdCard: "Usar documento de identidad",
    switchToHkMo: "Usar permiso HK/Macao",
    twBlock: "Regístrese con el permiso de residentes de Taiwán en lugar del pasaporte",
    errNameCn: "Introduzca su nombre",
    errIdNo: "Revise su número de identidad",
    guideTitle: "Su guía de llegada",
    guideSub: "Dirección, cómo llegar, Wi-Fi y normas",
    guideBtn: "Ver guía de llegada",
    guideTag: "Tu alojamiento reservado",
    guideTagDone: "Registro completado · Siguiente paso",
    guideReady: "Tu guía de llegada está lista",
    guideChips: ["📍 Cómo llegar", "🔑 Acceso", "📶 Wi-Fi", "🎬 Vídeo"],
    guideBtnShort: "Ver",
  },
}

const L = computed(() => DICT[lang.value])

const platforms = [
  { value: 'booking', label: 'Booking.com' },
  { value: 'trip', label: 'Trip.com' },
  { value: 'agoda', label: 'Agoda' },
  { value: 'expedia', label: 'Expedia' },
]

// 专属登记链接 ?h=<房源ID>&n=<房源名>（后台「入住指南」页的"登记链接"按钮生成）：
// 登记页顶部和成功页显示这套房的入住指南（本站 /stay/<房源ID>），登记时一并记下房源
const homestay = reactive((() => {
  const q = new URLSearchParams(window.location.search)
  const id = (q.get('h') || '').trim()
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return { id: '', name: '', code: '' }
  return { id, name: (q.get('n') || '').trim().slice(0, 100), code: '' }
})())
// 短链接 /hongqiang（房名拼音），旧的 /c/hongqiang、/c/K7M3P 也可以：向后台换成房源 ID 和房名（旧的 ?h=&n= 链接照常可用）
const shortCode = (() => {
  const m = window.location.pathname.match(/^\/(?:c\/)?([A-Za-z0-9-]{2,40})\/?$/)
  return m && m[1].toLowerCase() !== 'checkin' ? m[1] : ''
})()
if (shortCode) {
  getStayLink(shortCode).then(res => {
    const d = res?.data
    if (d?.homestay_id) Object.assign(homestay, { id: d.homestay_id, name: d.homestay_name || '', code: d.slug || d.code || shortCode })
  }).catch(() => {})
}
// 指南链接带上客人在登记页选的语言（指南支持的才带）
const GUIDE_LANGS = ['zh', 'en', 'ko', 'ru']
const guideUrl = computed(() => {
  if (!homestay.id) return ''
  const q = GUIDE_LANGS.includes(lang.value) ? `?lang=${lang.value}` : ''
  return homestay.code ? `/g/${homestay.code}${q}` : `/stay/${encodeURIComponent(homestay.id)}${q}`
})

// 从其它页面返回时恢复"登记成功"状态（跳转是整页导航，组件状态会丢失）
const CHECKIN_DONE_KEY = 'checkin_done'
const CHECKIN_LANG_KEY = 'checkin_lang'
const wasDone = sessionStorage.getItem(CHECKIN_DONE_KEY) === '1'
if (wasDone && sessionStorage.getItem(CHECKIN_LANG_KEY)) {
  lang.value = sessionStorage.getItem(CHECKIN_LANG_KEY)
}
// 从入住指南点"立即登记"进来时带 ?lang=，直接用客人在指南里选的语言
else {
  const urlLang = new URLSearchParams(window.location.search).get('lang')
  if (langs.some(l => l.value === urlLang)) lang.value = urlLang
}

const showNotice = ref(!wasDone)
const agreed = ref(wasDone)
const submitted = ref(wasDone)
const submitting = ref(false)
const passportSampleMissing = ref(false)
const handheldSampleMissing = ref(false)

const dob = reactive({ day: '', month: '', year: '' })

function buildDob() {
  const d = parseInt(dob.day, 10)
  const m = parseInt(dob.month, 10)
  const y = parseInt(dob.year, 10)
  if (!d || !m || !y || String(dob.year).length !== 4) return null
  if (y < 1900 || y > new Date().getFullYear()) return null
  const date = new Date(y, m - 1, d)
  // 校验是真实日期（如 2月31日 会被 Date 自动进位，这里要拒绝）
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  if (date > new Date()) return null
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const form = reactive({
  platform: '',
  booking_no: '',
  document_type: 'passport',
  document_no: '',
  surname: '',
  given_name: '',
  middle_name: '',
  name_cn: '',
  date_of_birth: '',
  passport_image: '',
  handheld_image: '',
  checkin_date: '',
  checkin_time: '',
  checkout_date: '',
})

// 入住时间选项（整点）：当天 12:00~23:00，以及次日 00:00~11:00 标记 (+1)
// 值和显示一致，"(+1)" 表示次日到达，后台据此判断实际入住日
const checkinTimeOptions = (() => {
  const opts = []
  for (let h = 12; h <= 23; h++) {
    opts.push(`${String(h).padStart(2, '0')}:00`)
  }
  for (let h = 0; h <= 11; h++) {
    opts.push(`${String(h).padStart(2, '0')}:00 (+1)`)
  }
  return opts
})()

// ===== 入住/离开日期日历选择 =====
const showCalendar = ref(false)
// 用 ref：离开日期日历的最早可选日要随"正在选入住/离开"重新计算
const calTarget = ref('in')

function fmtDate(d) {
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const calMinDate = computed(() => {
  if (calTarget.value === 'out' && form.checkin_date) {
    const d = new Date(form.checkin_date)
    d.setDate(d.getDate() + 1)
    return d
  }
  // 入住日期：允许最近60天内（登记通常在入住后24小时内进行）
  const d = new Date()
  d.setDate(d.getDate() - 60)
  return d
})

const calMaxDate = computed(() => {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d
})

function openCalendar(target) {
  calTarget.value = target
  showCalendar.value = true
}

function onCalendarConfirm(date) {
  const val = fmtDate(date)
  if (calTarget.value === 'in') {
    form.checkin_date = val
    // 入住日期改晚于原离开日期时，清空离开日期
    if (form.checkout_date && form.checkout_date <= val) {
      form.checkout_date = ''
    }
  } else {
    form.checkout_date = val
  }
  showCalendar.value = false
}

// 证件样本图：护照 / 港澳通行证 / 台湾通行证 各一张（手持样本不随类型变化）
const DOC_SAMPLES = {
  passport: '/checkin/passport-sample.png',
  hkmo: '/checkin/hkmo-permit-sample.png',
  taiwan: '/checkin/taiwan-permit-sample.png',
  idcard: '/checkin/idcard-sample.svg',
}
const docTypes = [
  { value: 'passport', icon: '🛂', labelKey: 'docPassport' },
  { value: 'hkmo', icon: '🇭🇰', labelKey: 'docHkMo' },
  { value: 'taiwan', icon: '🎫', labelKey: 'docTaiwan' },
  { value: 'idcard', icon: '🪪', labelKey: 'docIdCard' },
]
const isIdCard = computed(() => form.document_type === 'idcard')
// 身份证必填中文姓名；回乡证/台胞证上也印有中文姓名（选填）
const hasChineseName = computed(() => form.document_type !== 'passport')
const docSampleSrc = computed(() => DOC_SAMPLES[form.document_type] || DOC_SAMPLES.passport)
const docPhotoLabel = computed(() => {
  if (form.document_type === 'passport') return L.value.passportLabel
  if (isIdCard.value) return L.value.idcardLabel
  return L.value.permitLabel
})
const handheldPhotoLabel = computed(() => {
  if (form.document_type === 'passport') return L.value.handheldLabel
  if (isIdCard.value) return L.value.handheldIdLabel
  return L.value.handheldPermitLabel
})

// ===== 证件自动识别（腾讯云 OCR，后端在上传证件照时顺带识别） =====
// ocrState: '' 未识别或识别不到（客人照常手填，不显示提示）/ loading / done
const ocrState = ref('')
const ocrCountry = ref('')  // 护照签发国/国籍（ISO 三位码），用于台湾护照等提醒
const ocrFilled = reactive({ document_no: false, name_cn: false, surname: false, given_name: false, dob: false })
let ocrSeq = 0  // 连续上传时只采用最后一次的识别结果

function resetOcr(clearFilledValues) {
  ocrSeq++
  ocrState.value = ''
  ocrCountry.value = ''
  if (clearFilledValues) {
    // 只清空识别填入的字段，客人自己输入的保留
    if (ocrFilled.document_no) form.document_no = ''
    if (ocrFilled.name_cn) form.name_cn = ''
    if (ocrFilled.surname) form.surname = ''
    if (ocrFilled.given_name) form.given_name = ''
    if (ocrFilled.dob) { dob.day = ''; dob.month = ''; dob.year = '' }
  }
  Object.keys(ocrFilled).forEach(k => { ocrFilled[k] = false })
}

function applyOcr(r) {
  const set = (field, value) => {
    if (!value) return
    form[field] = value
    ocrFilled[field] = true
  }
  set('document_no', r.document_no)
  if (form.document_type !== 'passport') set('name_cn', r.name_cn)
  if (form.document_type !== 'idcard') {
    set('surname', r.surname)
    set('given_name', r.given_name)
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r.date_of_birth || '')
    if (m) {
      dob.year = m[1]; dob.month = m[2]; dob.day = String(parseInt(m[3], 10))
      ocrFilled.dob = true
    }
  }
  ocrCountry.value = (r.issuing_country || r.nationality || '').toUpperCase()
}

// 选错证件时的温和提醒：台湾护照 → 台胞证（不能提交）；中国护照 → 身份证/回乡证（仅提醒）
const isTaiwanPassport = computed(() => form.document_type === 'passport' && ocrCountry.value === 'TWN')
const docTip = computed(() => {
  if (form.document_type !== 'passport') return null
  if (ocrCountry.value === 'TWN') {
    return { text: L.value.twPassportTip, buttons: [{ to: 'taiwan', label: L.value.switchToTaiwan }] }
  }
  if (ocrCountry.value === 'CHN') {
    return {
      text: L.value.cnPassportTip,
      buttons: [{ to: 'idcard', label: L.value.switchToIdCard }, { to: 'hkmo', label: L.value.switchToHkMo }],
    }
  }
  return null
})

// 切换证件类型：已上传的证件照和手持照对应旧证件，需要重新上传
function selectDocType(value) {
  if (form.document_type === value) return
  form.document_type = value
  form.passport_image = ''
  form.handheld_image = ''
  passportPreview.value = ''
  handheldPreview.value = ''
  passportSampleMissing.value = false
  if (value === 'passport') form.name_cn = ''
  if (value !== 'passport') form.middle_name = ''
  resetOcr(true)
}

// 18 位居民身份证号校验（含校验位），合法返回出生日期 YYYY-MM-DD
function idCardBirth(no) {
  const s = (no || '').toUpperCase()
  if (!/^\d{17}[\dX]$/.test(s)) return null
  const w = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
  let sum = 0
  for (let i = 0; i < 17; i++) sum += Number(s[i]) * w[i]
  if ('10X98765432'[sum % 11] !== s[17]) return null
  const y = +s.slice(6, 10), m = +s.slice(10, 12), d = +s.slice(12, 14)
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d || dt > new Date() || y < 1900) return null
  return `${s.slice(6, 10)}-${s.slice(10, 12)}-${s.slice(12, 14)}`
}

function registerAnother() {
  // 保留预订平台和单号（通常同一订单多人登记），清空个人信息
  form.document_no = ''
  form.surname = ''
  form.given_name = ''
  form.middle_name = ''
  form.name_cn = ''
  form.date_of_birth = ''
  form.passport_image = ''
  form.handheld_image = ''
  dob.day = ''
  dob.month = ''
  dob.year = ''
  passportPreview.value = ''
  handheldPreview.value = ''
  resetOcr(false)
  submitted.value = false
  sessionStorage.removeItem(CHECKIN_DONE_KEY)
  window.scrollTo({ top: 0 })
}

const passportPreview = ref('')
const handheldPreview = ref('')
const uploading = reactive({ passport: false, handheld: false })

const fileInput = ref(null)
const docPhotoCard = ref(null)
let pickTarget = 'passport'

function pickFile(target) {
  pickTarget = target
  fileInput.value?.click()
}

// 前端预压缩：缩到 1600px 并转成 JPEG。
// 好处：1) 上传体积从几MB降到几百KB，慢网络（酒店WiFi/漫游）不再超时；
//       2) HEIC 等格式经 canvas 重编码后统一变成 JPEG，兼容性问题在客户端就解决。
// 任何一步失败都回退用原文件上传（服务端也有 HEIC 转换兜底）。
async function compressForUpload(file) {
  try {
    let bitmap
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      bitmap = await createImageBitmap(file)
    }
    const maxDim = 1600
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (blob && blob.size > 0) {
      const base = (file.name || 'photo').replace(/\.\w+$/, '')
      return new File([blob], `${base}.jpg`, { type: 'image/jpeg' })
    }
  } catch {}
  return file
}

async function onFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  // 部分来源（如"文件"App）的图片 type 可能为空，只拦截明确的非图片类型
  if (file.type && !file.type.startsWith('image/')) {
    showToast(L.value.errImageOnly)
    return
  }
  const target = pickTarget
  const previewUrl = URL.createObjectURL(file)
  if (target === 'passport') passportPreview.value = previewUrl
  else handheldPreview.value = previewUrl

  uploading[target] = true
  const isDoc = target === 'passport'
  let seq = 0
  if (isDoc) {
    resetOcr(true)
    seq = ocrSeq
    ocrState.value = 'loading'
  }
  try {
    const uploadFile = await compressForUpload(file)
    const res = await uploadGuestDoc(uploadFile, isDoc ? form.document_type : undefined)
    const key = res.data?.key
    if (!key) throw new Error('no key')
    if (isDoc) form.passport_image = key
    else form.handheld_image = key
    if (isDoc && seq === ocrSeq) {
      // 识别不到（未开启、额度用完或照片不清）时不打扰客人，静默回到手动填写
      if (res.data?.ocr) { applyOcr(res.data.ocr); ocrState.value = 'done' }
      else ocrState.value = ''
    }
  } catch (err) {
    if (isDoc && seq === ocrSeq) ocrState.value = ''
    // 优先显示服务器返回的具体原因（如格式不支持），比笼统的"上传失败"更能帮客户解决问题
    const serverMsg = err?.message && err.message !== 'no key' && err.message !== 'Network error' ? err.message : ''
    showToast({ message: serverMsg || L.value.errUploadFail, duration: serverMsg ? 6000 : 3000 })
    if (target === 'passport') { passportPreview.value = ''; form.passport_image = '' }
    else { handheldPreview.value = ''; form.handheld_image = '' }
  } finally {
    uploading[target] = false
  }
}

function goAfterSuccess(path) {
  // 把全站语言同步为登记页所选语言（全站已支持 en/zh/ja/ko/ru/es）
  localStorage.setItem('lang', lang.value)
  // 普通跳转保留历史记录：浏览器返回时回到登记成功页（成功状态由 sessionStorage 恢复）
  window.location.href = path
}

async function onSubmit() {
  if (!form.platform) return showToast(L.value.errPlatform)
  // 清洗单号：Booking.com 确认号复制过来带小数点（如 6231.516.538），统一去掉点和空格
  form.booking_no = (form.booking_no || '').replace(/[.\s]+/g, '')
  if (!form.booking_no) return showToast(L.value.errBookingNo)
  const isPassport = form.document_type === 'passport'
  if (!form.passport_image) return showToast(isPassport ? L.value.errPassport : `${L.value.uploadBtn}: ${docPhotoLabel.value}`)
  if (!form.handheld_image) return showToast(isPassport ? L.value.errHandheld : `${L.value.uploadBtn}: ${handheldPhotoLabel.value}`)
  if (isTaiwanPassport.value) {
    docPhotoCard.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return showToast({ message: L.value.twBlock, duration: 4000 })
  }
  form.document_no = (form.document_no || '').replace(/\s+/g, '').toUpperCase()
  if (!form.document_no) return showToast(L.value.errDocNo)
  if (isIdCard.value) {
    if (!form.name_cn) return showToast(L.value.errNameCn)
    form.date_of_birth = idCardBirth(form.document_no)
    if (!form.date_of_birth) return showToast(L.value.errIdNo)
  } else {
    if (!form.surname || !form.given_name) return showToast(L.value.errName)
    form.date_of_birth = buildDob()
    if (!form.date_of_birth) return showToast(L.value.errDob)
  }
  if (!form.checkin_date) return showToast(L.value.errCheckinDate)
  if (!form.checkin_time) return showToast(L.value.errCheckinTime)
  if (!form.checkout_date) return showToast(L.value.errCheckoutDate)
  if (form.checkout_date <= form.checkin_date) return showToast(L.value.errDateOrder)
  if (uploading.passport || uploading.handheld) return

  submitting.value = true
  try {
    const res = await submitGuestRegistration({
      platform: form.platform,
      booking_no: form.booking_no,
      document_type: form.document_type,
      document_no: form.document_no,
      surname: form.surname,
      given_name: form.given_name,
      middle_name: form.middle_name || undefined,
      name_cn: form.name_cn || undefined,
      homestay_id: homestay.id || undefined,
      homestay_name: homestay.name || undefined,
      date_of_birth: form.date_of_birth,
      passport_image: form.passport_image,
      handheld_image: form.handheld_image,
      checkin_date: form.checkin_date,
      checkin_time: form.checkin_time,
      checkout_date: form.checkout_date,
      lang: lang.value,
    })
    if (res.data?.duplicate) {
      // 同一证件号在该订单里已登记过：不产生重复记录，仍进入成功页并提示
      showToast({ message: L.value.alreadyRegistered, duration: 5000 })
    }
    submitted.value = true
    sessionStorage.setItem(CHECKIN_DONE_KEY, '1')
    sessionStorage.setItem(CHECKIN_LANG_KEY, lang.value)
    window.scrollTo({ top: 0 })
  } catch (err) {
    showToast(err.message || L.value.errUploadFail)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.checkin-page {
  min-height: 100vh;
  background: var(--bg, #faf6ef);
  padding-bottom: 40px;
}

.lang-bar {
  display: flex;
  gap: 8px;
  padding: 12px 16px 4px;
  justify-content: center;
  flex-wrap: wrap;
}

.lang-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(200, 169, 126, 0.4);
  background: #fff;
  color: #4a3728;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.lang-chip.active {
  color: #fff;
  border-color: var(--accent, #c8a97e);
  background: linear-gradient(135deg, #c69a62, #ae7b43);
}

.notice-popup {
  width: 88%;
  max-width: 480px;
}

.notice-box {
  padding: 20px;
}

.notice-langs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 14px;
}

.lang-chip--sm {
  padding: 4px 10px;
  font-size: 12px;
}

.notice-title {
  text-align: center;
  font-size: 19px;
  font-weight: 700;
  color: var(--text, #3b2b1f);
  margin: 0 0 16px;
}

.notice-body {
  background: #f7f3ec;
  border-radius: 10px;
  padding: 14px;
  font-size: 13.5px;
  line-height: 1.8;
  color: #4a3f34;
  max-height: 45vh;
  overflow-y: auto;
}

.notice-source {
  margin-top: 12px;
  font-size: 12px;
  color: #8d7b67;
  font-style: italic;
  text-align: right;
}

.notice-agree {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0;
  font-size: 14px;
  color: var(--text, #3b2b1f);
  cursor: pointer;
}

.notice-btn {
  width: 100%;
  padding: 12px 0;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #c69a62, #ae7b43);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.notice-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.form-body {
  padding: 12px 16px;
  max-width: 640px;
  margin: 0 auto;
}

.card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 14px;
}

.card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text, #3b2b1f);
  margin-bottom: 12px;
}

.required { color: #e15b5b; }

.platform-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.platform-btn {
  padding: 12px 0;
  border-radius: 10px;
  border: 1.5px solid #e8e0d3;
  background: #fdfbf7;
  color: #4a3728;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.platform-btn.active {
  border-color: var(--accent, #c8a97e);
  background: #fdf3e3;
  color: #8a5a23;
}

/* 入住指南卡片：表单顶部和登记成功页都用这一张，一行紧凑排版，右侧按钮吸引点击 */
.stay-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 10px 10px 12px;
  margin: 0 0 12px;
  border-radius: 14px;
  background: linear-gradient(135deg, #c69a62 0%, #ae7b43 100%);
  color: #fff;
  text-decoration: none;
  box-shadow: 0 6px 14px rgba(148, 99, 47, 0.25);
  overflow: hidden;
}
/* 缓慢划过的一道光 */
.stay-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: -60%;
  width: 40%;
  height: 100%;
  background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.25), transparent);
  transform: skewX(-20deg);
  animation: stay-shine 3.6s ease-in-out infinite;
  pointer-events: none;
}
@keyframes stay-shine { 0%, 55% { left: -60%; } 100% { left: 130%; } }
.stay-card--done { margin: 16px auto 6px; max-width: 440px; text-align: left; }
.stay-card-icon { font-size: 24px; flex-shrink: 0; }
.stay-card-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.stay-card-tag { font-size: 11px; font-weight: 600; letter-spacing: 0.3px; color: #fbe6c4; }
.stay-card-title { font-size: 14px; font-weight: 700; line-height: 1.3; }
.stay-card-tag, .stay-card-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stay-card-chips { font-size: 11px; opacity: 0.9; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stay-card-btn {
  flex-shrink: 0;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 700;
  color: #8a5a23;
  background: #fff;
  border-radius: 999px;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}
.stay-card-arrow { display: inline-block; animation: stay-nudge 1.4s ease-in-out infinite; }
@keyframes stay-nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(3px); } }
@media (prefers-reduced-motion: reduce) {
  .stay-card::after, .stay-card-arrow { animation: none; }
}

.doc-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.doc-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 10px;
  border: 1.5px solid #e8e0d3;
  background: #fdfbf7;
  color: #4a3728;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
}
.doc-btn.active {
  border-color: var(--accent, #c8a97e);
  background: #fdf3e3;
  color: #8a5a23;
}
.doc-icon { font-size: 20px; flex-shrink: 0; }

.ocr-banner {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.5;
}
.ocr-loading { background: #fdf3e3; color: #8a5a23; }
.ocr-done { background: #eef6ee; color: #3d7a3d; }

.doc-tip {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fff8e8;
  border: 1px solid #f0dcae;
  color: #6b4e1f;
  font-size: 13px;
  line-height: 1.6;
}
.doc-tip p { margin: 0; }
.doc-tip-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.doc-tip-btn {
  padding: 7px 14px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, #c69a62, #ae7b43);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.text-input.ocr-filled {
  border-color: #9cc79c;
  background: #f6fbf6;
}

.text-input {
  width: 100%;
  padding: 11px 12px;
  border-radius: 10px;
  border: 1.5px solid #e8e0d3;
  background: #fdfbf7;
  font-size: 14px;
  color: var(--text, #3b2b1f);
  box-sizing: border-box;
}
.text-input:focus {
  outline: none;
  border-color: var(--accent, #c8a97e);
}

.name-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.field-label {
  display: block;
  font-size: 13px;
  color: #7d6e5c;
  margin-bottom: 5px;
  font-weight: 600;
}

.field-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #9b8d7b;
}

.dob-row {
  display: flex;
  gap: 10px;
}

.dob-field {
  flex: 1;
}

.dob-field--month {
  flex: 1.6;
}

.dob-input {
  text-align: center;
}

.dob-select {
  appearance: auto;
  -webkit-appearance: auto;
  height: 42px;
}

.stay-row {
  display: flex;
  gap: 10px;
}

.stay-row .field {
  flex: 1;
}

/* 入住时间选择器平滑出现 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.25s ease;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.date-display {
  cursor: pointer;
  user-select: none;
}

.date-display.empty {
  color: #b0a494;
}

.upload-row {
  display: flex;
  gap: 12px;
}

.sample-box {
  flex: 1;
  border: 1.5px dashed #d8cdbd;
  border-radius: 10px;
  overflow: hidden;
  position: relative;
  min-height: 110px;
  background: #fdfbf7;
}

.sample-img {
  width: 100%;
  height: 110px;
  object-fit: contain;
  display: block;
}

.sample-fallback {
  height: 110px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  color: #b9a689;
  text-align: center;
  line-height: 1.4;
}
.sample-fallback br + * { font-size: 12px; }

.sample-caption {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 1px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 11px;
}

.upload-box {
  flex: 1;
  min-height: 110px;
  border: 1.5px dashed var(--accent, #c8a97e);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  background: #fdf6ea;
  position: relative;
  overflow: hidden;
}

.upload-plus {
  font-size: 26px;
  color: var(--accent, #c8a97e);
  line-height: 1;
}

.upload-text {
  font-size: 12px;
  color: #8a6f4d;
  font-weight: 600;
}

.upload-preview {
  width: 100%;
  height: 110px;
  object-fit: cover;
  display: block;
}

.upload-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}

.privacy-note {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: #2e7d32;
  background: #eef7ee;
  border-radius: 8px;
  padding: 8px 10px;
}

.submit-btn {
  width: 100%;
  padding: 14px 0;
  margin-top: 6px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #c69a62, #ae7b43);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.submit-btn:disabled {
  opacity: 0.6;
}

.success-box {
  padding: 48px 20px;
  text-align: center;
  max-width: 560px;
  margin: 0 auto;
}

.success-icon { font-size: 56px; }

.success-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text, #3b2b1f);
  margin: 14px 0 8px;
}

.success-desc {
  font-size: 14px;
  color: var(--text-secondary, #8d7b67);
  line-height: 1.7;
  margin: 0 0 28px;
}

.register-again-box {
  margin-bottom: 28px;
}
.register-again-tip {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: #b5732a;
}
.register-again-btn {
  display: block;
  width: 100%;
  padding: 18px 28px;
  border: 2px dashed var(--accent, #c8a97e);
  border-radius: 16px;
  background: #fdf6ea;
  color: #8a5a23;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}
.register-again-btn:active {
  transform: scale(0.98);
}

.success-links {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.success-link {
  padding: 14px 18px;
  border-radius: 999px;
  border: 1.5px solid rgba(200, 169, 126, 0.5);
  background: #fff;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: all 0.2s;
}
.success-link:active { transform: scale(0.98); }

.success-link.primary {
  background: linear-gradient(135deg, #c69a62, #ae7b43);
  border-color: transparent;
}
.success-link.primary .link-title,
.success-link.primary .link-sub { color: #fff; }

.link-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text, #3b2b1f);
}

.link-sub {
  font-size: 12px;
  color: var(--text-secondary, #8d7b67);
}

@media (min-width: 600px) {
  .name-grid { flex-direction: row; }
  .name-grid .field { flex: 1; }
  .platform-grid { grid-template-columns: repeat(4, 1fr); }
}
</style>
