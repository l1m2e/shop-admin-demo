import { randomUUID } from 'node:crypto'
import { AppError, ErrorCodes } from '../errors'
import type { Db } from './store'
import type { AuthUser, LoginResult } from './types'

/** 登录 token 有效期（秒）。 */
export const TOKEN_TTL_SECONDS = 3600

export function login(db: Db, username: string, password: string): LoginResult {
  const user = db.users.get(username)
  if (!user || user.password !== password) throw new AppError(401, ErrorCodes.BAD_CREDENTIALS, '用户名或密码错误')
  const auth: AuthUser = { id: user.id, username: user.username, role: user.role }
  const token = randomUUID()
  db.sessions.set(token, { user: auth, expiresAt: Date.now() + TOKEN_TTL_SECONDS * 1000 })
  return { token, expiresIn: TOKEN_TTL_SECONDS, user: auth }
}

/** 按 Bearer token 查找有效会话；过期会话被顺手删除。 */
export function resolveToken(db: Db, token: string): AuthUser | null {
  const session = db.sessions.get(token)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    db.sessions.delete(token)
    return null
  }
  return session.user
}
