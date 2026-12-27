import { createRoute } from '@hono/zod-openapi'
import type { OpenAPIHono } from '@hono/zod-openapi'
import { getStatsOverview } from '../domain/stats'
import type { Db } from '../domain/store'
import type { AppEnv } from '../env'
import { ErrorCodes } from '../errors'
import { StatsOverviewEnvelopeSchema, errorResponse, okResponse } from '../schemas'

const statsOverviewRoute = createRoute({
  method: 'get',
  path: '/api/stats/overview',
  operationId: 'getStatsOverview',
  summary: '仪表盘统计（今日订单数/营收、待支付/待发货/已完成订单数、总营收、各状态订单数、热销商品 Top5）',
  responses: {
    200: okResponse('统计概览', StatsOverviewEnvelopeSchema),
    401: errorResponse('未登录或登录已过期', ErrorCodes.UNAUTHORIZED, '缺少 Bearer token'),
  },
})

export function registerStatsRoutes(app: OpenAPIHono<AppEnv>, db: Db): void {
  app.openapi(statsOverviewRoute, (c) => {
    return c.json({ code: ErrorCodes.SUCCESS, message: 'ok', data: getStatsOverview(db) }, 200)
  })
}
