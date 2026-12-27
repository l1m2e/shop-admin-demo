import { createRoute } from '@hono/zod-openapi'
import type { OpenAPIHono } from '@hono/zod-openapi'
import { login } from '../domain/auth'
import type { Db } from '../domain/store'
import type { AppEnv } from '../env'
import { ErrorCodes } from '../errors'
import { ErrorEnvelopeSchema, LoginEnvelopeSchema, LoginRequestSchema, errorResponse, jsonBody, okResponse } from '../schemas'

const loginRoute = createRoute({
  method: 'post',
  path: '/api/auth/login',
  operationId: 'login',
  summary: '管理员登录，返回 Bearer token（有效期 3600 秒）',
  request: { body: jsonBody(LoginRequestSchema) },
  responses: {
    200: okResponse('登录成功', LoginEnvelopeSchema),
    400: errorResponse('参数校验失败', ErrorCodes.VALIDATION_FAILED, '参数校验失败'),
    401: {
      description: '用户名或密码错误',
      content: {
        'application/json': {
          schema: ErrorEnvelopeSchema,
          example: { code: ErrorCodes.BAD_CREDENTIALS, message: '用户名或密码错误', data: null },
        },
      },
    },
  },
})

export function registerAuthRoutes(app: OpenAPIHono<AppEnv>, db: Db): void {
  app.openapi(loginRoute, (c) => {
    const body = c.req.valid('json')
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: login(db, body.username, body.password) }, 200)
  })
}
