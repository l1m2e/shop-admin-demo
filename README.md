# shop-admin-demo

购物管理后台示例项目，用来演示和验证 [dsh-api-test](https://github.com/l1m2e/dsh-api-test)（DeepSeek Harness 的接口自动化测试插件）。

它刻意做成一个「插件能读懂」的真实项目：OpenAPI 文档、生成的 API 层、路由表、后端校验、鉴权一应俱全，`api-tests/` 里是插件生成的全套测试资产——场景、套件、单接口用例、数据驱动、浏览器端到端。

```
shop-admin-demo/
├── backend/            Hono + @hono/zod-openapi，内存数据，端口 3100
├── frontend/           Vue 3 + Vite + Kubb 生成层，端口 5173
└── api-tests/          插件生成的测试资产
    ├── project.yaml            项目画像：根目录 / API 层 / 路由 / 登录方式 / 环境
    ├── scenarios/*.yaml        接口场景（含循环、条件、分组、断言、变量提取）
    ├── suites/smoke-suite.yaml 冒烟套件
    ├── cases/login-ok.yaml     单接口用例
    ├── data/orders.csv         数据驱动
    └── e2e/shop-admin-ui.spec.js   浏览器端到端（Playwright，带 @guide 人话注释）
```

## 运行

```sh
cd backend && pnpm install && pnpm start              # http://localhost:3100
cd frontend && pnpm install && pnpm gen && pnpm dev   # http://localhost:5173
```

Windows 下也可以在仓库根目录执行 `./start-demo.ps1` 一次拉起两个服务（`./stop-demo.ps1` 停止）。

账号：`admin / admin123`（管理员）、`operator / op123`（运营，不能退款 / 管商品）。后端内存数据，重启即重置。

接口文档：`GET http://localhost:3100/openapi.json`。详细接口表和状态机见 [`backend/README.md`](backend/README.md)，前端结构见 [`frontend/README.md`](frontend/README.md)。

## 用插件测它

1. 把本仓库和 [dsh-api-test](https://github.com/l1m2e/dsh-api-test) 并列克隆，按插件 README 安装到 DSH
2. 启动上面的后端 / 前端
3. 在 DSH 会话里说「帮我测订单发货流程」

Agent 会读代码起草场景 YAML → 校验 → 同步到 Apifox → 运行，右侧栏「自动化测试」面板可以查看步骤流程、运行结果、报告。要同步到 Apifox 需要 `apifox-cli` 和访问令牌，见插件 README。

## `api-tests/` 里有什么值得看

| 文件 | 看点 |
|---|---|
| `project.yaml` | 插件怎么识别一个项目：前端 / 后端根目录、Kubb 生成层、路由表、登录接口、环境、Apifox 项目 |
| `scenarios/checkout-flow.yaml` | **条件循环下单**：创建订单 → 循环轮询（`breakWhen` 订单就绪、`onError: continue`）→ 分组收尾 |
| `scenarios/order-ship-flow.yaml` 等 | 发货 / 退款 / 取消 / 商品管理 / 仪表盘，每条带断言与变量提取 |
| `suites/smoke-suite.yaml` | 套件：静态条目 + 动态筛选 |
| `cases/login-ok.yaml` | 单接口用例 |
| `data/orders.csv` | 数据驱动的数据集 |
| `e2e/shop-admin-ui.spec.js` | 浏览器端到端，`@guide` 注释让不懂测试的人也能看懂每条在测什么 |

登录不是步骤：`project.yaml` 的 `auth.loginPath / loginBody / tokenPointer` 配好后，插件在每次运行前自动登录并注入 `token` 变量，场景里只写业务。

同步和运行产物（`api-tests/.apifox/`、`e2e/test-results/`）已 gitignore，由你本地运行时生成。
