# shop-admin frontend（demo）

购物管理后台的 Web 前端，用于验证 dsh-api-test 插件。技术栈：Vue 3.5 + Vite 8 + TypeScript（`<script setup lang="ts">`）、vue-router 5、reka-ui 2（无样式 UI 原语）。所有后端调用都通过 [Kubb](https://kubb.dev) 从 `../backend/openapi.yaml` 生成的函数完成，`src/` 中没有任何直接的 `fetch` / axios 调用。

## 命令

```sh
pnpm install        # 安装依赖（Node 24，pnpm 11）
pnpm gen            # 用 Kubb 从 ../backend/openapi.yaml 生成 src/gen（kubb.config.ts）
pnpm typecheck      # vue-tsc -b，类型检查 src 和根目录配置
pnpm build          # vue-tsc -b && vite build，产物在 dist/
pnpm dev            # Vite 开发服务器 http://localhost:5173，/api 代理到 http://localhost:3100
pnpm preview        # 预览 dist/ 构建产物
```

后端启动方式见 `../backend/README.md`（`pnpm start`，账号 `admin / admin123`、`operator / op123`）。

## 目录约定

- `src/gen/`：**Kubb 生成的代码，不要手改**（`pnpm gen` 会清空重建）。`src/gen/types/` 是 OpenAPI schema 对应的 TypeScript 类型与枚举（`@kubb/plugin-ts`），`src/gen/zod/` 是对应的运行时校验 schema（`@kubb/plugin-zod`），`src/gen/clients/` 每个 `operationId` 一个文件、一个同名导出函数（`login`、`listSkus`、`listOrders`、`getOrder`、`createOrder`、`payOrder`、`shipOrder`、`completeOrder`、`refundOrder`、`cancelOrder`，`@kubb/plugin-fetch`），它们共用生成在 `src/gen/.kubb/` 的 fetch 客户端运行时。
- `src/lib/api.ts`：唯一的 API 入口。配置生成的客户端（`baseURL: '/api'`、请求拦截器附加 `Authorization: Bearer <token>`、响应拦截器在 HTTP 401 时清除 token 并跳转 `/login`），重新导出 `src/gen` 的全部操作与类型，并提供信封解包（`unwrapData`，`code !== 0` 时抛出带 `message` 的 `ApiError`）和错误消息提取（`getErrorMessage`）。页面只从这里或 `@/gen/...` 导入接口函数。
- `src/lib/auth.ts`：token 与登录用户的 `localStorage` 读写（`shop_admin_token` / `shop_admin_user`）；`src/lib/order.ts`、`src/lib/format.ts` 是订单状态/支付方式的中文文案与金额、时间格式化。
- `src/router/index.ts`：显式路由表与导航守卫（未登录访问任意页面 → `/login`，登录后回到原目标）。`/` 重定向到 `/orders`，`/orders` → `OrderListView`，`/orders/:orderId` → `OrderDetailView`。
- `src/layouts/AdminLayout.vue`：侧边栏（订单管理）与退出登录按钮的外层布局，受保护的路由都挂在它下面。
- `src/views/`：页面（`LoginView`、`OrderListView`、`OrderDetailView`）；`src/components/`：页面复用组件（状态徽标、状态时间线、新建订单 / 支付 / 发货 / 退款四个 Dialog）。
- `kubb.config.ts`、`vite.config.ts`、`tsconfig*.json`：生成器、构建与 TypeScript 配置；`@` 指向 `src/`。`kubb-lock.json` 是 Kubb 记录生成文件与输入哈希的锁文件，随 `src/gen` 一起提交。

## 行为要点

- 登录调用 `login`，保存 `data.token` 与 `data.user` 后跳转 `/orders`。
- 订单列表：状态（`OrderStatus` 枚举）与关键字筛选、分页表格、点击行进入详情；「新建订单」Dialog 加载 `listSkus`，选择商品与数量后调用 `createOrder` 并刷新列表。
- 订单详情：调用 `getOrder` 展示商品、金额、状态时间线；按状态机渲染可用操作：支付（created）、发货（paid）、确认完成（shipped）、退款（paid 且 `user.role === 'admin'`）、取消（created）。每次操作后重新加载订单。状态机不允许的按钮不渲染。
- 所有响应使用 `{ code, message, data }` 信封：非 2xx 由生成客户端抛出 `ResponseError`，`code !== 0` 由 `unwrapData` 抛出 `ApiError`，两者都把 `message` 展示给用户。
