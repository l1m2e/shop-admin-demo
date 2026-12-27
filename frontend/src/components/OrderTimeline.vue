<script setup lang="ts">
import { computed } from 'vue'
import type { Order } from '@/lib/api'
import { formatDateTime } from '@/lib/format'

interface TimelineStep {
  key: string
  label: string
  /** When the step happened, or `null` when it has not or the API records no timestamp for it. */
  at: string | null
  done: boolean
}

const props = defineProps<{ order: Order }>()

// The API timestamps creation, payment, shipping and refund; completion is only known from `status`.
const steps = computed<TimelineStep[]>(() => [
  { key: 'created', label: '创建', at: props.order.createdAt, done: true },
  { key: 'paid', label: '支付', at: props.order.paidAt, done: props.order.paidAt !== null },
  { key: 'shipped', label: '发货', at: props.order.shipping?.shippedAt ?? null, done: props.order.shipping !== null },
  { key: 'completed', label: '完成', at: null, done: props.order.status === 'completed' },
  { key: 'refunded', label: '退款', at: props.order.refund?.refundedAt ?? null, done: props.order.refund !== null },
])

function stepTime(step: TimelineStep): string {
  if (step.at !== null) {
    return formatDateTime(step.at)
  }
  return step.done ? '已完成' : '—'
}
</script>

<template>
  <section class="card card-pad">
    <h2 class="card-title">状态时间线</h2>
    <ol class="timeline">
      <li v-for="step in steps" :key="step.key" :class="{ done: step.done }">
        <span class="dot" aria-hidden="true"></span>
        <span class="step-label">{{ step.label }}</span>
        <span class="time">{{ stepTime(step) }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.timeline {
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.timeline li {
  display: grid;
  grid-template-columns: 14px 56px 1fr;
  gap: var(--space-3);
  align-items: center;
  padding: 7px 0;
}

.timeline .dot {
  justify-self: center;
  width: 10px;
  height: 10px;
  border: 2px solid var(--border-strong);
  border-radius: 50%;
  background: var(--surface);
}

.timeline li.done .dot {
  border-color: var(--ok);
  background: var(--ok);
}

.timeline .step-label {
  color: var(--text-secondary);
}

.timeline li.done .step-label {
  color: var(--text-primary);
  font-weight: 500;
}

.timeline .time {
  font-size: var(--font-size-sm);
  color: var(--text-tertiary);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
