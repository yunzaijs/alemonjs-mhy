import { after, mock } from 'node:test';
import { Playwright } from 'jsxp';

// jsxp 1.4 直接复用内部 Playwright 实例。记录真实启动调用，文件结束时统一关闭。
const start = mock.method(Playwright.prototype, 'start');
after(async () => {
  const renderers = new Set(start.mock.calls.map(call => call.this));
  start.mock.restore();
  for (const renderer of renderers) await renderer.close();
});
