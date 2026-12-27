import { z } from '@hono/zod-openapi'
import { ErrorCodes } from './errors'

/** 订单状态。流转：created → paid → shipped → completed；created → cancelled；paid → refunded。 */
export const OrderStatusSchema = z
  .enum(['created', 'paid', 'shipped', 'completed', 'cancelled', 'refunded'])
  .openapi({
    description: '订单状态。流转：created → paid → shipped → completed；created → cancelled；paid → refunded。',
    example: 'paid',
  })

export const PaymentMethodSchema = z.enum(['wechat', 'alipay']).openapi({ example: 'wechat' })

export const RoleSchema = z.enum(['admin', 'operator']).openapi({ description: 'admin 可执行退款，operator 不能。', example: 'admin' })

export const SkuSchema = z
  .object({
    id: z.number().int().openapi({ example: 1001 }),
    productName: z.string().openapi({ example: '机械键盘 87 键' }),
    unitPrice: z.number().positive().openapi({ example: 299 }),
    stock: z.number().int().nonnegative().openapi({ example: 50 }),
  })
  .openapi('Sku')

export const OrderItemSchema = z
  .object({
    skuId: z.number().int().openapi({ example: 1001 }),
    productName: z.string().openapi({ example: '机械键盘 87 键' }),
    quantity: z.number().int().positive().openapi({ example: 2 }),
    unitPrice: z.number().positive().openapi({ example: 299 }),
  })
  .openapi('OrderItem')

export const ShippingSchema = z
  .object({
    carrier: z.string().openapi({ example: 'SF' }),
    trackingNo: z.string().openapi({ example: 'SF1234567890' }),
    shippedAt: z.iso.datetime().openapi({ example: '2026-12-17T10:00:00.000Z' }),
  })
  .openapi('Shipping')

export const RefundSchema = z
  .object({
    reason: z.string().openapi({ example: '客户主动退货' }),
    refundedAt: z.iso.datetime().openapi({ example: '2026-12-17T11:00:00.000Z' }),
  })
  .openapi('Refund')

export const OrderSchema = z
  .object({
    id: z.number().int().openapi({ example: 1024 }),
    status: OrderStatusSchema,
    items: z.array(OrderItemSchema),
    totalAmount: z.number().positive().openapi({ example: 598 }),
    buyer: z.string().openapi({ example: 'admin' }),
    remark: z.string().nullable().openapi({ example: '请尽快发货' }),
    paymentMethod: PaymentMethodSchema.nullable().openapi({ example: 'wechat' }),
    shipping: ShippingSchema.nullable(),
    refund: RefundSchema.nullable(),
    createdAt: z.iso.datetime().openapi({ example: '2026-12-17T09:00:00.000Z' }),
    paidAt: z.iso.datetime().nullable().openapi({ example: '2026-12-17T09:05:00.000Z' }),
  })
  .openapi('Order')

export const OrderPageSchema = z
  .object({
    list: z.array(OrderSchema),
    page: z.number().int().openapi({ example: 1 }),
    pageSize: z.number().int().openapi({ example: 20 }),
    total: z.number().int().openapi({ example: 5 }),
  })
  .openapi('OrderPage')

export const StatusCountSchema = z
  .object({
    status: OrderStatusSchema,
    count: z.number().int().nonnegative().openapi({ example: 2 }),
  })
  .openapi('StatusCount')

export const TopProductSchema = z
  .object({
    skuId: z.number().int().openapi({ example: 1001 }),
    productName: z.string().openapi({ example: '机械键盘 87 键' }),
    sold: z.number().int().nonnegative().openapi({ example: 4 }),
  })
  .openapi('TopProduct')

export const StatsOverviewSchema = z
  .object({
    todayOrders: z.number().int().nonnegative().openapi({ description: '今天（服务器本地日期）创建的订单数', example: 1 }),
    todayRevenue: z.number().nonnegative().openapi({ description: '今天创建订单的金额合计，与订单状态无关', example: 598 }),
    pendingCount: z.number().int().nonnegative().openapi({ description: '状态为 created（待支付）的订单数', example: 1 }),
    shippingCount: z.number().int().nonnegative().openapi({ description: '状态为 paid（待发货）的订单数', example: 1 }),
    completedCount: z.number().int().nonnegative().openapi({ description: '状态为 completed 的订单数', example: 1 }),
    totalRevenue: z.number().nonnegative().openapi({ description: '全部订单的金额合计', example: 2388 }),
    statusCounts: z
      .array(StatusCountSchema)
      .openapi({
        description: '每个状态的订单数，数量为 0 的状态也会出现',
        example: [
          { status: 'created', count: 1 },
          { status: 'paid', count: 1 },
          { status: 'shipped', count: 1 },
          { status: 'completed', count: 1 },
          { status: 'cancelled', count: 0 },
          { status: 'refunded', count: 1 },
        ],
      }),
    topProducts: z
      .array(TopProductSchema)
      .max(5)
      .openapi({ description: '按销量倒序的热销商品，最多 5 个', example: [{ skuId: 1001, productName: '机械键盘 87 键', sold: 4 }] }),
  })
  .openapi('StatsOverview', {
    example: {
      todayOrders: 1,
      todayRevenue: 598,
      pendingCount: 1,
      shippingCount: 1,
      completedCount: 1,
      totalRevenue: 2388,
      statusCounts: [
        { status: 'created', count: 1 },
        { status: 'paid', count: 1 },
        { status: 'shipped', count: 1 },
        { status: 'completed', count: 1 },
        { status: 'cancelled', count: 0 },
        { status: 'refunded', count: 1 },
      ],
      topProducts: [{ skuId: 1001, productName: '机械键盘 87 键', sold: 4 }],
    },
  })

export const AuthUserSchema = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    username: z.string().openapi({ example: 'admin' }),
    role: RoleSchema,
  })
  .openapi('AuthUser')

export const LoginRequestSchema = z
  .object({
    username: z.string().min(1).openapi({ example: 'admin' }),
    password: z.string().min(1).openapi({ example: 'admin123' }),
  })
  .openapi('LoginRequest')

export const LoginDataSchema = z
  .object({
    token: z.string().openapi({ example: '5f1c0a2e-3b7d-4e1f-9a8c-0d2b4e6f8a1c' }),
    expiresIn: z.number().int().openapi({ example: 3600 }),
    user: AuthUserSchema,
  })
  .openapi('LoginData')

export const CreateOrderItemSchema = z
  .object({
    skuId: z.number().int().positive().openapi({ example: 1001 }),
    quantity: z.number().int().positive().max(99).openapi({ example: 2 }),
  })
  .openapi('CreateOrderItem')

export const CreateOrderRequestSchema = z
  .object({
    items: z
      .array(CreateOrderItemSchema)
      .min(1)
      .openapi({ example: [{ skuId: 1001, quantity: 2 }] }),
    remark: z.string().max(200).optional().openapi({ example: '请尽快发货' }),
  })
  .openapi('CreateOrderRequest')

export const PayOrderRequestSchema = z
  .object({ method: PaymentMethodSchema })
  .openapi('PayOrderRequest')

export const ShipOrderRequestSchema = z
  .object({
    carrier: z.string().min(1).max(50).openapi({ example: 'SF' }),
    trackingNo: z.string().min(6).max(50).openapi({ example: 'SF1234567890' }),
  })
  .openapi('ShipOrderRequest')

export const RefundOrderRequestSchema = z
  .object({ reason: z.string().min(1).max(200).openapi({ example: '客户主动退货' }) })
  .openapi('RefundOrderRequest')

export const CreateSkuRequestSchema = z
  .object({
    productName: z.string().min(1).max(60).openapi({ example: 'USB-C 扩展坞' }),
    unitPrice: z.number().positive().openapi({ example: 199 }),
    stock: z.number().int().nonnegative().openapi({ example: 30 }),
  })
  .openapi('CreateSkuRequest')

export const UpdateSkuRequestSchema = z
  .object({
    productName: z.string().min(1).max(60).optional().openapi({ example: 'USB-C 八合一扩展坞' }),
    unitPrice: z.number().positive().optional().openapi({ example: 189 }),
    stock: z.number().int().nonnegative().optional().openapi({ description: '绝对值，补货/修正库存用', example: 66 }),
  })
  .refine((body) => Object.keys(body).length > 0, { message: '至少提供一个要更新的字段' })
  .openapi('UpdateSkuRequest')

export const OrderIdParamSchema = z
  .object({ orderId: z.coerce.number().int().positive().openapi({ example: 1024 }) })
  .openapi('OrderIdParam')

export const SkuIdParamSchema = z
  .object({ skuId: z.coerce.number().int().positive().openapi({ example: 1001 }) })
  .openapi('SkuIdParam')

export const ListOrdersQuerySchema = z
  .object({
    status: OrderStatusSchema.optional(),
    keyword: z.string().max(50).optional().openapi({ example: '键盘' }),
    page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
    pageSize: z.coerce.number().int().min(1).max(100).default(20).openapi({ example: 20 }),
  })
  .openapi('ListOrdersQuery')

export const ErrorDetailSchema = z
  .object({
    path: z.string().openapi({ example: 'items[0].quantity' }),
    message: z.string().openapi({ example: 'Too small: expected number >= 1' }),
  })
  .openapi('ErrorDetail')

export const ErrorEnvelopeSchema = z
  .object({
    code: z.number().int().openapi({ description: '业务错误码，见 README 错误码表', example: ErrorCodes.INVALID_ORDER_STATUS }),
    message: z.string().openapi({ example: '订单当前状态为 created，不能执行「发货」' }),
    data: z.unknown().openapi({ description: '校验失败时为 { details: ErrorDetail[] }，其余为 null', example: null }),
  })
  .openapi('ErrorEnvelope')

/** 统一成功响应信封 `{ code: 0, message, data }`，data 的 schema 决定组件名。 */
function envelope<T extends z.ZodType>(name: string, data: T) {
  return z
    .object({
      code: z.number().int().openapi({ example: ErrorCodes.SUCCESS }),
      message: z.string().openapi({ example: 'ok' }),
      data,
    })
    .openapi(name)
}

export const LoginEnvelopeSchema = envelope('LoginEnvelope', LoginDataSchema)
export const SkuEnvelopeSchema = envelope('SkuEnvelope', SkuSchema)
export const SkuListEnvelopeSchema = envelope('SkuListEnvelope', z.array(SkuSchema))
export const OrderEnvelopeSchema = envelope('OrderEnvelope', OrderSchema)
export const OrderPageEnvelopeSchema = envelope('OrderPageEnvelope', OrderPageSchema)
export const StatsOverviewEnvelopeSchema = envelope('StatsOverviewEnvelope', StatsOverviewSchema)

type JsonResponse = {
  description: string
  content: { 'application/json': { schema: z.ZodType; example?: unknown } }
}

export const jsonBody = <T extends z.ZodType>(schema: T) => ({ content: { 'application/json': { schema } } })

export function okResponse(description: string, schema: z.ZodType): JsonResponse {
  return { description, content: { 'application/json': { schema } } }
}

export function errorResponse(description: string, code: number, message: string): JsonResponse {
  return {
    description,
    content: { 'application/json': { schema: ErrorEnvelopeSchema, example: { code, message, data: null } } },
  }
}
