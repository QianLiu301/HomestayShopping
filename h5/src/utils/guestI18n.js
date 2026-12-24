/**
 * 入住指南（客人端）的六种语言，照搬小程序 homestay-miniprogram/utils/guestI18n.js，
 * 文字改动时两边一起改。registerNow 等几条是网站专用。
 */

export const GUEST_LANGUAGES = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
  { code: 'ru', label: 'Русский' },
  { code: 'ko', label: '한국어' }
]

// 每一行依次为：中文、English、Français、العربية、Русский、한국어
const TEXTS = {
  registerNow: ['立即登记', 'Register Now', "S'enregistrer maintenant", 'سجّل الآن', 'Зарегистрироваться', '지금 등록하기'],
  saveVideoWeb: ['打开原视频', 'Open Video', 'Ouvrir la vidéo', 'فتح الفيديو', 'Открыть видео', '영상 열기'],
  linkCopied: ['链接已复制', 'Link copied', 'Lien copié', 'تم نسخ الرابط', 'Ссылка скопирована', '링크가 복사되었습니다'],
  chooseMap: ['选择地图', 'Choose a map', 'Choisir une carte', 'اختر الخريطة', 'Выберите карту', '지도 선택'],
  loadFailed: ['加载失败，请稍后刷新重试', 'Failed to load. Please refresh and try again.', 'Échec du chargement. Veuillez actualiser la page.', 'فشل التحميل. يرجى تحديث الصفحة.', 'Не удалось загрузить. Обновите страницу.', '불러오지 못했습니다. 새로고침해 주세요.'],
  welcome: ['欢迎入住 {name}', 'Welcome to {name}', 'Bienvenue à {name}', 'مرحبًا بكم في {name}', 'Добро пожаловать в {name}', '{name}에 오신 것을 환영합니다'],
  checkinGuide: ['入住指引', 'Check-in Guide', "Guide d'arrivée", 'دليل تسجيل الوصول', 'Инструкция по заселению', '체크인 안내'],
  address: ['民宿地址', 'Address', 'Adresse', 'العنوان', 'Адрес', '주소'],
  navigate: ['点击导航', 'Navigate', 'Itinéraire', 'الاتجاهات', 'Маршрут', '길찾기'],
  copyAddress: ['复制地址', 'Copy Address', "Copier l'adresse", 'نسخ العنوان', 'Копировать адрес', '주소 복사'],
  addressZh: ['', 'Address in Chinese (for taxi drivers)', 'Adresse en chinois (à montrer au chauffeur de taxi)', 'العنوان بالصينية (لعرضه على سائق التاكسي)', 'Адрес на китайском (для таксиста)', '중국어 주소 (택시 기사용)'],
  afterArrival: ['到达后', 'After Arrival', 'À votre arrivée', 'بعد الوصول', 'По прибытии', '도착 후'],
  contactUs: ['客服电话', 'Contact Us', 'Nous contacter', 'اتصل بنا', 'Связаться с нами', '고객센터'],
  serviceGuisu: ['归宿客服', 'Guisu Service', 'Service Guisu', 'خدمة Guisu', 'Служба Guisu', 'Guisu 고객센터'],
  serviceZh: ['中文客服', 'Chinese Service', 'Service en chinois', 'الخدمة بالصينية', 'Поддержка на китайском', '중국어 상담'],
  serviceEn: ['英文客服', 'English Service', 'Service en anglais', 'الخدمة بالإنجليزية', 'Поддержка на английском', '영어 상담'],
  serviceNight: ['夜间服务', 'Night Service', 'Service de nuit', 'الخدمة الليلية', 'Ночная служба', '야간 상담'],
  serviceLanguages: ['', '', 'Assistance téléphonique en chinois et en anglais uniquement', 'الدعم الهاتفي متاح بالصينية والإنجليزية فقط', 'Поддержка по телефону только на китайском и английском языках', '전화 상담은 중국어와 영어로만 가능합니다'],
  notes: ['温馨提示', 'Notes', 'À savoir', 'ملاحظات', 'Важная информация', '안내 사항'],
  doorSection: ['门锁密码', 'Door Password', "Code d'accès", 'رمز الباب', 'Код от двери', '도어록 비밀번호'],
  doorPassword: ['门锁密码', 'Door Password', 'Code de la porte', 'رمز الباب', 'Код от двери', '도어록 비밀번호'],
  roomPassword: ['房间密码', 'Room Password', 'Code de la chambre', 'رمز الغرفة', 'Код от комнаты', '객실 비밀번호'],
  registerLabel: ['宾客登记须知', 'Guest Registration Notice', 'Enregistrement des voyageurs', 'إشعار تسجيل النزلاء', 'Регистрация гостей', '투숙객 등록 안내'],
  registerLaw: ['根据中国法律，住客必须办理入住登记。', 'Under Chinese law, guest registration is mandatory.', "La loi chinoise impose l'enregistrement de tous les voyageurs.", 'بموجب القانون الصيني، تسجيل النزلاء إلزامي.', 'По законам Китая регистрация гостей обязательна.', '중국 법률에 따라 투숙객 등록은 의무입니다.'],
  registerWithout: ['未完成登记：', 'Without registration:', 'Sans enregistrement :', 'بدون التسجيل:', 'Без регистрации:', '등록하지 않으면:'],
  registerNoCode: ['无法获取房间密码', 'You will not receive the room password', 'Vous ne recevrez pas le code de la chambre', 'لن تحصل على رمز الغرفة', 'Вы не получите код от комнаты', '객실 비밀번호를 받을 수 없습니다'],
  registerNoEntry: ['无法入住', 'You will not be able to enter the property', 'Vous ne pourrez pas entrer dans le logement', 'لن تتمكن من دخول السكن', 'Вы не сможете войти в жильё', '숙소에 입실할 수 없습니다'],
  registerHere: ['请在此处完成登记：', 'Please register here:', 'Enregistrez-vous ici :', 'يرجى التسجيل هنا:', 'Зарегистрируйтесь здесь:', '여기에서 등록해 주세요:'],
  copyRegisterLink: ['复制登记链接', 'Copy Registration Link', 'Copier le lien', 'نسخ رابط التسجيل', 'Скопировать ссылку', '등록 링크 복사'],
  registerCopied: ['链接已复制', 'Link Copied', 'Lien copié', 'تم نسخ الرابط', 'Ссылка скопирована', '링크가 복사되었습니다'],
  registerHint: ['请打开手机浏览器，粘贴链接完成登记', 'Open your phone browser and paste the link to register', 'Ouvrez le navigateur de votre téléphone et collez le lien pour vous enregistrer', 'افتح متصفح الهاتف والصق الرابط لإكمال التسجيل', 'Откройте браузер на телефоне и вставьте ссылку, чтобы зарегистрироваться', '휴대폰 브라우저를 열고 링크를 붙여넣어 등록해 주세요'],
  // 弹窗按钮最多 4 个字符
  ok: ['知道了', 'OK', 'OK', 'نعم', 'OK', '확인'],
  copy: ['复制', 'Copy', 'Copier', 'نسخ', 'Копировать', '복사'],
  copied: ['已复制', 'Copied', 'Copié', 'تم النسخ', 'Скопировано', '복사됨'],
  checkTime: ['入住/退房时间', 'Check-in/out Time', "Heures d'arrivée et de départ", 'مواعيد الوصول والمغادرة', 'Время заезда и выезда', '체크인/체크아웃 시간'],
  checkIn: ['入住时间', 'Check-in', 'Arrivée', 'تسجيل الوصول', 'Заезд', '체크인'],
  checkOut: ['退房时间', 'Check-out', 'Départ', 'تسجيل المغادرة', 'Выезд', '체크아웃'],
  wifi: ['WiFi 连接', 'WiFi Connection', 'Connexion WiFi', 'الاتصال بشبكة WiFi', 'Подключение к WiFi', 'WiFi 연결'],
  wifiName: ['名称', 'Name', 'Réseau', 'اسم الشبكة', 'Сеть', '이름'],
  wifiPassword: ['密码', 'Password', 'Mot de passe', 'كلمة المرور', 'Пароль', '비밀번호'],
  video: ['视频指引', 'Video Guide', 'Guide vidéo', 'دليل بالفيديو', 'Видеоинструкция', '영상 안내'],
  watchVideo: ['请观看入住导航视频', 'Watch this check-in navigation video', "Regardez cette vidéo pour trouver le logement", 'شاهد هذا الفيديو لمعرفة طريق الوصول', 'Посмотрите видео о том, как добраться', '체크인 길 안내 영상을 확인하세요'],
  saveVideo: ['保存视频', 'Save Video', 'Enregistrer la vidéo', 'حفظ الفيديو', 'Сохранить видео', '영상 저장'],
  images: ['图片指引', 'Photo Guide', 'Guide en photos', 'دليل بالصور', 'Фотоинструкция', '사진 안내'],
  textGuide: ['文本指引', 'Text Guide', 'Instructions écrites', 'إرشادات مكتوبة', 'Текстовая инструкция', '글 안내'],
  interiorVideo: ['房源内部视频', 'Interior Video', "Vidéo de l'intérieur", 'فيديو من الداخل', 'Видео интерьера', '실내 영상'],
  interiorImages: ['房源内部图片', 'Interior Images', "Photos de l'intérieur", 'صور من الداخل', 'Фото интерьера', '실내 사진'],
  transport: ['公共交通', 'Public Transport', 'Transports en commun', 'وسائل النقل العام', 'Общественный транспорт', '대중교통'],
  parking: ['停车场', 'Parking', 'Parking', 'موقف السيارات', 'Парковка', '주차장'],
  parkingNavigate: ['点击导航到停车场', 'Navigate to Parking', 'Aller au parking', 'الاتجاهات إلى الموقف', 'Маршрут до парковки', '주차장 길찾기'],
  parkingInfo: ['停车场介绍', 'Parking Info', 'Informations sur le parking', 'معلومات الموقف', 'О парковке', '주차장 안내'],
  houseInfo: ['房屋信息', 'House Info', 'Le logement', 'معلومات السكن', 'О жилье', '숙소 정보'],
  bedrooms: ['居室', 'Bedrooms', 'Chambres', 'غرف النوم', 'Спальни', '침실'],
  beds: ['床', 'Beds', 'Lits', 'الأسرّة', 'Кровати', '침대'],
  bathrooms: ['卫生间', 'Bathrooms', 'Salles de bain', 'الحمّامات', 'Ванные', '욕실'],
  kitchens: ['厨房', 'Kitchens', 'Cuisines', 'المطابخ', 'Кухни', '주방'],
  area: ['面积', 'Area', 'Surface', 'المساحة', 'Площадь', '면적'],
  facilities: ['房间设施', 'Room Facilities', 'Équipements', 'المرافق', 'Удобства', '객실 시설'],
  kitchen: ['厨房', 'Kitchen', 'Cuisine', 'المطبخ', 'Кухня', '주방'],
  washer: ['洗衣机', 'Washer', 'Lave-linge', 'الغسالة', 'Стиральная машина', '세탁기'],
  ac: ['空调', 'Air Conditioner', 'Climatisation', 'مكيف الهواء', 'Кондиционер', '에어컨'],
  heating: ['地暖', 'Floor Heating', 'Chauffage au sol', 'التدفئة الأرضية', 'Тёплый пол', '바닥 난방'],
  media: ['媒体娱乐', 'Entertainment', 'Divertissement', 'الترفيه', 'Развлечения', '엔터테인먼트'],
  router: ['路由器', 'Router', 'Routeur', 'جهاز الراوتر', 'Роутер', '공유기'],
  waterHeater: ['热水器', 'Water Heater', 'Chauffe-eau', 'سخان المياه', 'Водонагреватель', '온수기'],
  waterValve: ['水阀', 'Water Valve', "Vanne d'eau", 'صمام المياه', 'Кран подачи воды', '수도 밸브'],
  gasValve: ['煤气阀', 'Gas Valve', 'Vanne de gaz', 'صمام الغاز', 'Газовый кран', '가스 밸브'],
  electricBox: ['电箱', 'Electric Panel', 'Tableau électrique', 'لوحة الكهرباء', 'Электрощит', '분전함'],
  notFound: ['房源不存在或已删除', 'Homestay not found or deleted', 'Logement introuvable ou supprimé', 'السكن غير موجود أو تم حذفه', 'Жильё не найдено или удалено', '숙소를 찾을 수 없거나 삭제되었습니다'],
  loading: ['加载中...', 'Loading...', 'Chargement...', 'جارٍ التحميل...', 'Загрузка...', '불러오는 중...'],
  error: ['操作失败', 'Something went wrong', 'Une erreur est survenue', 'حدث خطأ', 'Произошла ошибка', '오류가 발생했습니다'],
  share: ['分享给好友', 'Share with Friends', 'Partager', 'مشاركة', 'Поделиться', '공유하기'],
  noLocation: ['未设置精确位置', 'Location not set', 'Position non définie', 'الموقع غير محدد', 'Местоположение не указано', '위치가 설정되지 않았습니다'],
  noParkingLocation: ['未设置停车场位置', 'Parking location not set', 'Position du parking non définie', 'موقع الموقف غير محدد', 'Место парковки не указано', '주차장 위치가 설정되지 않았습니다'],
  albumTitle: ['需要相册权限', 'Album Permission Required', "Accès à l'album requis", 'يلزم إذن الوصول إلى الألبوم', 'Нужен доступ к альбому', '앨범 권한 필요'],
  albumContent: ['请在设置中开启"保存到相册"权限', 'Please enable "Save to Album" in settings', "Autorisez l'enregistrement dans l'album dans les réglages", 'يُرجى تفعيل إذن الحفظ في الألبوم من الإعدادات', 'Разрешите сохранение в альбом в настройках', '설정에서 앨범 저장 권한을 허용해 주세요'],
  // 弹窗按钮最多 4 个字符，超长会导致弹窗打不开
  settings: ['去设置', 'OK', 'Oui', 'نعم', 'Да', '설정'],
  cancel: ['取消', 'No', 'Non', 'لا', 'Нет', '취소'],
  saving: ['正在保存...', 'Saving...', 'Enregistrement...', 'جارٍ الحفظ...', 'Сохранение...', '저장 중...'],
  saved: ['已保存到相册', 'Saved to album', "Enregistré dans l'album", 'تم الحفظ في الألبوم', 'Сохранено в альбом', '앨범에 저장됨'],
  saveFailed: ['保存失败', 'Save failed', "Échec de l'enregistrement", 'فشل الحفظ', 'Не удалось сохранить', '저장 실패'],
  downloadFailed: ['下载失败', 'Download failed', 'Échec du téléchargement', 'فشل التنزيل', 'Не удалось скачать', '다운로드 실패']
}

export const PACKS = {}
GUEST_LANGUAGES.forEach(({ code }, i) => {
  PACKS[code] = {}
  Object.keys(TEXTS).forEach(key => { PACKS[code][key] = TEXTS[key][i] })
})

export const isGuestLanguage = code => Boolean(PACKS[code])

const STORAGE_KEY = 'guest_language'

// 语言：链接里的 ?lang= > 自己选过的 > 网站语言 > 浏览器语言 > 英文（和小程序的规则一致）
export function pickGuestLanguage(fromUrl) {
  const browser = (navigator.language || '').split(/[_-]/)[0].toLowerCase()
  const candidates = [fromUrl, localStorage.getItem(STORAGE_KEY), localStorage.getItem('lang'), browser]
  return candidates.find(isGuestLanguage) || 'en'
}

export const saveGuestLanguage = code => localStorage.setItem(STORAGE_KEY, code)

// 房源内容的译文：英文在 xxxEn，其他语言在 i18n.<语言>.<字段>；缺译文时依次用英文、中文
const TRANSLATE_FIELDS = [
  'name', 'address', 'navigation', 'roomPasswordTip', 'textGuide',
  'publicTransport', 'parkingInfo', 'notes', 'kitchenInfo', 'washerInfo',
  'acInfo', 'heatingInfo', 'mediaInfo', 'routerInfo', 'waterHeaterInfo',
  'waterValveInfo', 'gasValveInfo', 'electricBoxInfo'
]
const hasText = v => typeof v === 'string' && v.trim() !== ''

export function localizeHomestay(item, lang) {
  const text = {}
  TRANSLATE_FIELDS.forEach(zh => {
    const en = item[zh + 'En']
    const other = lang !== 'en' && item.i18n && item.i18n[lang] ? item.i18n[lang][zh] : undefined
    const candidates = lang === 'zh' ? [] : [lang === 'en' ? en : other, en]
    text[zh] = candidates.find(hasText) || item[zh] || ''
  })
  return text
}
