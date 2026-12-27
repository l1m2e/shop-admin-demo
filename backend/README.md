# shop-admin backend（demo）

购物管理后台的 HTTP/JSON 接口，用于验证 dsh-api-test 插件。技术栈：Hono + @hono/zod-openapi + zod，内存数据，重启即重置。

## 运行

```sh
pnpm install
pnpm start            # http://localhost:3100
pnpm run openapi:export   # 导出 openapi.json / openapi.yaml
pnpm run typecheck
node scripts/smoke.mjs    # 冒烟测试（需服务已启动）
```

- 账号：`admin / admin123`（admin，可退款、可管理商品）、`operator / op123`（operator，不可退款、不可管理商品）
- 文档：`GET /openapi.json`、`GET /openapi.yaml`
- 商品：1001 机械键盘（库存 50）、1002 无线鼠标（库存 0，用来触发库存不足）、1003 显示器支架（库存 12）
- 种子订单：1024 created、1025 paid、1026 shipped、1027 completed、1028 refunded

## 接口（新增商品管理 / 仪表盘统计）

| 方法 | 路径 | operationId | 权限 | 说明 |
|---|---|---|---|---|
| POST | `/api/skus` | `createSku` | admin | 新增商品。入参 `{ productName: 1..60 字, unitPrice: >0, stock: int>=0 }`，id 自动取现有最大 id + 1（种子商品从 1004 起）。商品名重复 → `400 / 20001`；operator → `403 / 10003` |
| PATCH | `/api/skus/{skuId}` | `updateSku` | admin | 部分更新商品：`productName` / `unitPrice` / `stock` 至少提供一个；`stock` 是绝对值（补货/修正库存用）。商品不存在 → `404 / 30004`；operator → `403 / 10003` |
| GET | `/api/stats/overview` | `getStatsOverview` | 登录用户 | 仪表盘统计：今日订单数与营收（按服务器本地日期）、待支付/待发货/已完成订单数、总营收、各状态订单数（含 0）、热销商品 Top5 |

错误码沿用 `src/errors.ts` 现有表，没有新增：权限不足 `403 / 10003`，商品不存在 `404 / 30004`，参数校验失败（含商品名重复）`400 / 20001`。

## 约定（插件读取这些约定来理解项目）

| 约定 | 位置 |
|---|---|
| 路由、入参校验、OpenAPI 三者同源 | `src/routes/*.ts`，`createRoute` + zod schema |
| 统一响应信封 `{ code, message, data }` | `src/schemas.ts` 的 `envelope()` |
| 错误码表 | `src/errors.ts`，并写进 OpenAPI `info.description` |
| 鉴权：`Authorization: Bearer <token>`，登录接口 `operationId: login` | `src/app.ts` 的 `requireUser`，`src/domain/auth.ts` |
| 订单状态机 | `src/domain/orders.ts` 的 `ORDER_TRANSITIONS` |
| 业务规则（库存扣减/恢复、权限） | `src/domain/orders.ts`、`src/routes/orders.ts` |

## 状态机

`created → paid → shipped → completed`；`created → cancelled`；`paid → refunded`。其余流转一律 `409 / 30002`。
