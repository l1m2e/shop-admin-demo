import { createRoute } from '@hono/zod-openapi'
import type { OpenAPIHono } from '@hono/zod-openapi'
import {
  cancelOrder,
  completeOrder,
  createOrder,
  getOrder,
  payOrder,
  refundOrder,
  shipOrder,
} from '../domain/orders'
import type { Db } from '../domain/store'
import type { AppEnv } from '../env'
import { ErrorCodes, forbidden } from '../errors'
import {
  CreateOrderRequestSchema,
  ListOrdersQuerySchema,
  OrderEnvelopeSchema,
  OrderIdParamSchema,
  OrderPageEnvelopeSchema,
  PayOrderRequestSchema,
  RefundOrderRequestSchema,
  ShipOrderRequestSchema,
  errorResponse,
  jsonBody,
  okResponse,
} from '../schemas'

const unauthorized = errorResponse('未登录或登录已过期', ErrorCodes.UNAUTHORIZED, '未登录或登录已过期')
const validationFailed = errorResponse('参数校验失败', ErrorCodes.VALIDATION_FAILED, '参数校验失败')
const orderMissing = errorResponse('订单不存在', ErrorCodes.ORDER_NOT_FOUND, '订单不存在')
const statusConflict = errorResponse('当前状态不允许该操作', ErrorCodes.INVALID_ORDER_STATUS, '订单当前状态为 created，不能执行「发货」')

const listOrdersRoute = createRoute({
  method: 'get',
  path: '/api/orders',
  operationId: 'listOrders',
  summary: '订单列表（按 id 倒序分页；可按状态、关键字筛选，关键字匹配订单号、买家、备注、商品名）',
  request: { query: ListOrdersQuerySchema },
  responses: {
    200: okResponse('分页订单', OrderPageEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
  },
})

const getOrderRoute = createRoute({
  method: 'get',
  path: '/api/orders/{orderId}',
  operationId: 'getOrder',
  summary: '订单详情',
  request: { params: OrderIdParamSchema },
  responses: { 200: okResponse('订单', OrderEnvelopeSchema), 400: validationFailed, 401: unauthorized, 404: orderMissing },
})

const createOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders',
  operationId: 'createOrder',
  summary: '创建订单（状态 created，立即扣减库存）',
  request: { body: jsonBody(CreateOrderRequestSchema) },
  responses: {
    201: okResponse('创建成功的订单', OrderEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    404: errorResponse('商品不存在', ErrorCodes.SKU_NOT_FOUND, '商品 1009 不存在'),
    409: errorResponse('库存不足', ErrorCodes.INSUFFICIENT_STOCK, '商品 1002 库存不足'),
  },
})

const payOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders/{orderId}/pay',
  operationId: 'payOrder',
  summary: '支付订单（created → paid）',
  request: { params: OrderIdParamSchema, body: jsonBody(PayOrderRequestSchema) },
  responses: {
    200: okResponse('支付后的订单', OrderEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    404: orderMissing,
    409: statusConflict,
  },
})

const shipOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders/{orderId}/ship',
  operationId: 'shipOrder',
  summary: '发货（paid → shipped）',
  request: { params: OrderIdParamSchema, body: jsonBody(ShipOrderRequestSchema) },
  responses: {
    200: okResponse('发货后的订单', OrderEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    404: orderMissing,
    409: statusConflict,
  },
})

const completeOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders/{orderId}/complete',
  operationId: 'completeOrder',
  summary: '确认完成（shipped → completed）',
  request: { params: OrderIdParamSchema },
  responses: {
    200: okResponse('完成后的订单', OrderEnvelopeSchema),
    401: unauthorized,
    404: orderMissing,
    409: statusConflict,
  },
})

const refundOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders/{orderId}/refund',
  operationId: 'refundOrder',
  summary: '退款（paid → refunded，恢复库存；仅 admin）',
  request: { params: OrderIdParamSchema, body: jsonBody(RefundOrderRequestSchema) },
  responses: {
    200: okResponse('退款后的订单', OrderEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    403: errorResponse('仅 admin 可退款', ErrorCodes.FORBIDDEN, '无权限执行该操作'),
    404: orderMissing,
    409: statusConflict,
  },
})

const cancelOrderRoute = createRoute({
  method: 'post',
  path: '/api/orders/{orderId}/cancel',
  operationId: 'cancelOrder',
  summary: '取消未支付订单（created → cancelled，恢复库存）',
  request: { params: OrderIdParamSchema },
  responses: {
    200: okResponse('取消后的订单', OrderEnvelopeSchema),
    401: unauthorized,
    404: orderMissing,
    409: statusConflict,
  },
})

export function registerOrderRoutes(app: OpenAPIHono<AppEnv>, db: Db): void {
  app.openapi(listOrdersRoute, (c) => {
    const query = c.req.valid('query')
    const keyword = query.keyword
    const all = [...db.orders.values()].sort((a, b) => b.id - a.id)
    const filtered = all.filter((order) => {
      if (query.status && order.status !== query.status) return false
      if (!keyword) return true
      const haystack = [String(order.id), order.buyer, order.remark ?? '', ...order.items.map((item) => item.productName)]
      return haystack.some((text) => text.includes(keyword))
    })
    const start = (query.page - 1) * query.pageSize
    return c.json(
      {
        code: ErrorCodes.SUCCESS,
        message: 'ok',
        data: { list: filtered.slice(start, start + query.pageSize), page: query.page, pageSize: query.pageSize, total: filtered.length },
      },
      200,
    )
  })

  app.openapi(getOrderRoute, (c) => {
    const { orderId } = c.req.valid('param')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: getOrder(db, orderId) }, 200)
  })

  app.openapi(createOrderRoute, (c) => {
    const user = c.get('user')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: createOrder(db, user.username, body) }, 201)
  })

  app.openapi(payOrderRoute, (c) => {
    const { orderId } = c.req.valid('param')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: payOrder(db, orderId, body.method) }, 200)
  })

  app.openapi(shipOrderRoute, (c) => {
    const { orderId } = c.req.valid('param')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: shipOrder(db, orderId, body) }, 200)
  })

  app.openapi(completeOrderRoute, (c) => {
    const { orderId } = c.req.valid('param')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: completeOrder(db, orderId) }, 200)
  })

  app.openapi(refundOrderRoute, (c) => {
    const user = c.get('user')
    if (user.role !== 'admin') throw forbidden('仅 admin 可退款')
    const { orderId } = c.req.valid('param')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: refundOrder(db, orderId, body.reason) }, 200)
  })

  app.openapi(cancelOrderRoute, (c) => {
    const { orderId } = c.req.valid('param')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: cancelOrder(db, orderId) }, 200)
  })
}
