import type { AuthUser, Order, OrderStatus, Sku, User } from './types'

export interface Session {
  user: AuthUser
  expiresAt: number
}

export interface Db {
  users: Map<string, User>
  sessions: Map<string, Session>
  skus: Map<number, Sku>
  orders: Map<number, Order>
  nextOrderId: number
}

const T0 = Date.parse('2026-12-17T09:00:00.000Z')
const at = (minutes: number) => new Date(T0 + minutes * 60_000).toISOString()

interface SeedOrder {
  id: number
  status: OrderStatus
  items: Array<{ skuId: number; quantity: number }>
  buyer: string
  remark?: string
  paymentMethod?: 'wechat' | 'alipay'
  shipping?: { carrier: string; trackingNo: string }
  refund?: string
}

/** 创建带固定种子数据的内存数据库：两个账号、三个商品（含一个零库存）、五个覆盖全部状态的订单。 */
export function createDb(): Db {
  const db: Db = {
    users: new Map(),
    sessions: new Map(),
    skus: new Map(),
    orders: new Map(),
    nextOrderId: 1029,
  }

  const users: User[] = [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin', displayName: '店长' },
    { id: 2, username: 'operator', password: 'op123', role: 'operator', displayName: '运营小王' },
  ]
  for (const user of users) db.users.set(user.username, user)

  const skus: Sku[] = [
    { id: 1001, productName: '机械键盘 87 键', unitPrice: 299, stock: 50 },
    { id: 1002, productName: '无线鼠标', unitPrice: 129, stock: 0 },
    { id: 1003, productName: '显示器支架', unitPrice: 199, stock: 12 },
  ]
  for (const sku of skus) db.skus.set(sku.id, sku)

  const seeds: SeedOrder[] = [
    { id: 1024, status: 'created', items: [{ skuId: 1001, quantity: 2 }], buyer: 'operator', remark: '请尽快发货' },
    { id: 1025, status: 'paid', items: [{ skuId: 1003, quantity: 1 }], buyer: 'admin', paymentMethod: 'wechat' },
    {
      id: 1026,
      status: 'shipped',
      items: [{ skuId: 1001, quantity: 1 }],
      buyer: 'operator',
      paymentMethod: 'alipay',
      shipping: { carrier: 'SF', trackingNo: 'SF1026000001' },
    },
    {
      id: 1027,
      status: 'completed',
      items: [
        { skuId: 1001, quantity: 1 },
        { skuId: 1003, quantity: 2 },
      ],
      buyer: 'admin',
      paymentMethod: 'wechat',
      shipping: { carrier: 'JT', trackingNo: 'JT1027000002' },
    },
    { id: 1028, status: 'refunded', items: [{ skuId: 1003, quantity: 1 }], buyer: 'operator', paymentMethod: 'alipay', refund: '客户主动退货' },
  ]

  for (const seed of seeds) {
    const items = seed.items.map(({ skuId, quantity }) => {
      const sku = db.skus.get(skuId)
      if (!sku) throw new Error(`seed 引用了不存在的商品 ${skuId}`)
      return { skuId, productName: sku.productName, quantity, unitPrice: sku.unitPrice }
    })
    const created = at(seed.id - 1024)
    const order: Order = {
      id: seed.id,
      status: seed.status,
      items,
      totalAmount: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
      buyer: seed.buyer,
      remark: seed.remark ?? null,
      paymentMethod: seed.paymentMethod ?? null,
      shipping: seed.shipping ? { ...seed.shipping, shippedAt: at(seed.id - 1024 + 30) } : null,
      refund: seed.refund ? { reason: seed.refund, refundedAt: at(seed.id - 1024 + 60) } : null,
      createdAt: created,
      paidAt: seed.paymentMethod ? at(seed.id - 1024 + 10) : null,
    }
    db.orders.set(order.id, order)
  }

  return db
}
