import { insufficientStock, invalidStatus, orderNotFound, skuNotFound } from '../errors'
import type { Db } from './store'
import type { Order, OrderStatus, PaymentMethod } from './types'

/** 允许的状态流转；不在表内的流转一律抛 409 INVALID_ORDER_STATUS。 */
export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  created: ['paid', 'cancelled'],
  paid: ['shipped', 'refunded'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  refunded: [],
}

export function getOrder(db: Db, orderId: number): Order {
  const order = db.orders.get(orderId)
  if (!order) throw orderNotFound()
  return order
}

function applyTransition(order: Order, next: OrderStatus, action: string): void {
  if (!ORDER_TRANSITIONS[order.status].includes(next)) throw invalidStatus(order.status, action)
  order.status = next
}

function restoreStock(db: Db, order: Order): void {
  for (const item of order.items) {
    const sku = db.skus.get(item.skuId)
    if (sku) sku.stock += item.quantity
  }
}

export interface CreateOrderInput {
  items: Array<{ skuId: number; quantity: number }>
  remark?: string | undefined
}

export function createOrder(db: Db, buyer: string, input: CreateOrderInput): Order {
  const resolved = input.items.map(({ skuId, quantity }) => {
    const sku = db.skus.get(skuId)
    if (!sku) throw skuNotFound(skuId)
    if (sku.stock < quantity) throw insufficientStock(skuId)
    return { sku, quantity }
  })
  const items = resolved.map(({ sku, quantity }) => {
    sku.stock -= quantity
    return { skuId: sku.id, productName: sku.productName, quantity, unitPrice: sku.unitPrice }
  })
  const order: Order = {
    id: db.nextOrderId++,
    status: 'created',
    items,
    totalAmount: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    buyer,
    remark: input.remark ?? null,
    paymentMethod: null,
    shipping: null,
    refund: null,
    createdAt: new Date().toISOString(),
    paidAt: null,
  }
  db.orders.set(order.id, order)
  return order
}

export function payOrder(db: Db, orderId: number, method: PaymentMethod): Order {
  const order = getOrder(db, orderId)
  applyTransition(order, 'paid', '支付')
  order.paymentMethod = method
  order.paidAt = new Date().toISOString()
  return order
}

export function shipOrder(db: Db, orderId: number, input: { carrier: string; trackingNo: string }): Order {
  const order = getOrder(db, orderId)
  applyTransition(order, 'shipped', '发货')
  order.shipping = { carrier: input.carrier, trackingNo: input.trackingNo, shippedAt: new Date().toISOString() }
  return order
}

export function completeOrder(db: Db, orderId: number): Order {
  const order = getOrder(db, orderId)
  applyTransition(order, 'completed', '确认完成')
  return order
}

export function refundOrder(db: Db, orderId: number, reason: string): Order {
  const order = getOrder(db, orderId)
  applyTransition(order, 'refunded', '退款')
  restoreStock(db, order)
  order.refund = { reason, refundedAt: new Date().toISOString() }
  return order
}

export function cancelOrder(db: Db, orderId: number): Order {
  const order = getOrder(db, orderId)
  applyTransition(order, 'cancelled', '取消')
  restoreStock(db, order)
  return order
}
