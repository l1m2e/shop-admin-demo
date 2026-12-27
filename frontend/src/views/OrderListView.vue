<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  PaginationEllipsis,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'
import CreateOrderDialog from '@/components/CreateOrderDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { IconList, IconPlus, IconSearch } from '@/components/icons'
import { getErrorMessage, listOrders, unwrapData } from '@/lib/api'
import type { Order, OrderStatusEnumKey } from '@/lib/api'
import { formatDateTime, formatMoney } from '@/lib/format'
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from '@/lib/order'

const PAGE_SIZE = 20
/** Sentinel for the status filter meaning "no status filter". */
const ALL_STATUSES = 'all'

type StatusFilter = typeof ALL_STATUSES | OrderStatusEnumKey

const router = useRouter()

const orders = ref<Order[]>([])
const total = ref(0)
const page = ref(1)
const status = ref<StatusFilter>(ALL_STATUSES)
const keyword = ref('')
const loading = ref(false)
const error = ref('')
const createOpen = ref(false)

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const result = unwrapData(
      await listOrders({
        query: {
          status: status.value === ALL_STATUSES ? undefined : status.value,
          keyword: keyword.value.trim() || undefined,
          page: page.value,
          pageSize: PAGE_SIZE,
        },
      }),
    )
    orders.value = result.list
    total.value = result.total
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    loading.value = false
  }
}

/** Applies the filters from the first page. */
function search(): void {
  page.value = 1
  void load()
}

function onPageChange(next: number): void {
  page.value = next
  void load()
}

function openOrder(order: Order): void {
  void router.push({ name: 'order-detail', params: { orderId: order.id } })
}

function summarizeItems(order: Order): string {
  return order.items.map((item) => `${item.productName} ×${item.quantity}`).join('，')
}

onMounted(load)
</script>

<template>
  <section>
    <header class="page-header">
      <h1 class="page-title">订单管理</h1>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" @click="createOpen = true">
          <IconPlus :size="15" />
          新建订单
        </button>
      </div>
    </header>

    <form class="filters" @submit.prevent="search">
      <SelectRoot v-model="status" name="status">
        <SelectTrigger class="select-trigger" aria-label="订单状态">
          <SelectValue placeholder="全部状态" />
        </SelectTrigger>
        <SelectPortal>
          <SelectContent class="select-content" position="popper" :side-offset="4">
            <SelectViewport>
              <SelectItem :value="ALL_STATUSES" class="select-item">
                <SelectItemIndicator class="select-item-indicator">✓</SelectItemIndicator>
                <SelectItemText>全部状态</SelectItemText>
              </SelectItem>
              <SelectItem v-for="item in ORDER_STATUSES" :key="item" :value="item" class="select-item">
                <SelectItemIndicator class="select-item-indicator">✓</SelectItemIndicator>
                <SelectItemText>{{ ORDER_STATUS_LABELS[item] }}</SelectItemText>
              </SelectItem>
            </SelectViewport>
          </SelectContent>
        </SelectPortal>
      </SelectRoot>
      <div class="input-icon">
        <IconSearch :size="15" />
        <input
          v-model="keyword"
          class="input"
          type="search"
          name="keyword"
          maxlength="50"
          placeholder="订单号 / 买家 / 备注 / 商品名"
        />
      </div>
      <button type="submit" class="btn" :disabled="loading">搜索</button>
    </form>

    <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>

    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>状态</th>
            <th>商品</th>
            <th class="amount">金额</th>
            <th>买家</th>
            <th>创建时间</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading && orders.length === 0">
            <tr v-for="n in 4" :key="n">
              <td><div class="skeleton skeleton-line order-skel-id"></div></td>
              <td><div class="skeleton skeleton-line order-skel-badge"></div></td>
              <td><div class="skeleton skeleton-line order-skel-items"></div></td>
              <td class="amount"><div class="skeleton skeleton-line order-skel-num"></div></td>
              <td><div class="skeleton skeleton-line order-skel-name"></div></td>
              <td><div class="skeleton skeleton-line order-skel-time"></div></td>
            </tr>
          </template>
          <tr v-else-if="orders.length === 0">
            <td colspan="6">
              <EmptyState :icon="IconList" title="暂无订单" description="调整筛选条件，或新建一笔订单" />
            </td>
          </tr>
          <template v-else>
            <tr v-for="order in orders" :key="order.id" class="clickable" @click="openOrder(order)">
              <td>{{ order.id }}</td>
              <td><StatusBadge :status="order.status" /></td>
              <td class="col-grow">{{ summarizeItems(order) }}</td>
              <td class="amount">{{ formatMoney(order.totalAmount) }}</td>
              <td>{{ order.buyer }}</td>
              <td>{{ formatDateTime(order.createdAt) }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <PaginationRoot
      :page="page"
      :items-per-page="PAGE_SIZE"
      :total="total"
      :sibling-count="1"
      show-edges
      @update:page="onPageChange"
    >
      <PaginationList v-slot="{ items }" class="pagination">
        <PaginationPrev class="page-btn" aria-label="上一页">‹</PaginationPrev>
        <template v-for="(item, index) in items" :key="index">
          <PaginationListItem
            v-if="item.type === 'page'"
            :value="item.value"
            class="page-btn"
            :class="{ active: item.value === page }"
          >
            {{ item.value }}
          </PaginationListItem>
          <PaginationEllipsis v-else :index="index" class="page-ellipsis">…</PaginationEllipsis>
        </template>
        <PaginationNext class="page-btn" aria-label="下一页">›</PaginationNext>
        <li class="pagination-summary">共 {{ total }} 条</li>
      </PaginationList>
    </PaginationRoot>

    <CreateOrderDialog v-model:open="createOpen" @created="load" />
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.filters .input {
  width: 280px;
}

.order-skel-id {
  width: 48px;
}

.order-skel-badge {
  width: 64px;
}

.order-skel-items {
  width: 180px;
}

.order-skel-num {
  width: 72px;
  margin-left: auto;
}

.order-skel-name {
  width: 64px;
}

.order-skel-time {
  width: 130px;
}
</style>
