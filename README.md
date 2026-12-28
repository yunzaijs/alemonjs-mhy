# 米哈游

## 指令一览

插件总入口为 `/米哈游帮助`，可选择游戏或账号服务。账号中心可通过 `/米游社帮助` 直接打开。查看[全部帮助入口](./README_COMMAND.md)。

崩坏学园2 国服入口为 `/崩坏2帮助`，支持账号、登录天数、展柜、角色与武器图鉴。见[指令及完整图鉴安装说明](./README_COMMAND.md#崩坏学园2国服)。

帮助页和动态查询卡片使用图片和原生按钮组。QQ Bot 群聊与私聊通过普通消息图片资源和键盘一次发送，无需 Markdown 图片模板。渲染或上传失败时保留文字和按钮。

本地整理功能后运行 `yarn run check`，依次执行 Mhy 类型检查、源码 lint、构建和全套测试。文档、帮助图中的独立指令示例和测试覆盖的按钮会与实际注册路由核对，另行检查 Miao 专属入口。测试使用本地模拟账号与消息适配器。

开发时用 `yarn view` 预览十二张帮助图。运行 `yarn test:help` 可构建插件，并通过 AlemonJS 测试容器检查群聊和私聊回复。卡片测试需要本机可用的 Chrome 或 Chromium。

### 官方图片与缓存

帮助与查询卡片共用轻量 WebP 头图。新增分区采用米游社首页轮播素材，原图见[星布谷地](https://bbs-static.miyoushe.com/static/2026/12/01/736c9a1793b58be293549c01b3b9dc74_1692318214942993596.png)、[崩坏3](https://bbs-static.miyoushe.com/static/2026/11/20/025391440ee84ea4824e34eb0fbda247_9108988391271618903.png)、[崩坏学园2](https://bbs-static.miyoushe.com/static/2024/04/01/8110efa5657f0352e3757efef09d97ce_5194266982352296445.jpeg)、[因缘精灵](https://bbs-static.miyoushe.com/static/2026/11/25/bff2633395989f74312e94fe4562c592_1040813953247727555.jpg)。图标来自[米游社游戏列表](https://bbs-api.miyoushe.com/apihub/api/getGameList)。更换头图时同步检查 `GameScene.tsx` 的裁切位置，避免带入活动文字。

星布居邻优先使用记录中的头像，缺图时按完整名称匹配[米游社官方表情](https://bbs-api-static.miyoushe.com/misc/api/emoticon_set?gids=10)，没有匹配时显示首字。原神摩拉与星铁通票使用米游社百科图标。崩坏 3 女武神仅加载当前页装甲图标，签到奖励使用签到接口返回的图标。

社区速览只加载首条帖子的配图。封面不可用时依次尝试其他封面、正文宽图与首图。详情展示正文节选，有有效帖子编号时提供「米游社原文」按钮。下载和读取磁盘缓存时均检查图片格式与已知的米游社失效占位图指纹，失效缓存按条清除。详情正文为空时根据帖子编号补查正文，取不到配图时保留文字。社区素材请求不附带玩家登录凭据。

Mhy 独立运行，不读取 Miao 目录，不在启动时下载图库。优先使用游戏记录自带图片，缺失或下载失败时按游戏、类别、名称及官方别名查询米游社百科。只下载当前页面用到的图标。七圣角色牌与普通角色分开匹配，无法识别时保留名字或徽章。活动海报来自游戏公告。

- 图标下载并发上限 4，单次超时 3 秒，单图上限 512 KiB。优先使用官方 CDN 缩略图。生日贺图限 4 MiB，单独获取且不缓存。
- 内存保留最近的 96 张图标，编码后合计不超过 12 MiB，有效期 30 分钟。
- 默认磁盘目录为 `data/alemonjs-mhy/artwork`，可通过 `MHY_ARTWORK_DIR` 指定专用路径，设为空字符串可关闭磁盘缓存。只存公开素材与精简目录，不写入 Cookie、UID 或查询结果。
- 磁盘上限 100 MiB，按最近访问时间淘汰，保留 30 天。百科目录每天按需更新，更新失败可复用保留期内的旧目录。目录不可写时仍可使用内存缓存。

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

### 崩坏3

主插件内置 110 套装甲的[资料索引](./BH3-LICENSE.txt)，提供别名、六维评价、伤害估算和单角色装备查询。开发时可在更新本地 bh3-plugin 后运行 `node scripts/import-bh3.mjs` 再构建。无需安装参考插件即可运行。图鉴详情和原图按需从米游社请求。

乐土默认按需在线取图，索引一小时后在下次查询时刷新。离线部署可在启动前设置 `BH3_GUIDE_DIR` 指向含 `dist/elysian-realm-index.json` 和 `data/` 的目录，例如本仓的 `Miao-Yunzai/plugins/Elysian-Realm-plugin/resources/ElysianRealm-Data`。主人发送 `#更新乐土攻略` 或 `#重装乐土攻略` 可重新读取索引。离线图片由部署方同步，消息指令不会改写插件代码或执行 Git 命令。

发送 `/崩三帮助` 查看国服舰长、体力、女武神、挑战记录和账号指令。使用 `#人律乐土攻略` 可免登录查询攻略。战绩接口参考 [bh3-plugin](https://github.com/QWEfcxzz/bh3-plugin)，攻略查询参考 [Elysian-Realm-plugin](https://github.com/zipated/Elysian-Realm-plugin)，图源与索引来自 [ElysianRealm-Data](https://github.com/MskTmi/ElysianRealm-Data)。
