import { OpenAPIHono } from '@hono/zod-openapi'
import type { MiddlewareHandler } from 'hono'
import { resolveToken } from './domain/auth'
import { createDb } from './domain/store'
import type { AppEnv } from './env'
import { AppError, ErrorCodes, unauthorized } from './errors'
import { registerAuthRoutes } from './routes/auth'
import { registerOrderRoutes } from './routes/orders'
import { registerSkuRoutes } from './routes/skus'
import { registerStatsRoutes } from './routes/stats'

/** 组装应用：校验钩子、鉴权中间件、业务路由、统一错误响应。 */
export function createApp(db = createDb()) {
  const app = new OpenAPIHono<AppEnv>({
    // 校验失败统一转成 400 + `{ code: 20001, data: { details } }`。
    defaultHook: (result, c) => {
      if (result.success) return
      const details = result.error.issues.map((issue) => ({ path: issue.path.map(String).join('.'), message: issue.message }))
      return c.json({ code: ErrorCodes.VALIDATION_FAILED, message: '参数校验失败', data: { details } }, 400)
    },
  })

  // 解析 `Authorization: Bearer <token>`，把当前用户放进上下文。
  const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
    const header = c.req.header('authorization')
    const token = header?.match(/^Bearer (.+)$/)?.[1]
    if (!token) throw unauthorized('缺少 Bearer token')
    const user = resolveToken(db, token)
    if (!user) throw unauthorized('登录已过期，请重新登录')
    c.set('user', user)
    await next()
  }
  app.use('/api/orders', requireUser)
  app.use('/api/orders/*', requireUser)
  app.use('/api/skus', requireUser)
  app.use('/api/skus/*', requireUser)
  app.use('/api/stats', requireUser)
  app.use('/api/stats/*', requireUser)

  registerAuthRoutes(app, db)
  registerSkuRoutes(app, db)
  registerOrderRoutes(app, db)
  registerStatsRoutes(app, db)

  app.notFound((c) =>
    c.json({ code: ErrorCodes.NOT_FOUND, message: `接口不存在：${c.req.method} ${c.req.path}`, data: null }, 404),
  )
  app.onError((err, c) => {
    if (err instanceof AppError) return c.json({ code: err.code, message: err.message, data: err.details }, err.status)
    console.error(err)
    return c.json({ code: ErrorCodes.INTERNAL, message: '服务器内部错误', data: null }, 500)
  })
  return app
}
