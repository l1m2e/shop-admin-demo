<script setup lang="ts">
import { ref } from 'vue'
import { DialogClose, Label } from 'reka-ui'
import Dialog from '@/components/Dialog.vue'
import { getErrorMessage, refundOrder, unwrapData } from '@/lib/api'
import type { Order } from '@/lib/api'

const props = defineProps<{ order: Order }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()

const reason = ref('')
const error = ref('')
const submitting = ref(false)

async function submit(): Promise<void> {
  submitting.value = true
  error.value = ''
  try {
    unwrapData(await refundOrder({ path: { orderId: props.order.id }, body: { reason: reason.value.trim() } }))
    open.value = false
    emit('done')
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:open="open"
    :title="`退款订单 #${order.id}`"
    description="填写退款原因；订单将从「已支付」变为「已退款」，库存将恢复。"
  >
    <form id="refund-order-form" @submit.prevent="submit">
      <div class="field">
        <Label for="refund-order-reason">退款原因</Label>
        <input
          id="refund-order-reason"
          v-model="reason"
          class="input"
          type="text"
          maxlength="200"
          placeholder="客户主动退货"
          required
        />
      </div>

      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <DialogClose class="btn" :disabled="submitting">取消</DialogClose>
      <button type="submit" form="refund-order-form" class="btn btn-danger" :disabled="submitting">
        {{ submitting ? '提交中…' : '确认退款' }}
      </button>
    </template>
  </Dialog>
</template>
