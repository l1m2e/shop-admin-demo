import { duplicateSkuName, skuNotFound } from '../errors'
import type { Db } from './store'
import type { Sku } from './types'

export interface CreateSkuInput {
  productName: string
  unitPrice: number
  stock: number
}

export interface UpdateSkuInput {
  productName?: string | undefined
  unitPrice?: number | undefined
  stock?: number | undefined
}

function assertProductNameAvailable(db: Db, productName: string, exceptSkuId?: number): void {
  for (const sku of db.skus.values()) {
    if (sku.id !== exceptSkuId && sku.productName === productName) throw duplicateSkuName(productName)
  }
}

/** 新增商品；id 自动分配为现有最大 id + 1（空库从 1001 开始）。 */
export function createSku(db: Db, input: CreateSkuInput): Sku {
  assertProductNameAvailable(db, input.productName)
  const id = Math.max(1000, ...db.skus.keys()) + 1
  const sku: Sku = { id, productName: input.productName, unitPrice: input.unitPrice, stock: input.stock }
  db.skus.set(id, sku)
  return sku
}

/** 部分更新商品：出现的字段才会被改，stock 是绝对值（补货/修正库存用）。 */
export function updateSku(db: Db, skuId: number, input: UpdateSkuInput): Sku {
  const sku = db.skus.get(skuId)
  if (!sku) throw skuNotFound(skuId)
  if (input.productName !== undefined) {
    assertProductNameAvailable(db, input.productName, skuId)
    sku.productName = input.productName
  }
  if (input.unitPrice !== undefined) sku.unitPrice = input.unitPrice
  if (input.stock !== undefined) sku.stock = input.stock
  return sku
}
