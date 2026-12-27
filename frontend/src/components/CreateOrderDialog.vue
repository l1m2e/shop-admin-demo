<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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
import { createOrder, getErrorMessage, listSkus, unwrapData } from '@/lib/api'
import type { Sku } from '@/lib/api'
import { formatMoney } from '@/lib/format'

/** `CreateOrderItem.quantity` is capped at 99 by the OpenAPI schema. */
const MAX_QUANTITY = 99

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ created: [] }>()

const skus = ref<Sku[]>([])
const skuId = ref<number | null>(null)
const quantity = ref(1)
const remark = ref('')
const loadingSkus = ref(false)
const submitting = ref(false)
const error = ref('')

const selectedSku = computed(() => skus.value.find((sku) => sku.id === skuId.value) ?? null)
const maxQuantity = computed(() => Math.min(MAX_QUANTITY, selectedSku.value?.stock ?? MAX_QUANTITY))
const canSubmit = computed(
  () => selectedSku.value !== null && quantity.value >= 1 && quantity.value <= maxQuantity.value,
)

// SKUs are loaded every time the dialog opens so the stock shown is fresh.
watch(open, (isOpen) => {
  if (isOpen) {
    reset()
    void loadSkus()
  }
})

async function loadSkus(): Promise<void> {
  loadingSkus.value = true
  error.value = ''
  try {
    skus.value = unwrapData(await listSkus())
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    loadingSkus.value = false
  }
}

function reset(): void {
  skus.value = []
  skuId.value = null
  quantity.value = 1
  remark.value = ''
  error.value = ''
}

function skuLabel(sku: Sku): string {
  return `${sku.productName}（${formatMoney(sku.unitPrice)}，库存 ${sku.stock}）`
}

async function submit(): Promise<void> {
  const sku = selectedSku.value
  if (sku === null) {
    return
  }
  submitting.value = true
  error.value = ''
  try {
    unwrapData(
      await createOrder({
        body: {
          items: [{ skuId: sku.id, quantity: quantity.value }],
          remark: remark.value.trim() || undefined,
        },
      }),
    )
    open.value = false
    emit('created')
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open" title="新建订单" description="选择商品和数量；库存为 0 的商品不可下单。">
    <form id="create-order-form" @submit.prevent="submit">
      <div class="field">
        <Label for="create-order-sku">商品</Label>
        <SelectRoot v-model="skuId" name="skuId">
          <SelectTrigger id="create-order-sku" class="select-trigger" :disabled="loadingSkus">
            <SelectValue :placeholder="loadingSkus ? '加载中…' : '请选择商品'" />
          </SelectTrigger>
          <SelectPortal>
            <SelectContent class="select-content" position="popper" :side-offset="4">
              <SelectViewport>
                <SelectItem
                  v-for="sku in skus"
                  :key="sku.id"
                  :value="sku.id"
                  :disabled="sku.stock === 0"
                  class="select-item"
                >
                  <SelectItemIndicator class="select-item-indicator">✓</SelectItemIndicator>
                  <SelectItemText>{{ skuLabel(sku) }}</SelectItemText>
                </SelectItem>
              </SelectViewport>
            </SelectContent>
          </SelectPortal>
        </SelectRoot>
      </div>

      <div class="field">
        <Label for="create-order-quantity">数量</Label>
        <input
          id="create-order-quantity"
          v-model.number="quantity"
          class="input"
          type="number"
          :min="1"
          :max="maxQuantity"
          required
        />
        <span v-if="selectedSku" class="hint">可购 {{ maxQuantity }} 件</span>
      </div>

      <div class="field">
        <Label for="create-order-remark">备注（可选）</Label>
        <input
          id="create-order-remark"
          v-model="remark"
          class="input"
          type="text"
          maxlength="200"
          placeholder="请尽快发货"
        />
      </div>

      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <DialogClose class="btn" :disabled="submitting">取消</DialogClose>
      <button type="submit" form="create-order-form" class="btn btn-primary" :disabled="submitting || !canSubmit">
        {{ submitting ? '创建中…' : '创建订单' }}
      </button>
    </template>
  </Dialog>
</template>
