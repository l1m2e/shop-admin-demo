import { createRouter, createWebHistory } from 'vue-router'
import { isAuthenticated } from '@/lib/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
    },
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue'),
        },
        {
          path: 'products',
          name: 'product-list',
          component: () => import('@/views/ProductListView.vue'),
        },
        {
          path: 'orders',
          name: 'order-list',
          component: () => import('@/views/OrderListView.vue'),
        },
        {
          path: 'orders/:orderId',
          name: 'order-detail',
          component: () => import('@/views/OrderDetailView.vue'),
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard',
    },
  ],
})

// Signed-out visitors are sent to /login and return to their target after signing in.
router.beforeEach((to) => {
  if (!isAuthenticated() && to.name !== 'login') {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (isAuthenticated() && to.name === 'login') {
    return { name: 'dashboard' }
  }
})

export default router
