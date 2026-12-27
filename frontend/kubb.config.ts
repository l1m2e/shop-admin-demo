import { defineConfig } from 'kubb/config'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginZod } from '@kubb/plugin-zod'

/**
 * Generates `src/gen` from the backend OpenAPI document:
 * - `types/`  TypeScript models and operation params (`@kubb/plugin-ts`)
 * - `zod/`    Runtime schemas for every model (`@kubb/plugin-zod`)
 * - `clients/` One fetch function per operation, named after its `operationId` (`@kubb/plugin-fetch`),
 *   plus the shared `.kubb/client.ts` runtime the functions import.
 *
 * `returnType: 'data'` makes every function resolve to the success body (the `{ code, message, data }`
 * envelope) and throw a `ResponseError` for non-2xx responses.
 *
 * Run with `pnpm gen`.
 */
export default defineConfig({
  input: '../backend/openapi.yaml',
  output: {
    path: 'src/gen',
    clean: true,
  },
  plugins: [
    pluginTs(),
    pluginZod(),
    pluginFetch({ returnType: 'data' }),
  ],
})
