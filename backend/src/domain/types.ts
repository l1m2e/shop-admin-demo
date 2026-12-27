export type Role = 'admin' | 'operator'

export interface User {
  id: number
  username: string
  password: string
  role: Role
  displayName: string
}

export interface AuthUser {
  id: number
  username: string
  role: Role
}

export interface LoginResult {
  token: string
  expiresIn: number
  user: AuthUser
}

export interface Sku {
  id: number
  productName: string
  unitPrice: number
  stock: number
}

/** 订单状态。流转：created → paid → shipped → completed；created → cancelled；paid → refunded。 */
export type OrderStatus = 'created' | 'paid' | 'shipped' | 'completed' | 'cancelled' | 'refunded'

export type PaymentMethod = 'wechat' | 'alipay'

export interface OrderItem {
  skuId: number
  productName: string
  quantity: number
  unitPrice: number
}

export interface StatusCount {
  status: OrderStatus
  count: number
}

export interface TopProduct {
  skuId: number
  productName: string
  sold: number
}

/** GET /api/stats/overview 的 data。today* 按服务器本地日期计算。 */
export interface StatsOverview {
  todayOrders: number
  todayRevenue: number
  pendingCount: number
  shippingCount: number
  completedCount: number
  totalRevenue: number
  statusCounts: StatusCount[]
  topProducts: TopProduct[]
}

export interface Shipping {
  carrier: string
  trackingNo: string
  shippedAt: string
}

export interface Refund {
  reason: string
  refundedAt: string
}

export interface Order {
  id: number
  status: OrderStatus
  items: Array<{ skuId: number; productName: string; quantity: number; unitPrice: number }>
  totalAmount: number
  buyer: string
  remark: string | null
  paymentMethod: PaymentMethod | null
  shipping: Shipping | null
  refund: Refund | null
  createdAt: string
  paidAt: string | null
}
