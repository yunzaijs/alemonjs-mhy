// macOS Chrome 更新进程可能在浏览器退出后继续持有 stderr 的写端。
// 等待 Puppeteer 正常关闭，只释放本次启动的浏览器管道对 Node 事件循环的引用。
export async function closeRenderer(renderer) {
  const browser = renderer?.puppeteer.browser;
  if (!browser) return;
  const child = browser.process();
  await browser.close();
  if (child && (child.exitCode !== null || child.signalCode !== null)) child.stderr?.unref?.();
}
