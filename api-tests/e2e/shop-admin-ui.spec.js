// shop-admin 前端浏览器端到端流程（由 Agent 走查界面生成，可手工修改后随时重跑）。
// 运行前提：demo 后端(3100) 与前端(5173) 已启动（仓库根目录 start-demo.ps1 一键拉起）。
// 运行方式：接口测试面板 → 端到端 → 运行（插件内置 Playwright，无头系统 Chrome）。
// 注意：用例用 CJS（require），由插件运行器注入 @playwright/test 的解析路径。
// 面板「端到端」页签会把下面的 @guide 注释渲染成人话卡片：
//   文件级：@guide 标题/说明/重复运行/前提：<文字>；用例级：在每个 test 上方写一行 @guide 用例：<这条在验证什么>。
// @guide 标题：shop-admin 核心页面走查
// @guide 说明：用真实 Chrome 打开网页，走一遍「登录 → 仪表盘 → 订单管理 → 商品管理 → 退出登录」，确认每个页面都正常显示。
// @guide 重复运行：纯浏览走查，不创建订单和商品数据，可以放心反复运行；每次约 10–60 秒。
// @guide 前提：demo 后端(127.0.0.1:3100) 与前端(127.0.0.1:5173) 已启动（start-demo.ps1 一键拉起）。
const { test, expect } = require('@playwright/test')

const USER = process.env.SHOP_ADMIN_USER || 'admin'
const PASSWORD = process.env.SHOP_ADMIN_PASSWORD || 'admin123'

async function login(page) {
  await page.goto('/login')
  const inputs = page.locator('form input')
  await inputs.nth(0).fill(USER)
  await inputs.nth(1).fill(PASSWORD)
  await page.getByRole('button', { name: '登录' }).click()
  await page.waitForURL('**/dashboard')
}

// @guide 用例：用管理员账号登录，确认登录后跳到仪表盘，能看到「今日订单」和「订单状态分布」。
test('登录成功并进入仪表盘', async ({ page }) => {
  await login(page)
  await expect(page.getByRole('heading', { name: '仪表盘' })).toBeVisible()
  await expect(page.getByText('今日订单')).toBeVisible()
  await expect(page.getByText('订单状态分布')).toBeVisible()
})

// @guide 用例：确认仪表盘上 4 张统计卡（今日订单、今日销售额、待处理订单、累计销售额）和「商品销量 Top5」都在。
test('仪表盘统计卡片齐全', async ({ page }) => {
  await login(page)
  for (const label of ['今日订单', '今日销售额', '待处理订单', '累计销售额']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('商品销量 Top5')).toBeVisible()
})

// @guide 用例：点开「订单管理」，确认页面标题、「新建订单」按钮和订单表格都正常显示。
test('订单管理页表格加载', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: '订单管理' }).click()
  await expect(page.getByRole('heading', { name: '订单管理' })).toBeVisible()
  await expect(page.getByRole('button', { name: '新建订单' })).toBeVisible()
  await expect(page.getByText('订单号', { exact: true })).toBeVisible()
  await expect(page.locator('table').first()).toBeVisible()
})

// @guide 用例：点开「商品管理」，确认页面正常打开。
test('商品管理页加载', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: '商品管理' }).click()
  await expect(page.getByRole('heading', { name: '商品管理' })).toBeVisible()
})

// @guide 用例：点「退出登录」，确认回到登录页，下次进入需要重新登录。
test('退出登录回到登录页', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: '退出登录' }).click()
  await page.waitForURL('**/login')
  await expect(page.getByRole('button', { name: '登录' })).toBeVisible()
})
