<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DialogClose, Label } from 'reka-ui'
import Dialog from '@/components/Dialog.vue'
import { createSku, getErrorMessage, unwrapData, updateSku } from '@/lib/api'
import type { Sku } from '@/lib/api'

const props = defineProps<{
  /** SKU to edit, or `null` for create mode. */
  sku: Sku | null
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const isEdit = computed(() => props.sku !== null)

// Kept as raw strings so an empty input is distinguishable from 0 during validation.
const productName = ref('')
const unitPrice = ref('')
const stock = ref('')
const submitting = ref(false)
const error = ref('')

// Prefill from the SKU being edited every time the dialog opens.
watch(open, (isOpen) => {
  if (isOpen) {
    productName.value = props.sku?.productName ?? ''
    unitPrice.value = props.sku === null ? '' : String(props.sku.unitPrice)
    stock.value = props.sku === null ? '' : String(props.sku.stock)
    submitting.value = false
    error.value = ''
  }
})

async function submit(): Promise<void> {
  const name = productName.value.trim()
  const price = Number.parseFloat(unitPrice.value)
  const nextStock = Number.parseInt(stock.value, 10)
  if (name === '') {
    error.value = '请输入商品名'
    return
  }
  if (!Number.isFinite(price) || price <= 0) {
    error.value = '单价必须大于 0'
    return
  }
  if (!Number.isInteger(nextStock) || nextStock < 0) {
    error.value = '库存必须是不小于 0 的整数'
    return
  }
  submitting.value = true
  error.value = ''
  try {
    if (props.sku === null) {
      unwrapData(await createSku({ body: { productName: name, unitPrice: price, stock: nextStock } }))
    } else {
      unwrapData(
        await updateSku({
          path: { skuId: props.sku.id },
          body: { productName: name, unitPrice: price, stock: nextStock },
        }),
      )
    }
    open.value = false
    emit('saved')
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
    :title="isEdit ? '编辑商品' : '新建商品'"
    :description="isEdit ? `修改「${props.sku?.productName ?? ''}」的名称、单价或库存` : '新增一个可下单的商品'"
  >
    <form id="sku-form" @submit.prevent="submit">
      <div class="field">
        <Label for="sku-product-name">商品名</Label>
        <input
          id="sku-product-name"
          v-model="productName"
          class="input"
          type="text"
          maxlength="60"
          placeholder="USB-C 扩展坞"
          required
        />
      </div>
      <div class="field">
        <Label for="sku-unit-price">单价（元）</Label>
        <input
          id="sku-unit-price"
          v-model="unitPrice"
          class="input"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="199"
          required
        />
      </div>
      <div class="field">
        <Label for="sku-stock">库存</Label>
        <input id="sku-stock" v-model="stock" class="input" type="number" min="0" step="1" placeholder="30" required />
        <span class="hint">库存为绝对值：保存后库存直接设为该数值，补货或修正库存时直接填写目标值。</span>
      </div>
      <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <DialogClose class="btn" :disabled="submitting">取消</DialogClose>
      <button type="submit" form="sku-form" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? '保存中…' : isEdit ? '保存修改' : '创建商品' }}
      </button>
    </template>
  </Dialog>
</template>
