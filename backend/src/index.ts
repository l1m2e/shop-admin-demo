import { serve } from '@hono/node-server'
import { stringify } from 'yaml'
import { createApp } from './app'
import { buildOpenApiDocument } from './openapi'

const app = createApp()
const document = buildOpenApiDocument(app)
app.get('/openapi.json', (c) => c.json(document))
app.get('/openapi.yaml', (c) => c.text(stringify(document), 200, { 'content-type': 'application/yaml; charset=utf-8' }))
app.get('/health', (c) => c.json({ status: 'ok' }))

const port = Number(process.env.PORT ?? 3100)
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`shop-admin backend listening on http://localhost:${info.port}`)
  console.log(`OpenAPI: http://localhost:${info.port}/openapi.json`)
})
