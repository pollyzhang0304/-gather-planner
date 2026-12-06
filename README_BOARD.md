# Gathering Board：做了什么，怎么做的

## 这是什么

Gather 现在只负责"把饭约定下来"。Board 补上了约好之后的部分：同一个 gathering 的人在饭桌上、饭后和散场后可以一起用的四个工具。

| 工具 | 用途 |
|---|---|
| **Icebreakers** | 破冰问题卡和多人游戏，冷场时用 |
| **Next stop** | 吃完饭去哪儿：从美国常见的饭后活动里随机抽一个 |
| **Split** | 类似 Splitwise 的分账 |
| **Photos** | 类似 Instagram 的照片动态，只有这次聚会的人能看到 |

每个 gathering 有自己的 Board，链接是 `/board.html#e-<gathering id>`。不带 id 打开时是一个演示 Board，用假名单，可以随便试。

## 整体思路

**1. 做成独立页面，不改原来的网站**

Board 是一个单独的页面（`public/board.html`），没有改原来的 `index.html`、5 个 API 和 `lib/` 里原有的文件。这样我可以单独开发，不会和大家正在改的主页面冲突。合并时，只需要在主页面上加入口链接。

**2. 每个工具是一个独立模块**

`board.html` 是外壳，提供顶部标题、tab 切换、共享样式和一些工具函数（`window.Board`）。每个工具是 `public/board/` 下的一个 JS 文件，用 `Board.add({ id, mount })` 注册自己。所以：
- 四个工具可以分别开发、分别测试，以后也可以单独删掉或替换。
- 想加新工具，写一个新文件、加一个 tab 就行，写法见 `BOARD.md` 的"模块约定"。

**3. 沿用主网站的"无账号"身份**

主网站不需要注册，靠浏览器的 localStorage 认人：填过表的成员存有 `memberId` 和 `editKey`，organizer 存有 `adminKey`。Board 直接读同一份数据：
- 在主页面填过表的人，打开 Board 时自动被认出来，不需要再登录。
- 只有名单里的人（填过表的成员和 organizer）能记账、发照片、点赞和评论。这些权限都在服务器上检查，不靠前端控制。

**4. 遵守项目原有规则**

界面全英文；手机宽度 390px 时不横向滚动；所有用户输入经过 `esc()` 再放进 HTML；代码里不写任何 key；不加 npm 依赖。

## 每个工具是怎么做的

**Icebreakers：不用 AI，也不需要后端**
- 预先录入了 6 个问题卡组和 15 个多人游戏，都写在 `icebreakers.js` 顶部，想改内容直接改文字。
- 游戏可以按人数、能不能在餐桌上玩、要不要道具、时长来筛选。

**Next stop：随机推荐 + Google Maps 链接**
- 预先录入了 40 个美国常见的饭后活动，比如甜品、奶茶、KTV、酒吧、trivia、保龄球、密室、去朋友家看电影。可以按氛围、人均预算、时长、室内外筛选，点 Spin 随机抽一个。
- 从真实 gathering 打开时，自动读取这次的预算和结束时间。比如饭局 9:30 PM 以后才结束，就只推荐营业到很晚的地方。
- "Find nearby" 用的是 Google Maps 的普通搜索链接，不需要 API key，也不产生费用。

**Split：分账**
- 三种分法：
  - 平均分
  - 每人填具体金额
  - 按菜认领：可以填小票总额，也可以按税率和小费比例自动算
- 支持请客：某道菜由别人付，或者某个人这一整笔由大家请。
- 自动把转账次数减到最少。只负责算账，不放任何支付链接。
- 金额一律用整数"分"计算，避免小数误差。算钱的代码只有一份（`split-calc.js`），前端和服务器共用，两边算出来的数字一定一样。
- 数据存在现有的 Upstash Redis 里，用单独的 key（`split:<id>`），每笔账单独一个字段，多人同时记账不会互相覆盖。不需要新的设置。

**Photos：照片动态**
- 每个帖子最多 6 张照片，可以选"有链接的人都能看"或"只有成员能看"。支持点赞、双击点赞和评论。
- 照片在用户的浏览器里先压缩再上传，文件更小，同时会去掉照片里的 GPS 位置信息。
- 照片文件存在 Vercel Blob，帖子、点赞和评论存在 Redis。为了不加 npm 依赖，我没有用 `@vercel/blob` 包，而是直接调用它背后的 HTTP 接口，请求格式和官方 2.9.0 版逐项核对过。

## 怎么测试的

- **算钱逻辑**：用 Node 写了单元测试，包括 3000 组随机账单，检查每笔账分完后加起来正好等于总额、余额加起来为 0、简化后的转账能把所有人的余额清零。
- **权限**：逐个测试了不在名单里的人、普通成员、organizer 能做什么、不能做什么。
- **照片上传**：用一个模拟的 Blob 服务器检查上传和删除请求的格式。
- **页面**：用无头 Chrome 在电脑宽度和手机宽度（390px）下把每个功能走了一遍，确认没有横向滚动，控制台没有报错。

## 文件清单

把 `gather-app/` 下的文件复制到项目里，路径保持一样。全部是新文件，不会覆盖现有文件。

```
public/board.html              外壳：标题、tab、共享样式、工具函数
public/board/icebreakers.js    Icebreakers
public/board/nextstop.js       Next stop
public/board/split.js          Split 的界面
public/board/split-calc.js     Split 的算钱逻辑（前端和服务器共用）
public/board/photos.js         Photos 的界面
api/split.js                   Split 的接口
api/photos.js                  Photos 的接口
lib/boardstore.js              Board 共用的存储（Redis；本地没有 Redis 时存成文件）
lib/splitstore.js              Split 的存储
lib/blob.js                    照片存储（Vercel Blob；本地存在电脑上）
BOARD.md                       详细说明：每个功能的规则、权限、技术细节、已知限制
```

`.gitignore` 需要加三行（本地测试时生成的数据）：

```
.split-data.json
.photos-data.json
.photos-local/
```

## Board 依赖主网站的哪些东西

合并时如果主网站改过下面这些，Board 也要跟着改：

- **链接格式**：`#e-<id>` 是成员链接，`#e-<id>~<key>` 是 organizer 链接。Board 的 "Back to plan" 按钮会回到 `/#e-<id>`。
- **localStorage**：`gather.member`（每个 gathering 的 `memberId`、`editKey`）和 `gather.admin`（每个 gathering 的 `adminKey`）。
- **`GET /api/event?id=<id>&admin=<key>`** 返回的字段：`title`、`area`、`budget`、`organizerName`、`responses`（每项里的 `name`、`memberId`）、`final`（`restaurant.name`、`end`）、`isAdmin`，以及可选的 `act`（聚会类型）。
- **服务器端**：`lib/store.js` 的 `getEvent()`。gathering 数据里需要有 `adminKey`、`organizerName`，`responses` 以 `memberId` 为键，每项带 `editKey`。另外还用到 `lib/http.js` 的 `send`、`body`、`query`。

## 本地试用

```
node dev-server.js
```

- http://localhost:3000/board.html ：演示 Board
- http://localhost:3000/board.html#e-<gathering id> ：某个真实 gathering 的 Board

本地不需要任何设置。照片会存在电脑上的 `.photos-local/` 文件夹里。

## 部署到 Vercel

Murphy 的正式网站，或者同学自己的 Vercel 测试项目，都按下面的步骤做。设置是**每个 Vercel 项目各自独立的**，在谁的项目上部署，就在谁的项目里做一次。

1. **Redis（Split 和 Photos 的数据要用）**：和主网站用的是同一个 Upstash Redis，不需要新设置。只要这个 Vercel 项目已经连好 Upstash，主网站能正常保存 gathering，Board 就能用。如果没连，主网站和 Board 的数据都存不住，按 `TEAM_GUIDE.md` 第 3.5 节连接。
2. **Blob（Photos 存照片要用）**：在这个 Vercel 项目里打开 **Storage → Create → Blob**，连接到这个项目。Vercel 会自动加上环境变量 `BLOB_READ_WRITE_TOKEN`，不用手动复制。
3. 重新部署：`npx vercel --prod`

不做第 2 步，网站也能正常运行，只是 Photos 不能上传照片，页面上会提示还没设置好。

**注意**：每个 Vercel 项目的数据是分开的。在 A 网站上创建的 gathering，在 B 网站上打不开，Board 也一样。测试时，从哪个网站创建的 gathering，就在哪个网站打开它的 Board。海报上的二维码会自动用当前网站的地址。
