# Gather Board（开发中）

每个 gathering 都有一个 Board 页面，页面上有几个工具，用 tab 切换：

| Tab | 状态 | 文件 |
|---|---|---|
| Icebreakers：破冰问题卡和多人游戏 | ✅ 第一版完成 | `public/board/icebreakers.js` |
| Next stop：饭后去哪儿，随机生成 | ✅ 第一版完成 | `public/board/nextstop.js` |
| Split：类似 Splitwise 的分账 | ✅ 第一版完成 | `public/board/split.js` + `split-calc.js` + `api/split.js` + `lib/splitstore.js` |
| Photos：照片动态 | ✅ 第一版完成 | `public/board/photos.js` + `api/photos.js` + `lib/blob.js` |

## 怎么打开

本地运行 `node dev-server.js`，然后打开：

- `http://localhost:3000/board.html`：演示 Board，使用假名单
- `http://localhost:3000/board.html#e-<gathering id>`：某个真实 gathering 的 Board，会读取这个 gathering 的标题和成员名单

主页面（`index.html`）上的入口在合并时添加。链接格式是 `/board.html#e-<id>`，只用成员链接，不能带 `~` 后面的 organizer key。

## 文件结构

```
public/board.html          外壳：顶部标题、tab、共享样式和工具函数（window.Board）
public/board/<模块>.js      每个工具一个文件，自己带 CSS
```

**现有的 `index.html`、5 个 `api/*.js` 和 `lib/` 里原有的文件都没有改动。** Board 新增了两个接口（`api/split.js`、`api/photos.js`）和三个 lib 文件（`lib/boardstore.js` 是 Board 共用的存储层，`lib/splitstore.js`、`lib/blob.js`）。`.gitignore` 加了本地测试数据：`.split-data.json`、`.photos-data.json`、`.photos-local/`。

## 模块约定（新模块照这个写）

```js
(() => {
  Board.add({
    id: 'split',                 // 必须和 board.html 里 TABS 的 id 一致
    mount(el, ctx) {             // el = tab 的内容区；ctx 见下
      el.innerHTML = '...';
      return () => { /* 切走 tab 时清理事件监听 */ };
    }
  });
})();
```

然后在 `board.html` 底部加一行 `<script src="/board/split.js" defer></script>`。tab 上的 "Soon" 标签会自动消失。

**`ctx` 提供的信息**
- `ctx.id`：gathering id。演示模式下为 `null`
- `ctx.demo`：是否为演示模式
- `ctx.title`：gathering 标题
- `ctx.people`：成员名字列表，包括 organizer 和所有填过回答的人
- `ctx.me`：当前浏览器对应的名字，未知时为 `null`
- `ctx.isAdmin`：当前用户是否为 organizer
- `ctx.event`：完整的公开 event 数据

**`Board` 提供的工具函数**

`esc()`（转义 HTML，所有用户输入都必须经过它）、`ic(name)` / `icons`（图标）、`toast()`、`copy(text)`（复制到剪贴板，成功返回 true）、`api(path, body)`、`ls`（localStorage）、`shuffle()`、`pick()`、`rand()`

**规则**（和项目原规则一致）
- 界面用英文
- 手机宽度 390px 时页面不能横向滚动
- 用户输入一律经过 `esc()` 再放进 HTML
- 不在代码里写任何 key
- 需要后端的模块，数据用**单独的 Redis key**（如 `split:<id>`），不要写进 `event:<id>`，避免多人同时写入时互相覆盖。直接用 `require('../lib/boardstore')('<模块名>')`，它会提供 `all / put / del` 三个函数

## Icebreakers 说明

- **Questions**：6 个卡组（Warm-up / Get to know you / Would you rather / Hot takes / Deeper talk / Most likely to），另有一个 Mix 模式，混合除 Deeper talk 以外的所有卡组。每张卡会随机指定一个人先回答。支持键盘 ← → 翻卡。卡组用完会自动重新洗牌。
- **Games**：15 个多人游戏。可以按人数、是否能在餐桌上玩、是否需要道具、时长筛选。"Pick a game for us" 会随机选一个。部分游戏可以抽题目，比如 Charades 的表演题、Categories 的类别加字母；需要保密的题目会先遮住，点一下才显示。
- **Who's here tonight**：名单来自 gathering 的成员。可以把没来的人设为不参加，也可以手动添加没有填表的人。名单只存在当前浏览器里。
- **修改内容**：直接编辑 `icebreakers.js` 顶部的 `DECKS` 和 `GAMES`，不需要后端。

## Next stop 说明

- **选项库**：40 个美国常见的饭后去处，分为 Chill、Lively、Active 三种氛围，比如 dessert、boba、karaoke、bar hopping、trivia night、bowling、escape room、在朋友家看电影等。
- **筛选**：氛围、每人预算（Free / Under $20 / Under $40 / Any，每个选项也标了大概的人均花费）、时长、地点（室内 / 户外 / 朋友家）、必须营业到很晚、免预约。点 Spin 后会有一个转动动画，最后停在一个结果上。
- **自动带入**：从真实 gathering 打开时，预算默认取 gathering 的预算。如果最终方案的结束时间在 9:30 PM 或更晚，会自动勾上 Open late。顶部还会显示区域、结束时间和餐厅名。标题文字会跟着聚会类型（`act`）变：吃饭是 "Dinner’s done. Now what?"，咖啡、电影等其他类型是 "What’s next after this?"。
- **Find nearby**：打开 Google Maps，搜索"关键词 near 区域"。用的是 Google 的 Maps URLs（普通跳转链接），不需要 API key，不调用任何 API，也不产生费用。去朋友家这类选项没有这个链接。
- **Save / Not tonight**：喜欢的可以收藏到 Shortlist；不想要的点 Not tonight，本次不再出现。Shortlist 可以一键复制成文字发到群聊。如果浏览器不允许复制，会直接显示这段文字，方便手动复制。
- **修改内容**：编辑 `nextstop.js` 顶部的 `IDEAS`，字段含义写在文件开头的注释里。

## Split 说明

**谁能做什么**

| 操作 | 谁可以 |
|---|---|
| 查看 | 有 Board 链接的任何人 |
| 记账 | 名单里的成员（填过表的人）和 organizer |
| 修改 / 删除一笔账 | 记这笔账的人，或 organizer |
| 记录还款 | 付款人或收款人本人；收款人记录的直接算作已确认 |
| 确认收款 | 收款人 |

所有规则都在服务器上检查，不靠前端控制。

从真实 gathering 打开时，第一笔账的名称会默认填成 "Dinner at <餐厅名>"；咖啡、酒吧、电影类型分别是 "Coffee at"、"Drinks at"、"Movie at"，其他类型只填地点名。

**分账方式**（每记一笔账时选一种）
- **Equally**：勾选参与的人，平均分。除不尽的几分钱固定分给前几个人，保证总数对得上。
- **Exact amounts**：给每个人填具体金额，加起来必须等于总额，页面上会实时显示还剩多少没分。
- **By item**：录入账单上的每道菜，点选谁吃了。几个人一起点的菜，在这几个人之间平分。税和小费有两种填法：
  - **Total from receipt**：直接填小票上的最终金额。总额和菜价合计之间的差额就是税和小费。
  - **Add tax & tip %**：填税率（比如纽约是 8.875%），小费选 15 / 18 / 20 / 22% 或自己填。总额自动算出来，不用填。小费按美国习惯，用**税前**的菜价合计来算。每个税额、小费额各自四舍五入到分。税率和小费比例会记在浏览器里，下次默认带上。服务器会重新计算一遍，总额对不上就拒绝保存。

  两种方式下，税和小费都按每个人点菜金额的比例分摊，所以每个人大约付"自己的菜价 ×（1 + 税率 + 小费比例）"。

**请客**
- 单道菜可以设置 "Treat from" 某个人，或者其他所有人。
- 也可以设置某个人这一整笔的份额由别人付，比如生日的人那份大家请。

**结算**
- 显示每个人的余额，并把转账次数简化到最少，比如 A 欠 B、B 欠 C，就直接变成 A 付 C。
- **只负责算账，不涉及付款**：页面上没有任何支付按钮或第三方链接，大家自己线下转账。
- 转账后，付款人点 "Mark as paid"，收款人再确认；也可以由收款人直接点 "Mark as received"。这只是一条记账记录，用来让余额归零。

**技术细节**
- 金额一律用整数"分"存储。算钱逻辑只写在 `split-calc.js` 一个地方，前端和后端共用，所以两边算出来的数字一定一样。
- 存储：每个 gathering 对应一个 Redis hash（`split:<id>`），每笔账、每条还款记录各占一个字段。多人同时记账不会互相覆盖。和 event 一样，90 天后过期。不需要新的环境变量，用的是现有的 Upstash Redis。
- 本地没有 Redis 时，数据存在运行目录下的 `.split-data.json`。
- 打开 Split 页面时，每 8 秒自动同步一次别人的改动；正在填写的表单不会被打断。
- 演示 Board（没有 gathering id）的数据只存在当前浏览器里，可以切换 "viewing as" 扮演不同的人来试用。

**已知限制（第一版）**
- 以名字作为身份。如果有人在主页面改了自己的名字，旧账单上显示的还是旧名字。
- 一笔账只能有一个付款人。
- "Treat from" 只能选一个人或其他所有人，不能任意选几个人。

## Photos 说明

**上线前 Murphy 需要做一次设置**（和指南 3.5 节连接 Upstash 的步骤类似）：
1. 在 Vercel 项目里打开 **Storage → Create → Blob**，把它连接到 gather-app。Vercel 会自动添加环境变量 `BLOB_READ_WRITE_TOKEN`，不用手动复制。
2. 重新部署（`npx vercel --prod`）。

没有完成这一步时，网站照常运行，Photos 里也能看到别人发的照片，只是不能上传，页面会提示"上传功能还没设置好"。**本地测试不需要任何设置**，照片会存到电脑上的 `.photos-local/` 文件夹。

**谁能做什么**

| 操作 | 谁可以 |
|---|---|
| 看 "Everyone with the link" 的帖子 | 有这个 gathering 链接的任何人 |
| 看 "Members only" 的帖子 | 名单里的成员（填过表的人）和 organizer |
| 发帖、点赞、评论 | 名单里的成员和 organizer |
| 修改帖子的可见范围、删除帖子 | 发帖人，或 organizer |
| 删除评论 | 评论的作者、帖子的作者，或 organizer |

所有规则都在服务器上检查。

**功能**
- 每个帖子最多 6 张照片，可以写一段说明。发帖时选择可见范围，之后可以在帖子右上角的 "⋯" 菜单里修改。
- 多张照片可以左右滑动查看，桌面上也有左右箭头。双击照片就能点赞。可以评论，评论超过 3 条时折叠。
- 照片在用户的浏览器里先压缩（长边最大 1600px），再重新存成 JPEG 上传。这样文件更小，而且会**去掉照片里的 GPS 位置等元数据**。iPhone 的 HEIC 格式通常会被浏览器自动转换。
- 每 10 秒自动同步别人的新帖、点赞和评论；有人正在输入评论时不会刷新页面。
- 删除帖子时，存储里的照片文件也会一起删除。
- 演示 Board 的照片只存在当前浏览器里，可以切换 "viewing as" 扮演不同的人来试用。

**技术细节**
- 帖子、点赞和评论存在 Redis hash（`photos:<id>`）里，每个点赞、每条评论单独占一个字段，多人同时点赞不会冲突。照片文件存在 Vercel Blob，路径是 `gather/<gathering id>/…`。
- 没有用 `@vercel/blob` npm 包，而是直接调用它背后的 HTTP 接口（`lib/blob.js`），请求格式按官方 2.9.0 版逐项核对过，保持项目不装依赖。

**已知限制（第一版）**
- 照片在 Vercel Blob 里是 "public" 文件，网址里带随机字符，猜不到。服务器只会把 "Members only" 帖子的照片网址给成员，但**如果有成员把照片网址直接转发出去，拿到网址的人可以打开那张照片**。
- 选了照片但没点 Share 时，照片还没上传，不会留下文件；如果上传到一半失败，已经传上去的那几张会留在存储里，不会显示出来。
- 每个 gathering 最多 200 个帖子、300 条评论。
