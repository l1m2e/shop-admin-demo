<script setup lang="ts">
import { ref } from 'vue'
import { DialogClose, Label } from 'reka-ui'
import Dialog from '@/components/Dialog.vue'
import { getErrorMessage, shipOrder, unwrapData } from '@/lib/api'
import type { Order } from '@/lib/api'

const props = defineProps<{ order: Order }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()

const carrier = ref('')
const trackingNo = ref('')
const error = ref('')
const submitting = ref(false)

async function submit(): Promise<void> {
  submitting.value = true
  error.value = ''
  try {
    unwrapData(
      await shipOrder({
        path: { orderId: props.order.id },
        body: { carrier: carrier.value.trim(), trackingNo: trackingNo.value.trim() },
      }),
    )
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
    :title="`发货订单 #${order.id}`"
    description="填写承运商和运单号；订单将从「已支付」变为「已发货」。"
  >
    <form id="ship-order-form" @submit.prevent="submit">
      <div class="field">
        <Label for="ship-order-carrier">承运商</Label>
        <input
          id="ship-order-carrier"
          v-model="carrier"
          class="input"
          type="text"
          maxlength="50"
          placeholder="SF"
          required
        />
      </div>
      <div class="field">
        <Label for="ship-order-tracking-no">运单号</Label>
        <input
          id="ship-order-tracking-no"
          v-model="trackingNo"
          class="input"
          type="text"
          minlength="6"
          maxlength="50"
          placeholder="SF1234567890"
          required
        />
      </div>

      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <DialogClose class="btn" :disabled="submitting">取消</DialogClose>
      <button type="submit" form="ship-order-form" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? '提交中…' : '确认发货' }}
      </button>
    </template>
  </Dialog>
</template>
