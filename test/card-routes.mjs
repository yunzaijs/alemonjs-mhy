import assert from 'node:assert/strict';
import router from '../lib/response/router.js';

// 以插件实际注册的路由为准，避免仅声明正则的指令通过检查。
const routes = router.current.flatMap(group => group.children?.map(child => child.regular) ?? []);
export function assertCardRoute(command, page) {
  const matches = routes.filter(route => route.test(command));
  assert.equal(matches.length, 1, page + ' 的指令 ' + command + ' 匹配了 ' + matches.length + ' 条路由');
}

export function assertExternalRoute(command) {
  assert.ok(!routes.some(route => route.test(command)), command + ' 应留给其他插件');
}
