<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import OrderTimeline from '@/components/OrderTimeline.vue'
import PayOrderDialog from '@/components/PayOrderDialog.vue'
import RefundOrderDialog from '@/components/RefundOrderDialog.vue'
import ShipOrderDialog from '@/components/ShipOrderDialog.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { cancelOrder, completeOrder, getErrorMessage, getOrder, unwrapData } from '@/lib/api'
import type { ApiEnvelope, Order } from '@/lib/api'
import { currentUser } from '@/lib/auth'
import { formatDateTime, formatMoney } from '@/lib/format'
import { PAYMENT_METHOD_LABELS } from '@/lib/order'

const route = useRoute()
const orderId = Number(route.params.orderId)

const order = ref<Order | null>(null)
const loading = ref(false)
const error = ref('')
const actionError = ref('')
const busy = ref(false)
const payOpen = ref(false)
const shipOpen = ref(false)
const refundOpen = ref(false)

// Only the `admin` role may refund (the backend answers 403 otherwise).
const canRefund = computed(() => currentUser()?.role === 'admin')

async function load(): Promise<void> {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    error.value = '订单号无效'
    return
  }
  loading.value = true
  error.value = ''
  try {
    order.value = unwrapData(await getOrder({ path: { orderId } }))
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    loading.value = false
  }
}

/** Runs a transition that needs no form, then reloads the order. */
async function runAction(action: () => Promise<ApiEnvelope>): Promise<void> {
  busy.value = true
  actionError.value = ''
  try {
    unwrapData(await action())
    await load()
  } catch (e) {
    actionError.value = getErrorMessage(e)
  } finally {
    busy.value = false
  }
}

function cancel(): void {
  void runAction(() => cancelOrder({ path: { orderId } }))
}

function complete(): void {
  void runAction(() => completeOrder({ path: { orderId } }))
}

onMounted(load)
</script>

<template>
  <section>
    <header class="page-header">
      <h1 class="page-title">
        <template v-if="order">订单 #{{ order.id }}<StatusBadge :status="order.status" /></template>
        <template v-else>订单详情</template>
      </h1>
      <div class="page-header-actions">
        <RouterLink class="btn" :to="{ name: 'order-list' }">返回列表</RouterLink>
      </div>
    </header>

    <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>

    <div v-else-if="loading && order === null" class="card card-pad detail-skeleton">
      <div class="skeleton skeleton-line detail-skel-a"></div>
      <div class="skeleton skeleton-line detail-skel-b"></div>
      <div class="skeleton skeleton-line detail-skel-c"></div>
    </div>

    <template v-else-if="order">
      <p v-if="actionError !== ''" class="alert alert-error" role="alert">{{ actionError }}</p>

      <div class="detail-grid">
        <dl class="card card-pad">
          <dt>买家</dt>
          <dd>{{ order.buyer }}</dd>
          <dt>创建时间</dt>
          <dd>{{ formatDateTime(order.createdAt) }}</dd>
          <dt>支付时间</dt>
          <dd>{{ order.paidAt ? formatDateTime(order.paidAt) : '—' }}</dd>
          <dt>支付方式</dt>
          <dd>{{ order.paymentMethod ? PAYMENT_METHOD_LABELS[order.paymentMethod] : '—' }}</dd>
          <dt>备注</dt>
          <dd>{{ order.remark ?? '—' }}</dd>
        </dl>
        <OrderTimeline :order="order" />
      </div>

      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>商品</th>
              <th class="amount">单价</th>
              <th class="amount">数量</th>
              <th class="amount">小计</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in order.items" :key="item.skuId">
              <td>{{ item.productName }}</td>
              <td class="amount">{{ formatMoney(item.unitPrice) }}</td>
              <td class="amount">{{ item.quantity }}</td>
              <td class="amount">{{ formatMoney(item.unitPrice * item.quantity) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3">合计</td>
              <td class="amount">{{ formatMoney(order.totalAmount) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div v-if="order.shipping" class="card card-pad section-gap">
        <h2 class="card-title">物流信息</h2>
        <p class="section-text">
          承运商 {{ order.shipping.carrier }}，运单号 {{ order.shipping.trackingNo }}，发货时间
          {{ formatDateTime(order.shipping.shippedAt) }}
        </p>
      </div>
      <div v-if="order.refund" class="card card-pad section-gap">
        <h2 class="card-title">退款信息</h2>
        <p class="section-text">原因：{{ order.refund.reason }}，退款时间 {{ formatDateTime(order.refund.refundedAt) }}</p>
      </div>

      <!-- Actions follow the status machine: created → paid → shipped → completed; created → cancelled; paid → refunded. -->
      <div v-if="order.status === 'created'" class="actions">
        <button type="button" class="btn btn-primary" :disabled="busy" @click="payOpen = true">支付</button>
        <PayOrderDialog v-model:open="payOpen" :order="order" @done="load" />
        <button type="button" class="btn" :disabled="busy" @click="cancel">取消</button>
      </div>
      <div v-else-if="order.status === 'paid'" class="actions">
        <button type="button" class="btn btn-primary" :disabled="busy" @click="shipOpen = true">发货</button>
        <ShipOrderDialog v-model:open="shipOpen" :order="order" @done="load" />
        <template v-if="canRefund">
          <button type="button" class="btn btn-danger" :disabled="busy" @click="refundOpen = true">退款</button>
          <RefundOrderDialog v-model:open="refundOpen" :order="order" @done="load" />
        </template>
      </div>
      <div v-else-if="order.status === 'shipped'" class="actions">
        <button type="button" class="btn btn-primary" :disabled="busy" @click="complete">确认完成</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.detail-skel-a {
  width: 30%;
}

.detail-skel-b {
  width: 55%;
}

.detail-skel-c {
  width: 42%;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.detail-grid dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-2) var(--space-4);
  align-content: start;
  margin: 0;
}

.detail-grid dt {
  color: var(--text-tertiary);
}

.section-text {
  margin-top: var(--space-2);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
}
</style>
