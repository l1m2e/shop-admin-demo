import { orderPaymentMethodEnum, orderStatusEnum } from '@/gen/types'
import type { OrderPaymentMethodEnumKey, OrderStatusEnumKey } from '@/gen/types'

/** Every order status, taken from the generated `orderStatusEnum` (OpenAPI `Order.status`). */
export const ORDER_STATUSES: OrderStatusEnumKey[] = Object.values(orderStatusEnum)

/** Every payment method, taken from the generated `orderPaymentMethodEnum` (`PayOrderRequest.method`). */
export const PAYMENT_METHODS: OrderPaymentMethodEnumKey[] = Object.values(orderPaymentMethodEnum)

/** Chinese display labels keyed by order status. */
export const ORDER_STATUS_LABELS: Record<OrderStatusEnumKey, string> = {
  created: '待支付',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunded: '已退款',
}

/** Chinese display labels keyed by payment method. */
export const PAYMENT_METHOD_LABELS: Record<OrderPaymentMethodEnumKey, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
}
