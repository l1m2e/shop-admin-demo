import { createRoute } from '@hono/zod-openapi'
import type { OpenAPIHono } from '@hono/zod-openapi'
import { createSku, updateSku } from '../domain/skus'
import type { Db } from '../domain/store'
import type { AppEnv } from '../env'
import { ErrorCodes, forbidden } from '../errors'
import {
  CreateSkuRequestSchema,
  SkuEnvelopeSchema,
  SkuIdParamSchema,
  SkuListEnvelopeSchema,
  UpdateSkuRequestSchema,
  errorResponse,
  jsonBody,
  okResponse,
} from '../schemas'

const unauthorized = errorResponse('未登录', ErrorCodes.UNAUTHORIZED, '缺少 Bearer token')
const validationFailed = errorResponse('参数校验失败（含商品名重复）', ErrorCodes.VALIDATION_FAILED, '参数校验失败')
const adminOnly = errorResponse('仅 admin 可管理商品', ErrorCodes.FORBIDDEN, '无权限执行该操作')
const skuMissing = errorResponse('商品不存在', ErrorCodes.SKU_NOT_FOUND, '商品 1009 不存在')

const listSkusRoute = createRoute({
  method: 'get',
  path: '/api/skus',
  operationId: 'listSkus',
  summary: '商品列表（创建订单时选择商品用；stock 为 0 的商品不可下单）',
  responses: {
    200: okResponse('商品数组', SkuListEnvelopeSchema),
    401: unauthorized,
  },
})

const createSkuRoute = createRoute({
  method: 'post',
  path: '/api/skus',
  operationId: 'createSku',
  summary: '新增商品（仅 admin；商品名不可与现有商品重复，id 自动分配为现有最大 id + 1）',
  request: { body: jsonBody(CreateSkuRequestSchema) },
  responses: {
    201: okResponse('创建成功的商品', SkuEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    403: adminOnly,
  },
})

const updateSkuRoute = createRoute({
  method: 'patch',
  path: '/api/skus/{skuId}',
  operationId: 'updateSku',
  summary: '修改商品（仅 admin；部分更新，stock 为绝对值，补货/修正库存用）',
  request: { params: SkuIdParamSchema, body: jsonBody(UpdateSkuRequestSchema) },
  responses: {
    200: okResponse('更新后的商品', SkuEnvelopeSchema),
    400: validationFailed,
    401: unauthorized,
    403: adminOnly,
    404: skuMissing,
  },
})

export function registerSkuRoutes(app: OpenAPIHono<AppEnv>, db: Db): void {
  app.openapi(listSkusRoute, (c) => {
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: [...db.skus.values()] }, 200)
  })

  app.openapi(createSkuRoute, (c) => {
    const user = c.get('user')
    if (user.role !== 'admin') throw forbidden('仅 admin 可管理商品')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: createSku(db, body) }, 201)
  })

  app.openapi(updateSkuRoute, (c) => {
    const user = c.get('user')
    if (user.role !== 'admin') throw forbidden('仅 admin 可管理商品')
    const { skuId } = c.req.valid('param')
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: updateSku(db, skuId, body) }, 200)
  })
}
