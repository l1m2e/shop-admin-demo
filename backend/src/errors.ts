import type { ContentfulStatusCode } from 'hono/utils/http-status'

/** 统一错误码。HTTP 状态码表达协议语义，code 表达业务语义；两者同时出现在响应里。 */
export const ErrorCodes = {
  SUCCESS: 0,
  UNAUTHORIZED: 10001,
  BAD_CREDENTIALS: 10002,
  FORBIDDEN: 10003,
  VALIDATION_FAILED: 20001,
  ORDER_NOT_FOUND: 30001,
  INVALID_ORDER_STATUS: 30002,
  INSUFFICIENT_STOCK: 30003,
  SKU_NOT_FOUND: 30004,
  NOT_FOUND: 40400,
  INTERNAL: 50000,
} as const

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]

/** 带 HTTP 状态与业务错误码的异常；由 app.onError 统一转成响应信封。 */
export class AppError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: ErrorCode,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const unauthorized = (message = '未登录或登录已过期') => new AppError(401, ErrorCodes.UNAUTHORIZED, message)

export const forbidden = (message = '无权限执行该操作') => new AppError(403, ErrorCodes.FORBIDDEN, message)

export const orderNotFound = () => new AppError(404, ErrorCodes.ORDER_NOT_FOUND, '订单不存在')

export const skuNotFound = (skuId: number) => new AppError(404, ErrorCodes.SKU_NOT_FOUND, `商品 ${skuId} 不存在`)

export const duplicateSkuName = (productName: string) =>
  new AppError(400, ErrorCodes.VALIDATION_FAILED, `商品名「${productName}」已存在`)

export const insufficientStock = (skuId: number) =>
  new AppError(409, ErrorCodes.INSUFFICIENT_STOCK, `商品 ${skuId} 库存不足`)

export const invalidStatus = (current: string, action: string) =>
  new AppError(409, ErrorCodes.INVALID_ORDER_STATUS, `订单当前状态为 ${current}，不能执行「${action}」`)
