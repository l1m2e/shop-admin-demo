<script setup lang="ts">
import { ref } from 'vue'
import { DialogClose, Label } from 'reka-ui'
import {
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
import Dialog from '@/components/Dialog.vue'
import { getErrorMessage, payOrder, unwrapData } from '@/lib/api'
import type { Order, PayOrderRequestMethodEnumKey } from '@/lib/api'
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from '@/lib/order'

const props = defineProps<{ order: Order }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()

const method = ref<PayOrderRequestMethodEnumKey>('wechat')
const error = ref('')
const submitting = ref(false)

async function submit(): Promise<void> {
  submitting.value = true
  error.value = ''
  try {
    unwrapData(await payOrder({ path: { orderId: props.order.id }, body: { method: method.value } }))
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
    :title="`支付订单 #${order.id}`"
    description="选择支付方式；订单将从「待支付」变为「已支付」。"
  >
    <form id="pay-order-form" @submit.prevent="submit">
      <div class="field">
        <Label for="pay-order-method">支付方式</Label>
        <SelectRoot v-model="method" name="method">
          <SelectTrigger id="pay-order-method" class="select-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectPortal>
            <SelectContent class="select-content" position="popper" :side-offset="4">
              <SelectViewport>
                <SelectItem v-for="item in PAYMENT_METHODS" :key="item" :value="item" class="select-item">
                  <SelectItemIndicator class="select-item-indicator">✓</SelectItemIndicator>
                  <SelectItemText>{{ PAYMENT_METHOD_LABELS[item] }}</SelectItemText>
                </SelectItem>
              </SelectViewport>
            </SelectContent>
          </SelectPortal>
        </SelectRoot>
      </div>

      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <DialogClose class="btn" :disabled="submitting">取消</DialogClose>
      <button type="submit" form="pay-order-form" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? '提交中…' : '确认支付' }}
      </button>
    </template>
  </Dialog>
</template>
