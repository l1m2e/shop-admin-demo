import type { AuthUser } from './domain/types'

/** Hono 上下文变量：requireUser 中间件写入，业务路由读取。 */
export interface AppEnv {
  Variables: { user: AuthUser }
}
