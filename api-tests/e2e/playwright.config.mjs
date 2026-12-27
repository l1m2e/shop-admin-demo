// 由 dsh-api-test 生成：目标项目前端端到端测试配置。
// 零依赖：普通对象即可（目标项目未安装 @playwright/test）
export default {
  testDir: '.',

  timeout: 60_000,
  use: { screenshot: 'only-on-failure', video: { mode: 'on', size: { width: 1280, height: 720 } }, baseURL: 'http://127.0.0.1:5173', headless: true, channel: 'chrome', locale: 'zh-CN' },
}
