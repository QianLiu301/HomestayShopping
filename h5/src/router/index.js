import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/shop',
    name: 'Shop',
    component: () => import('../views/Shop.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/product/:id',
    name: 'ProductDetail',
    component: () => import('../views/ProductDetail.vue')
  },
  {
    path: '/cart',
    name: 'Cart',
    component: () => import('../views/Cart.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/tickets',
    name: 'Tickets',
    component: () => import('../views/Tickets.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/tickets/:id',
    name: 'TicketDetail',
    component: () => import('../views/TicketDetail.vue')
  },
  {
    path: '/ticket-checkout',
    name: 'TicketCheckout',
    component: () => import('../views/TicketCheckout.vue')
  },
  {
    path: '/ticket-order-result',
    name: 'TicketOrderResult',
    component: () => import('../views/TicketOrderResult.vue')
  },
  {
    path: '/ticket-order-query',
    name: 'TicketOrderQuery',
    component: () => import('../views/OrderQuery.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/guides',
    name: 'Guides',
    component: () => import('../views/Guides.vue'),
    meta: { tabBar: true }
  },
  {
    path: '/guides/:id',
    name: 'GuideDetail',
    component: () => import('../views/GuideDetail.vue')
  },
  {
    path: '/transfer',
    name: 'Transfer',
    component: () => import('../views/Transfer.vue')
  },
  {
    path: '/checkout',
    name: 'Checkout',
    component: () => import('../views/Checkout.vue')
  },
  {
    path: '/order-result',
    name: 'OrderResult',
    component: () => import('../views/OrderResult.vue')
  },
  {
    path: '/order-query',
    name: 'OrderQuery',
    component: () => import('../views/OrderQuery.vue'),
    meta: { tabBar: true }
  },
  {
    // 入住指南（数据来自微信小程序云开发），每套房一个链接：/stay/<房源ID>
    path: '/stay/:id',
    name: 'StayGuide',
    component: () => import('../views/StayGuide.vue')
  },
  {
    path: '/checkin',
    name: 'Checkin',
    component: () => import('../views/Checkin.vue')
  },
  {
    // 短链接：指南 /g/hongqiang；登记 /c/hongqiang 是旧写法，现在复制的是 /hongqiang（见最后一条）
    path: '/c/:code',
    name: 'CheckinShort',
    component: () => import('../views/Checkin.vue')
  },
  {
    // 带密码的房源列表页（员工、保洁用），密码在后台"入住指南"页设置
    path: '/g',
    name: 'StayList',
    component: () => import('../views/StayList.vue')
  },
  {
    path: '/g/:code',
    name: 'StayGuideShort',
    component: () => import('../views/StayGuide.vue')
  },
  {
    path: '/privacy',
    name: 'Privacy',
    component: () => import('../views/Privacy.vue')
  },
  {
    path: '/terms',
    name: 'Terms',
    component: () => import('../views/Terms.vue')
  },
  {
    // 登记短链接 /hongqiang（房名拼音）：放在最后，网站自己的页面优先匹配
    // 页面名都在后台 stay_links.py 的 RESERVED 里，新房源的拼音不会和页面撞名
    path: '/:code([A-Za-z0-9-]{2,40})',
    name: 'CheckinRoot',
    component: () => import('../views/Checkin.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
