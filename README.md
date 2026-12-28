# 米哈游

## 指令一览

插件总入口为 `/米哈游帮助`，可选择游戏或账号服务。账号中心可通过 `/米游社帮助` 直接打开。查看[全部帮助入口](./README_COMMAND.md)。

帮助页和动态查询卡片使用图片和原生按钮组。QQ Bot 群聊与私聊通过普通消息图片资源和键盘一次发送，无需 Markdown 图片模板。渲染或上传失败时保留文字和按钮。

开发时用 `yarn view` 预览八张帮助图。运行 `yarn test:help` 可构建插件，并通过 AlemonJS 测试容器检查群聊和私聊回复。卡片测试需要本机可用的 Chrome 或 Chromium。

双插件回归需先构建同级目录的 `alemonjs-miao`，再在本仓库用 Node.js 22.15+ 运行 `yarn test:paired`。其他目录可用 `MIAO_DIR` 指定。

运行 `yarn test:cards` 可同时检查动态卡片与帮助页。扫码登录只接受私聊，支持查看状态和取消，详见 [指令说明](README_COMMAND.md)。聊天和 Expose 共用扫码会话。Expose 的 `get_pure_fiction` 支持星铁虚构叙事，传入 `game=sr`，`scheduleType` 为 1 时查询本期，为 2 时查询上期。武器和邦布每页最多 12 项，例如 `/原神五星武器2`、`/邦布2`。

### 账号存储和回归测试

- UID 列表继续采用原有 JSON 格式。更新时通过 Redis 单键脚本比较旧值再写入，连接账号需要允许 EVAL、GET、SETEX 和 DEL。多实例部署时请同步更新所有写入方，避免旧实例覆盖新数据。
- 登录检查分别读取各游戏当前选中的 UID，并与登录时确认的角色列表核对。Cookie 和 Stoken 的管理限私聊。账号列表和普通游戏查询仍可在群聊使用。
- 查询缓存按调用者、登录会话、游戏角色、接口、参数和请求体区分。旧缓存自然过期，无需清空 Redis。直接调用 mysApiFetch 时，只有提供 userId、cookie 并显式设置 cached 为 true 才会使用缓存。
- 运行 `yarn test` 构建并执行常规测试。在 macOS 或 Linux 上运行 `yarn test:redis` 可额外验证双连接并发写入。该测试需要本地 redis-server，也可通过 REDIS_SERVER 设置可执行文件路径。测试独立启动仅使用临时 Unix 套接字的实例，不连接业务数据库。

### 导出 API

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

#### `queryMihoyoApi` — 统一查询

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

#### `mysApiFetch` — 底层调用

需要自行传入 Cookie 和 UID，适合定制化场景：

```typescript
const res = await mysApiFetch({
  uid: '100000001',
  cookie: 'ltoken=xxx;ltuid=xxx;',
  api: 'dailyNote',
  game: 'gs'
});
```

## 免责声明

- 勿用于以盈利为目的的场景

- 代码开放，无需征得特殊同意，可任意使用。能备注来源最好，但不强求

- 图片与其他素材均来自于网络，仅供交流学习使用，如有侵权请联系，会立即删除

## 引用

|                          Nickname                          | Contribution         |
| :--------------------------------------------------------: | -------------------- |
|       [Yunzai](https://gitee.com/le-niao/Yunzai-Bot)       | 米游社API来源        |
|   [miao](https://github.com/yoimiya-kokomi/miao-plugin)    | 米游社API部分来源    |
|    [cvs](https://github.com/ctrlcvs/xiaoyao-cvs-plugin)    | 米游社SToken来源     |
|  [Hamster](https://github.com/GardenHamster/GenshinPray)   | 模拟抽卡背景素材来源 |
|  [西风驿站](https://bbs.mihoyo.com/ys/collection/839181)   | 角色攻略图来源       |
| [米游社友人A](https://bbs.mihoyo.com/ys/collection/428421) | 角色突破素材图来源   |
