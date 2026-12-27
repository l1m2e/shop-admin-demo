<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import SkuFormDialog from '@/components/SkuFormDialog.vue'
import { IconBox, IconPlus } from '@/components/icons'
import { getErrorMessage, listSkus, unwrapData } from '@/lib/api'
import type { Sku } from '@/lib/api'
import { currentUser } from '@/lib/auth'
import { formatMoney } from '@/lib/format'

// Only the `admin` role may create or edit SKUs (the backend answers 403 otherwise).
const isAdmin = computed(() => currentUser()?.role === 'admin')

const skus = ref<Sku[]>([])
const loading = ref(false)
const error = ref('')
const dialogOpen = ref(false)
/** SKU passed into the edit dialog; `null` means create mode. */
const editingSku = ref<Sku | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    skus.value = unwrapData(await listSkus())
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingSku.value = null
  dialogOpen.value = true
}

function openEdit(sku: Sku): void {
  editingSku.value = sku
  dialogOpen.value = true
}

onMounted(load)
</script>

<template>
  <section>
    <header class="page-header">
      <h1 class="page-title">商品管理</h1>
      <div v-if="isAdmin" class="page-header-actions">
        <button type="button" class="btn btn-primary" @click="openCreate">
          <IconPlus :size="15" />
          新建商品
        </button>
      </div>
    </header>

    <p v-if="error !== ''" class="alert alert-error" role="alert">{{ error }}</p>

    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>商品名</th>
            <th class="amount">单价</th>
            <th class="amount">库存</th>
            <th v-if="isAdmin" class="amount">操作</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading && skus.length === 0">
            <tr v-for="n in 4" :key="n">
              <td><div class="skeleton skeleton-line product-skel-name"></div></td>
              <td class="amount"><div class="skeleton skeleton-line product-skel-num"></div></td>
              <td class="amount"><div class="skeleton skeleton-line product-skel-num product-skel-short"></div></td>
              <td v-if="isAdmin" class="amount"><div class="skeleton skeleton-line product-skel-num"></div></td>
            </tr>
          </template>
          <tr v-else-if="skus.length === 0">
            <td :colspan="isAdmin ? 4 : 3">
              <EmptyState
                :icon="IconBox"
                title="暂无商品"
                :description="isAdmin ? '点击「新建商品」添加第一个商品' : '请联系管理员添加商品'"
              />
            </td>
          </tr>
          <template v-else>
            <tr v-for="sku in skus" :key="sku.id" class="hoverable">
              <td>{{ sku.productName }}</td>
              <td class="amount">{{ formatMoney(sku.unitPrice) }}</td>
              <td class="amount">
                <span v-if="sku.stock === 0" class="badge badge-out">缺货</span>
                <template v-else>{{ sku.stock }}</template>
              </td>
              <td v-if="isAdmin" class="amount">
                <button type="button" class="btn btn-sm" @click="openEdit(sku)">编辑/补货</button>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <SkuFormDialog v-model:open="dialogOpen" :sku="editingSku" @saved="load" />
  </section>
</template>

<style scoped>
.product-skel-name {
  width: 140px;
}

.product-skel-num {
  width: 72px;
  margin-left: auto;
}

.product-skel-short {
  width: 48px;
}
</style>
