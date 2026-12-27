import type { Db } from './store'
import type { OrderStatus, StatsOverview, StatusCount, TopProduct } from './types'

/** statusCounts 必须覆盖全部状态，数量为 0 的状态也要出现。 */
const ALL_STATUSES: readonly OrderStatus[] = ['created', 'paid', 'shipped', 'completed', 'cancelled', 'refunded']

/** ISO 时间字符串是否落在服务器本地时区的「今天」。 */
function isToday(iso: string): boolean {
  const created = new Date(iso)
  const now = new Date()
  return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth() && created.getDate() === now.getDate()
}

export function getStatsOverview(db: Db): StatsOverview {
  const orders = [...db.orders.values()]
  const todays = orders.filter((order) => isToday(order.createdAt))
  const countByStatus = (status: OrderStatus) => orders.filter((order) => order.status === status).length

  const statusCounts: StatusCount[] = ALL_STATUSES.map((status) => ({ status, count: countByStatus(status) }))

  const soldBySku = new Map<number, TopProduct>()
  for (const order of orders) {
    for (const item of order.items) {
      const existing = soldBySku.get(item.skuId)
      if (existing) {
        existing.sold += item.quantity
      } else {
        const productName = db.skus.get(item.skuId)?.productName ?? item.productName
        soldBySku.set(item.skuId, { skuId: item.skuId, productName, sold: item.quantity })
      }
    }
  }
  const topProducts = [...soldBySku.values()]
    .sort((a, b) => b.sold - a.sold || a.skuId - b.skuId)
    .slice(0, 5)

  return {
    todayOrders: todays.length,
    todayRevenue: todays.reduce((sum, order) => sum + order.totalAmount, 0),
    pendingCount: countByStatus('created'),
    shippingCount: countByStatus('paid'),
    completedCount: countByStatus('completed'),
    totalRevenue: orders.reduce((sum, order) => sum + order.totalAmount, 0),
    statusCounts,
    topProducts,
  }
}
