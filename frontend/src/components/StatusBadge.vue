<script setup lang="ts">
import type { OrderStatusEnumKey } from '@/lib/api'
import { ORDER_STATUS_LABELS } from '@/lib/order'

defineProps<{ status: OrderStatusEnumKey }>()
</script>

<template>
  <span class="badge" :data-status="status">{{ ORDER_STATUS_LABELS[status] }}</span>
</template>
