const money = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' })
const dateTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })

/** Formats an amount as CNY, e.g. `¥598.00`. */
export function formatMoney(amount: number): string {
  return money.format(amount)
}

/** Formats an ISO date-time in the local time zone, e.g. `2026年12月17日 17:00`. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}
