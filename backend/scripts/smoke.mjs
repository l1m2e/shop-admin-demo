// 冒烟测试：按真实业务顺序打一遍接口，断言 HTTP 状态与业务 code。
// 用法：node scripts/smoke.mjs [baseUrl]
const base = process.argv[2] ?? 'http://localhost:3100'

/** 存放跨请求共享的值（token、新建订单 id），模拟场景用例里的变量提取。 */
const vars = {}
const results = []

async function call(step, method, path, { token, body, expectStatus, expectCode } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await response.json()
  const ok = response.status === expectStatus && (expectCode === undefined || json.code === expectCode)
  results.push({ step, status: response.status, code: json.code, ok })
  return json
}

await call('健康检查', 'GET', '/health', { expectStatus: 200 })
const bad = await call('登录-密码错误', 'POST', '/api/auth/login', {
  body: { username: 'admin', password: 'wrong' },
  expectStatus: 401,
  expectCode: 10002,
})
void bad
const login = await call('登录-admin', 'POST', '/api/auth/login', {
  body: { username: 'admin', password: 'admin123' },
  expectStatus: 200,
  expectCode: 0,
})
vars.adminToken = login.data.token
await call('订单列表-未带 token', 'GET', '/api/orders', { expectStatus: 401, expectCode: 10001 })
await call('订单列表-按状态 paid', 'GET', '/api/orders?status=paid', { token: vars.adminToken, expectStatus: 200, expectCode: 0 })
await call('订单列表-关键字 键盘', 'GET', '/api/orders?keyword=键盘&page=1&pageSize=20', { token: vars.adminToken, expectStatus: 200, expectCode: 0 })
await call('创建订单-零库存', 'POST', '/api/orders', {
  token: vars.adminToken,
  body: { items: [{ skuId: 1002, quantity: 1 }] },
  expectStatus: 409,
  expectCode: 30003,
})
const created = await call('创建订单', 'POST', '/api/orders', {
  token: vars.adminToken,
  body: { items: [{ skuId: 1001, quantity: 2 }], remark: '冒烟测试' },
  expectStatus: 201,
  expectCode: 0,
})
vars.orderId = created.data.id
await call('发货-未支付', 'POST', `/api/orders/${vars.orderId}/ship`, {
  token: vars.adminToken,
  body: { carrier: 'SF', trackingNo: 'SF1234567890' },
  expectStatus: 409,
  expectCode: 30002,
})
await call('支付', 'POST', `/api/orders/${vars.orderId}/pay`, {
  token: vars.adminToken,
  body: { method: 'wechat' },
  expectStatus: 200,
  expectCode: 0,
})
await call('发货-单号太短', 'POST', `/api/orders/${vars.orderId}/ship`, {
  token: vars.adminToken,
  body: { carrier: 'SF', trackingNo: 'SF1' },
  expectStatus: 400,
  expectCode: 20001,
})
await call('发货', 'POST', `/api/orders/${vars.orderId}/ship`, {
  token: vars.adminToken,
  body: { carrier: 'SF', trackingNo: 'SF1234567890' },
  expectStatus: 200,
  expectCode: 0,
})
await call('确认完成', 'POST', `/api/orders/${vars.orderId}/complete`, { token: vars.adminToken, expectStatus: 200, expectCode: 0 })

const operator = await call('登录-operator', 'POST', '/api/auth/login', {
  body: { username: 'operator', password: 'op123' },
  expectStatus: 200,
  expectCode: 0,
})
vars.operatorToken = operator.data.token
await call('退款-operator 无权限', 'POST', '/api/orders/1025/refund', {
  token: operator.data.token,
  body: { reason: '测试' },
  expectStatus: 403,
  expectCode: 10003,
})
await call('退款-admin', 'POST', '/api/orders/1025/refund', {
  token: vars.adminToken,
  body: { reason: '客户主动退货' },
  expectStatus: 200,
  expectCode: 0,
})
await call('取消未支付订单', 'POST', '/api/orders/1024/cancel', { token: vars.adminToken, expectStatus: 200, expectCode: 0 })
await call('订单不存在', 'GET', '/api/orders/99999', { token: vars.adminToken, expectStatus: 404, expectCode: 30001 })
await call('接口不存在', 'GET', '/api/nope', { expectStatus: 404, expectCode: 40400 })

// —— 商品管理 ——
const newSku = await call('新增商品-admin', 'POST', '/api/skus', {
  token: vars.adminToken,
  body: { productName: 'USB-C 扩展坞', unitPrice: 199, stock: 30 },
  expectStatus: 201,
  expectCode: 0,
})
vars.newSkuId = newSku.data?.id
results.push({
  step: '新增商品-id 自增/字段回显',
  status: vars.newSkuId ?? 500,
  code: vars.newSkuId ?? '-',
  ok:
    Number.isInteger(vars.newSkuId) &&
    vars.newSkuId > 1003 &&
    newSku.data?.productName === 'USB-C 扩展坞' &&
    newSku.data?.unitPrice === 199 &&
    newSku.data?.stock === 30,
})
await call('新增商品-商品名重复', 'POST', '/api/skus', {
  token: vars.adminToken,
  body: { productName: '机械键盘 87 键', unitPrice: 99, stock: 1 },
  expectStatus: 400,
  expectCode: 20001,
})
await call('新增商品-价格为 0', 'POST', '/api/skus', {
  token: vars.adminToken,
  body: { productName: '零元商品', unitPrice: 0, stock: 5 },
  expectStatus: 400,
  expectCode: 20001,
})
const restocked = await call('修改商品-补货（stock 绝对值）', 'PATCH', `/api/skus/${vars.newSkuId}`, {
  token: vars.adminToken,
  body: { stock: 66 },
  expectStatus: 200,
  expectCode: 0,
})
results.push({
  step: '修改商品-stock 生效',
  status: restocked.data?.stock ?? 500,
  code: restocked.data?.stock ?? '-',
  ok: restocked.data?.stock === 66 && restocked.data?.unitPrice === 199 && restocked.data?.productName === 'USB-C 扩展坞',
})
const repriced = await call('修改商品-改价不改库存', 'PATCH', `/api/skus/${vars.newSkuId}`, {
  token: vars.adminToken,
  body: { unitPrice: 189 },
  expectStatus: 200,
  expectCode: 0,
})
results.push({
  step: '修改商品-部分更新保留其他字段',
  status: repriced.data?.unitPrice ?? 500,
  code: repriced.data?.unitPrice ?? '-',
  ok: repriced.data?.unitPrice === 189 && repriced.data?.stock === 66,
})
await call('修改商品-空 body', 'PATCH', `/api/skus/${vars.newSkuId}`, {
  token: vars.adminToken,
  body: {},
  expectStatus: 400,
  expectCode: 20001,
})
await call('修改商品-不存在', 'PATCH', '/api/skus/99999', { token: vars.adminToken, body: { stock: 1 }, expectStatus: 404, expectCode: 30004 })
await call('新增商品-operator 无权限', 'POST', '/api/skus', {
  token: vars.operatorToken,
  body: { productName: '运营的商品', unitPrice: 10, stock: 1 },
  expectStatus: 403,
  expectCode: 10003,
})
await call('修改商品-operator 无权限', 'PATCH', `/api/skus/${vars.newSkuId}`, {
  token: vars.operatorToken,
  body: { stock: 1 },
  expectStatus: 403,
  expectCode: 10003,
})

// —— 仪表盘统计 ——
await call('统计概览-未带 token', 'GET', '/api/stats/overview', { expectStatus: 401, expectCode: 10001 })
const stats = await call('统计概览', 'GET', '/api/stats/overview', { token: vars.adminToken, expectStatus: 200, expectCode: 0 })
const statsData = stats.data ?? {}
results.push({
  step: '统计概览-数据一致性',
  status: statsData.todayOrders ?? 500,
  code: statsData.totalRevenue ?? '-',
  ok:
    Number.isInteger(statsData.todayOrders) &&
    statsData.todayOrders >= 1 &&
    Array.isArray(statsData.topProducts) &&
    statsData.topProducts.length >= 1 &&
    Array.isArray(statsData.statusCounts) &&
    statsData.statusCounts.length === 6 &&
    statsData.totalRevenue >= statsData.todayRevenue,
})

const doc = await (await fetch(`${base}/openapi.json`)).json()
const pathCount = Object.keys(doc.paths ?? {}).length
const operationIds = new Set()
for (const pathItem of Object.values(doc.paths ?? {})) {
  for (const operation of Object.values(pathItem)) {
    if (operation && typeof operation === 'object' && typeof operation.operationId === 'string') {
      operationIds.add(operation.operationId)
    }
  }
}
const newOperationIds = ['createSku', 'updateSku', 'getStatsOverview']
results.push({ step: 'OpenAPI 文档', status: doc.paths ? 200 : 500, code: pathCount, ok: pathCount === 11 })
results.push({
  step: 'OpenAPI 新操作',
  status: doc.paths ? 200 : 500,
  code: operationIds.size,
  ok: newOperationIds.every((id) => operationIds.has(id)),
})

for (const row of results) {
  console.log(`${row.ok ? 'PASS' : 'FAIL'}  ${String(row.status).padEnd(3)}  code=${String(row.code).padEnd(5)}  ${row.step}`)
}
const failed = results.filter((row) => !row.ok)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
