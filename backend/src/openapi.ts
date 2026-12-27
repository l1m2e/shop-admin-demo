import type { OpenAPIHono } from '@hono/zod-openapi'
import { ErrorCodes } from './errors'
import type { AppEnv } from './env'

/** 文档里声明的服务器地址；导出时可用 SHOP_ADMIN_URL 覆盖。 */
export const SERVER_URL = process.env.SHOP_ADMIN_URL ?? 'http://localhost:3100'

export const ERROR_CODES_DESCRIPTION = [
  '| code | 含义 | HTTP |',
  '|---|---|---|',
  `| ${ErrorCodes.SUCCESS} | 成功 | - |`,
  `| ${ErrorCodes.UNAUTHORIZED} | 未登录或登录已过期 | 401 |`,
  `| ${ErrorCodes.BAD_CREDENTIALS} | 用户名或密码错误 | 401 |`,
  `| ${ErrorCodes.FORBIDDEN} | 无权限（例如 operator 退款） | 403 |`,
  `| ${ErrorCodes.VALIDATION_FAILED} | 参数校验失败，data.details 为字段级错误 | 400 |`,
  `| ${ErrorCodes.ORDER_NOT_FOUND} | 订单不存在 | 404 |`,
  `| ${ErrorCodes.INVALID_ORDER_STATUS} | 当前状态不允许该操作 | 409 |`,
  `| ${ErrorCodes.INSUFFICIENT_STOCK} | 商品库存不足 | 409 |`,
  `| ${ErrorCodes.SKU_NOT_FOUND} | 商品不存在 | 404 |`,
  `| ${ErrorCodes.NOT_FOUND} | 接口不存在 | 404 |`,
  `| ${ErrorCodes.INTERNAL} | 服务器内部错误 | 500 |`,
].join('\n')

/** 由路由与 zod schema 生成 OpenAPI 3.1 文档。 */
export function buildOpenApiDocument(app: OpenAPIHono<AppEnv>) {
  app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    description: '登录接口返回的 token',
  })
  return app.getOpenAPI31Document({
    openapi: '3.1.0',
    info: {
      title: '购物后台 API',
      version: '0.1.0',
      description: [
        '购物管理后台的 HTTP/JSON 接口。所有响应使用统一信封 `{ code, message, data }`：`code` 为业务错误码，HTTP 状态码表达协议语义。',
        '',
        '鉴权：`POST /api/auth/login` 获得 token，其余接口带 `Authorization: Bearer <token>`。',
        '',
        '订单状态机：created → paid → shipped → completed；created → cancelled；paid → refunded。非法流转返回 409。',
        '',
        ERROR_CODES_DESCRIPTION,
      ].join('\n'),
    },
    servers: [{ url: SERVER_URL }],
    security: [{ bearerAuth: [] }],
  })
}
