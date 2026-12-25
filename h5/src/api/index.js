import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || ''

// 将相对路径图片 URL 转为完整 URL
export const resolveUrl = (path) => {
  if (!path) return ''

  const value = String(path).trim()
  if (!value) return ''

  if (value.startsWith('http://') || value.startsWith('https://')) return value
  if (value.startsWith('//')) return window.location.protocol + value
  if (value.startsWith('/api/images/') || value.startsWith('/uploads/')) return API_BASE + value
  if (value.startsWith('/')) return API_BASE + value

  // 兼容数据库中仅保存文件名的历史数据
  return API_BASE + `/api/images/${value}`
}

const api = axios.create({
  baseURL: API_BASE + '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// Add language param to every request
api.interceptors.request.use(config => {
  const lang = localStorage.getItem('lang') || 'zh'
  config.params = { ...config.params, lang }
  return config
})

// Extract response data
api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.message || 'Network error'
    return Promise.reject(new Error(msg))
  }
)

// ==================== Products ====================
export const getProducts = (params) => api.get('/products', { params })
export const getProduct = (id) => api.get(`/products/${id}`)
export const getFeaturedProducts = (limit = 6) => api.get('/products/featured', { params: { limit } })

// ==================== Categories ====================
export const getCategories = () => api.get('/categories')

// ==================== Vehicles ====================
export const getVehicles = () => api.get('/vehicles')

// ==================== Locations ====================
export const getLocations = () => api.get('/locations')
export const getDistricts = () => api.get('/districts')

// ==================== Transfer ====================
export const getTransferPrice = () => api.get('/transfer/price')
export const createTransferOrder = (data) => api.post('/transfer/orders', data)

// ==================== Shop Orders ====================
export const createShopOrder = (data) => api.post('/shop/orders', data)

// ==================== Order Query ====================
export const queryOrder = (data) => api.post('/orders/query', data)

// ==================== Contact Info ====================
export const getContactInfo = () => api.get('/contact-info')

// ==================== Payment ====================
export const getPaymentQRCodes = () => api.get('/payment/qrcodes')
export const confirmPaid = (data) => api.post('/orders/confirm-paid', data)
export const uploadFile = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
}

// ==================== Refund ====================
export const requestRefund = (data) => api.post('/orders/refund', data)

// ==================== Reviews ====================
export const submitReview = (data) => api.post('/reviews', data)
export const getProductRating = (productId) => api.get(`/products/${productId}/rating`)

// 通用业务评价（接送/门票）
export const submitTransferReview = (data) => api.post('/reviews/transfer', data)
export const submitTicketReview = (data) => api.post('/reviews/ticket', data)
export const getTicketReviews = (attractionId, params) => api.get(`/reviews/ticket/${attractionId}`, { params })
export const getTransferRecentReviews = (params) => api.get('/reviews/transfer/recent', { params })
export const checkReviewStatus = (params) => api.get('/reviews/check', { params })

// ==================== Coupons ====================
export const verifyCoupon = (data) => api.post('/coupons/verify', data)

// ==================== Wishes (许愿池) ====================
export const submitWish = (data) => api.post('/wishes', data)

// ==================== Guides (免费攻略) ====================
export const getGuides = (params) => api.get('/guides', { params })
export const getGuide = (id) => api.get(`/guides/${id}`)

// ==================== Guest Registration (住宿登记) ====================
// ocrType：传证件类型（passport/hkmo/taiwan/idcard）时，后端顺带识别证件信息，结果在 data.ocr
export const uploadGuestDoc = (file, ocrType) => {
  const formData = new FormData()
  formData.append('file', file)
  if (ocrType) formData.append('ocr', ocrType)
  // 手机原图较大（5-10MB），移动网络上传+服务端压缩耗时长，超时放宽到 60 秒
  return api.post('/guest-registrations/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000
  })
}
export const submitGuestRegistration = (data) => api.post('/guest-registrations', data)

export default api

// 入住登记 / 入住指南短链接：短码换成房源 ID 和房名
export const getStayLink = (code) => api.get(`/stay-links/${encodeURIComponent(code)}`)

// 带密码的房源列表页 /g
export const stayListLogin = (password) => api.post('/stay-list/login', { password })
export const getStayListLinks = (token) => api.get('/stay-list/links', { headers: { Authorization: `Bearer ${token}` } })
