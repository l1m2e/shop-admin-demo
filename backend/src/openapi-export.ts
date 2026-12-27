import { writeFileSync } from 'node:fs'
import { stringify } from 'yaml'
import { createApp } from './app'
import { buildOpenApiDocument } from './openapi'

/** 把 OpenAPI 文档导出为仓库根目录的 openapi.json / openapi.yaml，供 Kubb 与 Apifox 消费。 */
const document = buildOpenApiDocument(createApp())
writeFileSync(new URL('../openapi.json', import.meta.url), `${JSON.stringify(document, null, 2)}\n`)
writeFileSync(new URL('../openapi.yaml', import.meta.url), stringify(document))
console.log('exported openapi.json and openapi.yaml')
