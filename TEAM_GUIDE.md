# Gather 团队指南：本地修改、Vercel 部署、API 配置

正式网站：**https://gather-app-sandy.vercel.app**（Murphy 的 Vercel 账号）

这份文档分三部分：
1. 在自己电脑上运行和修改网站
2. 用 Vercel 部署（Murphy 用的方法）
3. 在 Vercel 里配置 API（OpenAI / Gemini / OpenStreetMap / 数据库）

配套文件：
- `gather-app.zip`：完整代码（不含任何 key）
- `GATHER_FOR_AI.md`：给 AI 读的项目说明和全部源码。把它发给你的 AI（Claude、ChatGPT、Cursor 都行），AI 就能理解项目并帮你改。

---

## 第一部分：在自己电脑上运行和修改

### 1. 准备（只做一次）
- 安装 **Node.js**：打开 https://nodejs.org ，下载 **LTS** 版本，一路点"继续"。
- 解压 `gather-app.zip`，把 `gather-app` 文件夹放到**桌面**。

### 2. 启动网站
**Mac：** 打开"终端"（Cmd + 空格，搜 Terminal），输入：
```
cd ~/Desktop/gather-app
node dev-server.js
```
**Windows：** 打开 `gather-app` 文件夹，在地址栏输入 `cmd` 回车，再输入 `node dev-server.js`。

看到 `Gather running at http://localhost:3000` 后，浏览器打开 **http://localhost:3000** 即可。

- 停止：在终端按 **Ctrl + C**。
- 改完代码后：先 Ctrl + C，再运行一次 `node dev-server.js`，然后刷新浏览器。
- 常见错误：`cd: no such file or directory` 说明路径不对。输入 `cd `（cd 后面有空格），把文件夹拖进终端窗口，回车即可。

### 3. 本地需不需要 API key？
不需要，什么都不填也能跑完整个流程：

| 情况 | 效果 |
|---|---|
| 什么都不填 | 餐厅来自 OpenStreetMap（真实数据），排序用规则 |
| 想离线测试或避免服务器繁忙 | 在 `gather-app` 里新建 `.env` 文件，写一行 `PLACES_PROVIDER=demo`，餐厅会变成标有 "(demo)" 的假数据 |
| 想测试 AI 排序 | 去 https://aistudio.google.com/apikey 申请**自己的免费 Gemini key**，在 `.env` 里写 `GEMINI_API_KEY=你的key` |

`.env` 示例（参考 `.env.example`）：
```
PLACES_PROVIDER=demo
GEMINI_API_KEY=
CONTACT_EMAIL=你的邮箱
```
`.env` 已经在 `.gitignore` 里，**不要把它发给任何人**。

### 4. 模拟多人使用
1. 在 http://localhost:3000 点 **Create a gathering** 创建一个聚会。
2. 复制成员链接，在**无痕窗口**（Chrome 按 Cmd + Shift + N）里打开，扮演成员 A。
3. 再开一个无痕窗口，或者换一个浏览器，扮演成员 B。
4. 回到组织者页面，点 **Close answers and get 5 restaurants**，再选择一家餐厅和一个时间并确认，生成海报。

### 5. 改哪个文件？

| 想改什么 | 文件 |
|---|---|
| 页面样式、文字、按钮、海报 | `public/index.html` |
| 搜餐厅的逻辑（OpenStreetMap / Google） | `lib/places.js` |
| AI 提示词、换模型 | `lib/ai.js` |
| 时间重叠计算、规则排序 | `lib/logic.js` |
| 后端接口（创建、提交、结束收集、确认方案） | `api/*.js` |

用 AI 帮忙改：把 `GATHER_FOR_AI.md` 发给 AI，然后告诉它你想改什么，比如"把海报背景换成粉色"或"成员可以填出发地点"。让它返回**完整的修改后文件**，你用这些文件替换原文件，再重启 `node dev-server.js` 测试。

### 6. 改好后怎么上线
网站部署在 Murphy 的 Vercel 账号上。流程是：
1. 在自己电脑上测试没问题。
2. 把**改过的文件**发给 Murphy，并说明每个文件放在哪个文件夹（比如 `lib/places.js`）。
3. Murphy 替换文件后运行 `npx vercel --prod`，正式网站随即更新。

注意：发给 Murphy 的文件里不能有 `.env`、`.env.local` 和 `.vercel` 文件夹。

想自己先在网上试？可以用第二部分的方法部署到**你自己的** Vercel 账号，会得到一个属于你的测试网址，不会影响正式网站。

---

## 第二部分：用 Vercel 部署（不需要 GitHub）

Vercel 免费托管网站，并在服务器上运行我们的 API。以下是 Murphy 部署的步骤。

### 1. 第一次部署
在终端输入：
```
cd ~/Desktop/gather-app
npx vercel login
```
- 选 **Continue with Email**（或 GitHub）登录，到邮箱或浏览器里点确认。
- 如果终端显示一个链接（`vercel.com/oauth/device?user_code=...`），打开它，确认验证码后点 **Confirm**。

登录后输入：
```
npx vercel
```
依次回答：
| 问题 | 回答 |
|---|---|
| Set up and deploy? | `Y` |
| Which scope? | 回车 |
| Link to existing project? | 第一次部署选 `N`；以后换了新文件夹选 `Y`，项目名填 `gather-app` |
| Project name? | 回车（默认 gather-app） |
| In which directory is your code located? | 回车 |
| Want to modify these settings? | `N` |
| Pull environment variables into .env.local? | `Y` 或 `N` 都可以 |

完成后会显示网址，比如 `https://gather-app-xxxx.vercel.app`。

### 2. 以后每次更新
```
cd ~/Desktop/gather-app
npx vercel --prod
```
`--prod` 表示更新正式网址；不加的话只会生成一个预览网址。

### 3. 常见问题
| 现象 | 解决 |
|---|---|
| `No existing credentials found` | 先运行 `npx vercel login` |
| `You are deploying your home directory` | 选 **no**！说明还没 `cd` 进 gather-app 文件夹 |
| 部署成功但网页还是旧的 | 确认用的是 `npx vercel --prod`，然后强制刷新（Cmd + Shift + R） |
| 改了环境变量但没生效 | 环境变量只在**重新部署后**生效，再运行一次 `npx vercel --prod` |

---

## 第三部分：在 Vercel 里配置 API

所有 key 都只放在 Vercel 的 **Environment Variables** 里，代码里没有任何 key。朋友打开网站时，用的是服务器上的 key，看不到 key 本身。

### 怎么添加环境变量
1. 打开 https://vercel.com ，进入 **gather-app** 项目。
2. 点左边栏 **Environment Variables**（或者 Settings → Environment Variables）。
3. 点 **Add**：
   - **Type**：key 一类的选 **Secret**，邮箱这类不敏感的选 Config 也可以。
   - **Key**：变量名（见下表），**Value**：对应的值。
   - 点 **+ Add new variable** 可以一次加多个。
   - **Environments**：勾选 Production 和 Preview（有 Development 也勾上）。
4. 点 **Save**。
5. **一定要重新部署**：在终端运行 `npx vercel --prod`。

### 需要的变量

| 变量名 | 必须吗 | 作用 / 从哪来 |
|---|---|---|
| `KV_REST_API_URL`、`KV_REST_API_TOKEN` | **必须** | 数据库，保存大家的回答。按下面"数据库"一节添加，会自动生成 |
| `CONTACT_EMAIL` | 建议 | 你的邮箱。OpenStreetMap 要求调用它的应用留下联系方式 |
| `OPENAI_API_KEY` | 三选一（AI） | OpenAI key，比如 CBS 给的。设置后优先使用 |
| `OPENAI_MODEL` | 可选 | 默认 `gpt-4o-mini` |
| `OPENAI_BASE_URL` | 可选 | 只有 key 附带专用网址时才填 |
| `GEMINI_API_KEY` | 三选一（AI） | 免费，https://aistudio.google.com/apikey |
| `ANTHROPIC_API_KEY` | 三选一（AI） | Claude，需要预充值 |
| `PLACES_PROVIDER` | 可选 | `osm`（默认，OpenStreetMap）、`demo`（假数据）、`google` |
| `GOOGLE_PLACES_API_KEY` | 可选 | 想要星级评分时用，需要绑卡 |

AI 的使用顺序：有 OpenAI key 就用 OpenAI；没有就用 Gemini；再没有就用 Claude；都没有就用规则排序，网站照样能用。

### 数据库（Upstash Redis，免费）
没有数据库的话，网上的版本保存不了回答。
1. Vercel 项目里点左边栏 **Storage**。
2. 点 **Create Database**，选 **Upstash**（右边有箭头的那个），注意**不要选单独写着 "Redis" 的那一项**。
3. 选 **Upstash for Redis**，方案选 **Free**，区域选 US East，点 **Create**。
4. 在 **Connect Project** 里选 gather-app，勾上 Production 和 Preview，确认。
5. 运行 `npx vercel --prod`。
6. 检查：在 Environment Variables 里能看到 `KV_REST_API_URL` 或 `UPSTASH_REDIS_REST_URL`，就说明连上了。

### OpenStreetMap（餐厅数据）
不需要申请，也不需要 key。代码会自动在 4 个公共服务器之间轮换，如果都忙，页面会提示稍后再试。

### 费用
| 服务 | 费用 |
|---|---|
| Vercel Hobby | 免费 |
| Upstash Redis Free | 免费 |
| OpenStreetMap | 免费 |
| Gemini | 有免费额度，不用绑卡 |
| OpenAI（CBS key） | 从 CBS 给的额度里扣，每次 "Close answers" 大约零点几美分 |

只有组织者点 **Close answers and get 5 restaurants** 时才会调用 AI。成员填写、看页面都不消耗额度。

---

## 安全规则（所有人必读）
1. **key 不能出现在**：代码、群聊、截图、markdown 文件里，也不能发给 AI。
2. 不要分享这些文件：`.env`、`.env.local`、`.vercel/`。
3. 组织者链接里带 `~` 后面那一串，是管理权限，**只有组织者自己保存**。发到群里的只能是成员链接（`#e-xxxx`，没有 `~`）。
4. 怀疑 key 泄露了：马上到对应网站删掉这个 key，生成新的，在 Vercel 里更新，然后重新部署。
