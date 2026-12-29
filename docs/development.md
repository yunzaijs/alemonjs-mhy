# 本地开发与插件接入

[返回首页](../README.md) · [运行环境与资源配置](./setup.md) · [帮助图设计记录](./help-redesign.md)

## 从源码运行

在仓库根目录使用 Yarn Classic 1.22.22。先执行 `yarn install`，需要实际收发消息时配置平台适配器与 Redis。请使用独立测试账号和数据库。

| 命令               | 用途                                                   |
| ------------------ | ------------------------------------------------------ |
| `yarn dev`         | 通过 app.ts 加载 src/index.ts，启动开发机器人          |
| `yarn view`        | 预览帮助图，检查文字、裁切和分页                       |
| `yarn build`       | 编译到 lib/                                            |
| `yarn check`       | 类型检查、ESLint、构建和常规测试                       |
| `yarn test:help`   | 核对首页和指令手册中的命令、帮助图路由、群聊和私聊回复 |
| `yarn test:cards`  | 检查动态卡片与帮助页，需要 Chrome 或 Chromium          |
| `yarn test:expose` | 检查对外服务接口                                       |

常规测试使用模拟账号与消息适配器。实际扫码、手机确认、凭据换取和角色查询需在目标环境单独验证。

双插件回归需先构建同级目录的 `alemonjs-miao`，再在本仓库用 Node.js 22.15+ 运行 `yarn test:paired`。其他目录可用 `MIAO_DIR` 指定。

运行 `yarn test` 构建并执行常规测试。在 macOS 或 Linux 上运行 `yarn test:redis` 可额外验证双连接并发写入。该测试需要本地 redis-server，也可通过 REDIS_SERVER 设置可执行文件路径。测试独立启动仅使用临时 Unix 套接字的实例，不连接业务数据库。

## 图片与按钮

本仓库用 `alemonjs 2.1.140` 和 `@alemonjs/qq-bot 2.1.54` 验证消息组合。插件内调用 [sendCard](../src/response/mihoyo/cardReply.ts)，其他插件可以导入 `sendMihoyoCard`。每行最多 5 个按钮，最多 5 行。

普通卡片直接将 JSXP 的 Buffer 传给 `Format.addImage`，用 `addButtonGroup` 附上按钮。使用框架默认的 `auto` 策略。QQ 优先发送原生图片和按钮。若平台明确拒绝该组合，框架可自动改用 Markdown 图片和按钮，可能占用机器人素材额度。扫码卡片会先上传普通图片，再核对当前登录会话，防止旧二维码覆盖新会话。

图片渲染失败、适配器明确报告上传失败或自动转换后仍确认未投递时，插件尝试发送文字和按钮。超时和不明确的回执不会触发重发。若 QQ 返回成功但客户端未显示按钮，插件无法从回执判断显示效果。

运行 `yarn test:cards` 时，测试会经过本地 QQ 适配器，并模拟素材上传和消息投递。真机验收需分别在私聊和群聊发送 `/米哈游帮助`，检查按钮显示和点击后的指令。

## 更新崩坏3 装甲索引

在本地准备好 `Miao-Yunzai/plugins/bh3-plugin/data/characters.json` 和同目录插件根部的 LICENSE 后，运行 `node scripts/import-bh3.mjs`。检查生成的 [bh3Data.ts](../src/model/mihoyo/bh3Data.ts) 和许可信息后重新构建。运行时无需安装参考插件。

## 导出 API

下列为常用导出，完整清单见 [src/index.ts](../src/index.ts)。聊天和 Expose 共用扫码会话。Expose 的 `get_pure_fiction` 使用 `game=sr`，`scheduleType` 为 1 查本期，为 2 查上期。

```typescript
import {
  // 类型
  type MihoyoGame,
  type StoredCookieData,
  type StokenData,
  type QueryResult,

  // 游戏检测
  resolveGame,

  // 账号操作
  getUserCookie,
  getUserMainUid,
  bindUserCookie,

  // Stoken
  getUserStoken,
  bindStoken,

  // 签到
  performGameSign,
  performBbsSign,

  // 统一查询（推荐）
  queryMihoyoApi,

  // 底层 API
  mysApiFetch,
  fetchGameRoles
} from 'alemonjs-mhy';
```

### `queryMihoyoApi` — 统一查询

大多数查询场景推荐使用此方法，自动处理 Cookie 读取、UID 获取、区服识别：

```typescript
const result = await queryMihoyoApi({
  userId: '用户ID',
  game: 'gs',
  api: 'dailyNote'
});

if (result.success) {
  console.log(result.data); // API 返回数据
  console.log(result.uid); // 使用的 UID
}
```

### `mysApiFetch` — 底层调用

需要自行传入 Cookie 和 UID，适合定制化场景：

```typescript
const res = await mysApiFetch({
  uid: '100000001',
  cookie: userCookie, // 由服务端读取当前用户的凭据
  api: 'dailyNote',
  game: 'gs'
});
```

### 原神养成缺口

`getGsGrowthInventory({ userId, uid, avatarId, from, to })` 供私聊养成查询使用。起点和目标依次传入角色等级、普攻、战技、爆发四个等级，已突破节点按下一级传入。仅接受当前登录的国服主 UID。返回 `{ status: 'ok', rows: [{ name, count }] }`，空行表示已备齐。无有效库存返回 `unavailable`，未登录、身份不符或不适用时返回 `undefined`。调用方在失败时保留本地总需求。
