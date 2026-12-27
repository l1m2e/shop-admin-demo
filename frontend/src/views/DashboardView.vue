<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import StatCard from '@/components/StatCard.vue'
import { IconChartBars, IconClock, IconCoin, IconList, IconRefresh, IconWarning } from '@/components/icons'
import { getErrorMessage, getStatsOverview, unwrapData } from '@/lib/api'
import type { StatsOverview } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import { ORDER_STATUS_LABELS } from '@/lib/order'

const stats = ref<StatsOverview | null>(null)
const loading = ref(true)
const error = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    stats.value = unwrapData(await getStatsOverview())
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    loading.value = false
  }
}

/** The longest Top5 bar; every bar is sized as a percentage of it. */
const maxSold = computed(() => Math.max(1, ...(stats.value?.topProducts.map((product) => product.sold) ?? [1])))

const totalOrders = computed(() => stats.value?.statusCounts.reduce((sum, item) => sum + item.count, 0) ?? 0)

function barWidth(sold: number): string {
  return `${Math.max(2, Math.round((sold / maxSold.value) * 100))}%`
}

onMounted(load)
</script>

<template>
  <section>
    <header class="page-header">
      <h1 class="page-title">仪表盘</h1>
      <div class="page-header-actions">
        <button type="button" class="btn" :disabled="loading" @click="load">
          <IconRefresh :size="15" />
          刷新
        </button>
      </div>
    </header>

    <EmptyState v-if="error !== ''" :icon="IconWarning" title="统计数据加载失败" :description="error">
      <button type="button" class="btn btn-primary" @click="load">重试</button>
    </EmptyState>

    <template v-else-if="loading">
      <div class="dash-grid">
        <div v-for="n in 4" :key="n" class="card card-pad">
          <div class="skeleton dash-skel-icon"></div>
          <div class="skeleton skeleton-line dash-skel-label"></div>
          <div class="skeleton dash-skel-value"></div>
        </div>
      </div>
      <div class="dash-panels">
        <div class="card card-pad dash-skel-panel">
          <div class="skeleton skeleton-line dash-skel-title"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line dash-skel-line-short"></div>
          <div class="skeleton skeleton-line"></div>
        </div>
        <div class="card card-pad dash-skel-panel">
          <div class="skeleton skeleton-line dash-skel-title"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line dash-skel-line-short"></div>
        </div>
      </div>
    </template>

    <template v-else-if="stats">
      <div class="dash-grid">
        <StatCard :icon="IconList" label="今日订单" :value="String(stats.todayOrders)" />
        <StatCard :icon="IconCoin" label="今日销售额" :value="formatMoney(stats.todayRevenue)" />
        <StatCard :icon="IconClock" label="待处理订单" :value="String(stats.pendingCount)" />
        <StatCard :icon="IconChartBars" label="累计销售额" :value="formatMoney(stats.totalRevenue)" />
      </div>

      <div class="dash-panels">
        <section class="card card-pad">
          <h2 class="card-title">商品销量 Top5</h2>
          <p v-if="stats.topProducts.length === 0" class="dash-empty">暂无销量数据</p>
          <div v-else class="bar-list">
            <div v-for="product in stats.topProducts" :key="product.skuId" class="bar-row">
              <span class="bar-label" :title="product.productName">{{ product.productName }}</span>
              <span class="bar-value">{{ product.sold }}</span>
              <div class="bar-track">
                <div class="bar-fill" :style="{ width: barWidth(product.sold) }"></div>
              </div>
            </div>
          </div>
        </section>

        <section class="card card-pad">
          <h2 class="card-title">订单状态分布</h2>
          <div class="status-chips">
            <span
              v-for="item in stats.statusCounts"
              :key="item.status"
              class="status-chip"
              :data-status="item.status"
            >
              {{ ORDER_STATUS_LABELS[item.status] }}
              <span class="chip-count">{{ item.count }}</span>
            </span>
          </div>
          <p class="hint dash-total">共 {{ totalOrders }} 个订单</p>
        </section>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dash-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-4);
}

.dash-panels {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: var(--space-4);
  margin-top: var(--space-4);
}

.dash-skel-icon {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-md);
}

.dash-skel-label {
  width: 64px;
  margin-top: var(--space-4);
}

.dash-skel-value {
  width: 110px;
  height: 26px;
  margin-top: var(--space-2);
}

.dash-skel-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.dash-skel-title {
  width: 40%;
  margin-bottom: var(--space-2);
}

.dash-skel-line-short {
  width: 55%;
}

.dash-empty {
  margin-top: var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--text-tertiary);
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.bar-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: var(--space-3);
  row-gap: 6px;
  align-items: center;
}

.bar-label {
  overflow: hidden;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-value {
  font-size: var(--font-size-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.bar-track {
  grid-column: 1 / -1;
  height: 8px;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: var(--surface-hover);
}

.bar-fill {
  height: 100%;
  border-radius: var(--radius-full);
  background: var(--accent);
  transition: width 300ms ease;
}

.status-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.status-chip::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-chip[data-status='created']::before {
  background: #f59e0b;
}

.status-chip[data-status='paid']::before {
  background: #3b82f6;
}

.status-chip[data-status='shipped']::before {
  background: #8b5cf6;
}

.status-chip[data-status='completed']::before {
  background: #22c55e;
}

.status-chip[data-status='cancelled']::before {
  background: var(--text-tertiary);
}

.status-chip[data-status='refunded']::before {
  background: #ef4444;
}

.chip-count {
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.dash-total {
  margin-top: var(--space-4);
}

@media (max-width: 1080px) {
  .dash-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .dash-panels {
    grid-template-columns: 1fr;
  }
}
</style>
