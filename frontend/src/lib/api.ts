import { client, ResponseError } from '@/gen/.kubb/client'
import type {
  ErrorEnvelope,
  LoginEnvelope,
  OrderEnvelope,
  OrderPageEnvelope,
  SkuEnvelope,
  SkuListEnvelope,
  StatsOverviewEnvelope,
} from '@/gen/types'
import router from '@/router'
import { clearSession, getToken } from '@/lib/auth'

/**
 * Single entry point for the backend. Pages import the generated operations and types from here
 * (or directly from `@/gen/...`); nothing in `src/` outside `src/gen` calls `fetch` itself.
 */
export * from '@/gen/clients'
export * from '@/gen/types'

// Every generated function goes through this client. `src/gen` contains the full paths (`/api/...`),
// and the Vite dev server proxies `/api` to the backend, so no base URL is prepended.
client.setConfig({ baseURL: '' })

client.interceptors.request.use((request) => {
  const token = getToken()
  if (token !== null) {
    request.headers.Authorization = `Bearer ${token}`
  }
  return request
})

// 401 means the token is missing or expired: drop the session and send the user back to the login page.
client.interceptors.response.use((response) => {
  if (response.status === 401) {
    clearSession()
    if (router.currentRoute.value.name !== 'login') {
      void router.push({ name: 'login' })
    }
  }
  return response
})

/** Every success envelope the API returns; `data` differs per endpoint, `code`/`message` do not. */
export type ApiEnvelope =
  | LoginEnvelope
  | SkuEnvelope
  | SkuListEnvelope
  | OrderPageEnvelope
  | OrderEnvelope
  | StatsOverviewEnvelope

/** A non-2xx response, or a 2xx response whose envelope `code` is not 0. */
export class ApiError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Returns `envelope.data` when `code` is 0, otherwise throws an `ApiError` carrying the envelope `message`. */
export function unwrapData<T extends ApiEnvelope>(envelope: T): T['data'] {
  if (envelope.code !== 0) {
    throw new ApiError(envelope.code, envelope.message)
  }
  return envelope.data
}

/** The user-facing message of anything a generated operation can throw. */
export function getErrorMessage(error: unknown): string {
  if (ResponseError.is(error)) {
    return isErrorEnvelope(error.data) ? error.data.message : `${error.status} ${error.statusText}`
  }
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}

/** The OpenAPI document declares every error body as `ErrorEnvelope`; a body without a string `message` is not one. */
function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  return typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string'
}
