<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { IconBox, IconDashboard, IconList, IconLogout } from '@/components/icons'
import type { IconComponent } from '@/components/icons'
import type { AuthUserRoleEnumKey } from '@/lib/api'
import { clearSession, currentUser } from '@/lib/auth'

/** Sidebar sections in display order; `match` decides which section a path belongs to. */
interface NavItem {
  name: 'dashboard' | 'product-list' | 'order-list'
  label: string
  icon: IconComponent
  match: (path: string) => boolean
}

const NAV_ITEMS: NavItem[] = [
  {
    name: 'dashboard',
    label: '仪表盘',
    icon: IconDashboard,
    match: (path) => path === '/' || path.startsWith('/dashboard'),
  },
  { name: 'product-list', label: '商品管理', icon: IconBox, match: (path) => path.startsWith('/products') },
  { name: 'order-list', label: '订单管理', icon: IconList, match: (path) => path.startsWith('/orders') },
]

/** Chinese labels for the role badge in the sidebar footer. */
const ROLE_LABELS: Record<AuthUserRoleEnumKey, string> = {
  admin: '管理员',
  operator: '运营',
}

const router = useRouter()
const route = useRoute()
const user = currentUser()

// The section stays highlighted on both the list (/orders) and a detail page (/orders/:orderId).
const activeName = computed(() => NAV_ITEMS.find((item) => item.match(route.path))?.name ?? null)

function logout(): void {
  clearSession()
  void router.replace({ name: 'login' })
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"><IconBox :size="18" /></span>
        <span class="brand-text">
          <span class="brand-name">shop-admin</span>
          <span class="brand-subtitle">电商运营后台</span>
        </span>
      </div>

      <nav class="nav" aria-label="主导航">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.name"
          class="nav-item"
          :class="{ active: activeName === item.name }"
          :to="{ name: item.name }"
        >
          <component :is="item.icon" :size="16" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-footer">
        <div v-if="user" class="chip">
          <span class="user-avatar" aria-hidden="true">{{ user.username.slice(0, 1).toUpperCase() }}</span>
          <span class="user-meta">
            <span class="user-name">{{ user.username }}</span>
            <span class="role-badge" :data-role="user.role">{{ ROLE_LABELS[user.role] }}</span>
          </span>
        </div>
        <button type="button" class="btn btn-ghost logout-btn" @click="logout">
          <IconLogout :size="15" />
          <span>退出登录</span>
        </button>
      </div>
    </aside>

    <main class="content">
      <div class="content-inner">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  min-height: 100vh;
}

.sidebar {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: var(--space-4) var(--space-3);
  border-right: 1px solid var(--border);
  background: var(--surface);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: var(--space-2) var(--space-2) var(--space-5);
}

.brand-mark {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: #fff;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.brand-name {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.brand-subtitle {
  font-size: 11px;
  color: var(--text-tertiary);
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: var(--font-size-base);
  font-weight: 500;
  transition:
    background-color var(--transition),
    color var(--transition);
}

.nav-item:hover {
  background: var(--surface-hover);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--accent-tint);
  color: var(--accent-strong);
}

.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
}

.chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: var(--space-2);
}

.user-avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background: var(--accent-tint);
  color: var(--accent-strong);
  font-size: 13px;
  font-weight: 600;
}

.user-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.user-name {
  overflow: hidden;
  font-size: var(--font-size-sm);
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-badge {
  align-self: flex-start;
  padding: 0 7px;
  border-radius: var(--radius-full);
  font-size: 11px;
  line-height: 18px;
  font-weight: 500;
}

.role-badge[data-role='admin'] {
  background: var(--accent-tint);
  color: var(--accent-strong);
}

.role-badge[data-role='operator'] {
  background: var(--surface-hover);
  color: var(--text-secondary);
}

.logout-btn {
  justify-content: flex-start;
  padding-left: var(--space-2);
  font-size: var(--font-size-sm);
}

.content {
  padding: var(--space-6) var(--space-7) var(--space-8);
}

.content-inner {
  max-width: 1120px;
  margin: 0 auto;
}
</style>
