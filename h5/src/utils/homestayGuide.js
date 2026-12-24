// 入住指南数据：直接读取微信小程序云开发（CloudBase）里的 homestays 集合。
// 房源在小程序里维护，这里只读，所以小程序改了，网站自动跟着变。
// 需要在云开发控制台「环境配置 → 安全来源 / WEB 安全域名」里加入本站域名，否则浏览器会被拒绝。
// SDK 较大，按需动态加载，只有打开入住指南相关页面时才下载。

const ENV_ID = import.meta.env.VITE_CLOUDBASE_ENV || 'cloud1-4g9x391bdb0b1d3f'

let appPromise = null

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const { default: cloudbase } = await import('@cloudbase/js-sdk')
      const app = cloudbase.init({ env: ENV_ID })
      const auth = app.auth({ persistence: 'local' })
      const state = await auth.getLoginState()
      if (!state) await auth.signInAnonymously()
      return app
    })().catch(err => {
      appPromise = null
      throw err
    })
  }
  return appPromise
}

const FILE_FIELDS = ['videoUrl', 'interiorVideoUrl']
const FILE_LIST_FIELDS = ['images', 'interiorImages']

// 把 cloud:// 文件 ID 换成可访问的临时链接
async function resolveFiles(app, homestay) {
  const ids = []
  FILE_FIELDS.forEach(f => { if (homestay[f]?.startsWith('cloud://')) ids.push(homestay[f]) })
  FILE_LIST_FIELDS.forEach(f => (homestay[f] || []).forEach(x => { if (x?.startsWith('cloud://')) ids.push(x) }))
  if (!ids.length) return homestay
  const map = {}
  try {
    const res = await app.getTempFileURL({ fileList: ids })
    res.fileList.forEach(it => { if (it.tempFileURL) map[it.fileID] = it.tempFileURL })
  } catch (err) {
    console.error('guide: getTempFileURL failed', err)
  }
  const out = { ...homestay }
  FILE_FIELDS.forEach(f => { if (map[out[f]]) out[f] = map[out[f]] })
  FILE_LIST_FIELDS.forEach(f => { if (out[f]) out[f] = out[f].map(x => map[x] || x) })
  return out
}

export const isValidHomestayId = id => /^[A-Za-z0-9_-]{1,64}$/.test(id || '')

// 单个房源（含图片/视频临时链接）；不存在返回 null
export async function getHomestay(id) {
  if (!isValidHomestayId(id)) return null
  const app = await getApp()
  const res = await app.database().collection('homestays').doc(id).get()
  const data = Array.isArray(res.data) ? res.data[0] : res.data
  return data ? resolveFiles(app, data) : null
}

// 全部房源（按更新时间倒序），后台列表用。
// 只取列表要的字段（完整文档 233 套约 1.3MB，只取这些约 60KB），并且各页并行请求。
const LIST_FIELDS = { _id: true, name: true, nameEn: true, address: true, addressEn: true, tags: true, updateTime: true }

export async function getHomestays() {
  const app = await getApp()
  const col = app.database().collection('homestays')
  const batch = 100
  const { total } = await col.count()
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(total / batch) }, (_, i) =>
      col.orderBy('updateTime', 'desc').skip(i * batch).limit(batch).field(LIST_FIELDS).get())
  )
  // 分页期间若有房源更新，可能出现重复，按 _id 去重
  const seen = new Set()
  return pages.flatMap(r => r.data || []).filter(r => !seen.has(r._id) && seen.add(r._id))
}
