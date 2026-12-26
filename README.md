<h1 align="center">DreamSpirit · 梦灵</h1>

<p align="center">
  <b>用文字或语音记下梦境，随时回看，也可以请 AI 解读</b>
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue?style=flat-square">
</p>

<p align="center">
  <a href="README.en.md">English</a> ·
  <a href="docs/功能与视觉系统文档.md">功能文档</a> ·
  <a href="docs/AI-API-说明文档.md">AI 文档</a> ·
  <a href="docs/项目说明文档.md">项目说明</a>
</p>

---

## 什么是 DreamSpirit？

梦醒时，哪怕只记得一个画面，也可以先写下来，或用浏览器的语音听写把它说出来。等有了时间，再补上当时的心情、梦境的清晰度，以及它让你想起的现实经历。

DreamSpirit 会把这些记录按时间排列。你可以搜索日记、回看有相似线索的梦，也可以从洞察报告里了解自己经常记录的情绪和主题。记录、查询、导出和匿名共享审核都可以在未配置 AI 的情况下使用。

配置 AI 服务后，你可以选择解析某个梦，把它改编成短篇故事，或生成一幅画。解析提取的人物、地点、物品和动作会出现在元素图谱中。AI 解读仅供个人回顾。

当前版本是一个本地可运行的 **Next.js 全栈应用**，依赖 PostgreSQL 和独立的后台 Worker 进程。

### 快速启动

以下命令适用于首次使用 Docker Compose 的本地开发环境。环境要求和配置说明见[安装与运行](#安装与运行)。

```bash
git clone https://github.com/Xavier-Trump/DreamSpirit.git
cd DreamSpirit
npm install
cp .env.example .env.local
cp .env.local .env
npm run prisma:generate
docker compose up -d --wait
# 等 PostgreSQL 启动完成后，再初始化数据库
npx prisma db push
npm run prisma:seed
npm run dev
```

在另一个终端进入项目目录，运行 `npm run worker`，让后台进程处理梦境解析、故事和图片生成、匿名共享审核等任务。

打开 [http://localhost:3000](http://localhost:3000)，用邮箱和密码登录，或点击“体验示例日记”。示例账号由多人共用，请用个人账号记录私密内容和保存 API Key。启用演示模式后，登录页会提供只读的“访客浏览”入口。

## 页面预览

### 登录界面

<p align="center">
  <img src="docs/images/signin.png" alt="登录界面" width="820">
</p>

### 梦境总览

<p align="center">
  <img src="docs/images/dashboard.png" alt="梦境总览页面" width="820">
</p>

### 梦境记录与语音听写

<p align="center">
  <img src="docs/images/new-dream.png" alt="新建梦境页面" width="820">
</p>

### 梦境详情

<p align="center">
  <img src="docs/images/dream-detail.png" alt="梦境详情页面" width="820">
</p>

### 梦境时间轴

<p align="center">
  <img src="docs/images/timeline.png" alt="梦境时间轴页面" width="820">
</p>

### 元素图谱

<p align="center">
  <img src="docs/images/elements-graph.png" alt="梦境元素图谱页面" width="820">
</p>

### 洞察报告

<p align="center">
  <img src="docs/images/insights-report.png" alt="洞察报告页面" width="820">
</p>

### 共享梦境社区

<p align="center">
  <img src="docs/images/community.png" alt="共享梦境社区页面" width="820">
</p>

### 设置中心

<p align="center">
  <img src="docs/images/settings.png" alt="设置中心页面" width="820">
</p>

## 功能一览

### 记录

| 功能 | 详情 |
|---|---|
| 富文本编辑 | 基于 TipTap，支持基础格式化、列表和段落 |
| 语音听写 | 调用浏览器 Web Speech API，支持普通话、粤语和英文，不依赖后端 AI Key（可用性取决于浏览器支持） |
| 梦境标题 | 选填，留空保存时截取正文开头最多 24 个字符 |
| 结构化字段 | 梦境时间、情绪标签（多选 + 临时自定义）、清晰度 1-5 星、重复梦境标记、现实关联记录 |
| 自动保存 | 正文有内容时，停止输入 15 秒后自动保存。新建的日记先保存为草稿，编辑已有日记时保留原状态 |
| 手动保存 | 点击“保存梦境”或“保存变更”保存正式记录，已归档的日记会保留归档状态。也可以选择“保存草稿”或“转为草稿” |
| 保存并解析 | 配置 AI 后，点击“保存并解析”即可先保存日记，再提交解析任务。普通保存只写入日记 |

### AI 解析

| 能力 | 说明 |
|---|---|
| 象征解读 | 结合具体意象给出可能的象征含义 |
| 情绪分析 | 识别梦境中的情绪状态与变化 |
| 压力源识别 | 提取潜在的压力因素 |
| 主题标签 | 提炼主题，便于在洞察报告中比较出现频率 |
| 模式信号 | 标记正文中明确重复出现的经历模式 |
| 元素提取 | 提取人物、地点、物品、动作四类元素，用于绘制元素图谱 |

### 创意产出

| 类型 | 说明 |
|---|---|
| 故事生成 | 为单条梦境生成短篇故事或诗性散文，目标长度 300 至 500 个汉字 |
| 图片生成 | 将生成的画面用作日记封面。新图片优先保存到私有目录。无法下载的图片和已有的远程图片继续使用原链接，页面会提示链接可能过期 |

### 观察与分析

| 模块 | 说明 |
|---|---|
| 梦境总览 | 展示梦境总数、已解析数、重复梦境数和最近 6 条记录，可跳转时间轴查看全部 |
| 梦境详情 | 打开日记即可阅读原文，在“解读”“故事”和“画面”之间切换。点击“编辑梦境”或“继续写”即可修改记录。点击情绪标签或匹配到的关键词可查看时间轴。下方最多列出自己记录的 3 个相似梦境 |
| 时间轴 | 按日期分组，支持标题、正文、现实关联关键词搜索，以及日期范围、情绪、清晰度组合筛选 |
| 元素图谱 | SVG 交互式关系图，最多展示 14 个元素和 28 条共现关系。可从洞察报告直接定位到对应元素。节点大小对应出现次数，连线粗细对应共现梦境数。选中节点可查看关联元素及最多 3 条最近梦境，页面同时展示高频元素、类型统计和图内计数 |
| 洞察报告 | 展示梦境、已解析、重复梦境、现实关联总数，最多 8 个高频主题、10 个高频元素和 6 个压力模式，并提供截至最近一条记录所在月份的 6 个月趋势（按 UTC 统计）、情绪分布、常见主题对比和记录建议。情绪分布可跳转时间轴，高频元素可跳转图谱 |

### 社区与共享

| 功能 | 说明 |
|---|---|
| 匿名共享 | 在详情页预览脱敏后的标题和正文，检查将一同公开的标签，点击“确认提交匿名共享”后再送审 |
| 隐私脱敏 | 本地规则会隐藏标题和正文中识别出的邮箱、手机号、身份证号、链接、QQ 和微信号等信息 |
| 内容审核 | 对违法、暴力、隐私泄露或引流等内容进行拒绝或标记复核 |
| 梦境宇宙 | 从共享池选取 3-5 条公开梦境，需配置 AI 后生成连贯公共故事，目标长度 1800 至 2500 个汉字 |

### 导出与设置

| 功能 | 说明 |
|---|---|
| Markdown 导出 | 将全部日记导出为一个 Markdown 文件 |
| 打印 PDF | 提供专用打印报告页，可通过浏览器保存为 PDF |
| AI 配置 | 每个账号可单独设置 API Key。已保存的密钥不会以明文回显。服务商、模型和接口地址可在“高级设置”中修改 |
| 偏好管理 | 支持自定义增删情绪标签和主题规则 |
| 设置页导航 | 页内锚点直达 `#ai`、`#preferences` 和 `#account`，AI 配置提示统一跳转 `/settings#ai` |

## 安装与运行

### 前置条件

- **Node.js** 18.18 及以上，推荐使用当前的 LTS 版本
- **Docker Desktop**（自带 Docker Compose）或自行安装的 PostgreSQL。项目的 Compose 配置使用 PostgreSQL 16
- 2 GB 以上可用磁盘空间（含依赖和种子数据）

### 1. 克隆仓库

```bash
git clone https://github.com/Xavier-Trump/DreamSpirit.git
cd DreamSpirit
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

在项目根目录编辑 `.env.local`。以下是常用的配置项。

| 变量 | 必须 | 说明 |
|---|---|---|
| `DATABASE_URL` | 是 | PostgreSQL 连接字符串，使用本地 Docker 默认值即可 |
| `AUTH_SECRET` | 是 | 认证加密密钥，本地开发可用示例值 |
| `AUTH_URL` | 是 | 本地运行时填入 `http://localhost:3000` |
| `AI_PROVIDER` | 否 | 默认服务商标识为 `doubao`，请求地址由 `DOUBAO_ENDPOINT` 和 `DOUBAO_IMAGE_ENDPOINT` 指定 |
| `DOUBAO_API_KEY` | 否 | 可留空，启动后在设置页填写 |
| `DOUBAO_CHAT_MODEL` | 否 | 聊天/解析模型 ID |
| `DOUBAO_IMAGE_MODEL` | 否 | 图片生成模型 ID |
| `DOUBAO_ENDPOINT` | 否 | 聊天接口地址 |
| `DOUBAO_IMAGE_ENDPOINT` | 否 | 图片接口地址 |
| `STORAGE_MODE` | 否 | 当前仅支持 `local`，用于将可获取的新图片保存到私有本地目录 |
| `LOCAL_UPLOAD_DIR` | 否 | 私有图片目录，默认 `./tmp/uploads`。请将其设在 `public` 之外，确保 Web 服务和 Worker 共享同一目录 |
| `DEMO_MODE` | 否 | `false` 允许正常注册和写入 |

> AI 服务优先使用当前账号在设置页保存的配置，未设置的项目采用环境变量中的默认值。

Next.js 会读取 `.env.local`。为了让 Prisma 和独立运行的 Worker 也能使用这份配置，首次安装时请在项目根目录执行以下命令。

```bash
cp .env.local .env
npm run prisma:generate
```

复制会覆盖已有的 `.env`。以后修改 `.env.local` 时，请同步更新 `.env`，再重启 Web 服务和 Worker。

### 3. 启动数据库

```bash
docker compose up -d --wait
```

等 PostgreSQL 启动完成后再执行下一步。使用已有的 PostgreSQL 服务时，直接将 `DATABASE_URL` 指向对应的数据库即可。

### 4. 初始化数据库

```bash
npx prisma db push         # 同步数据库结构
npm run prisma:seed         # 导入体验数据
```

种子数据包含示例账号、多条梦境记录、解析结果、示例元素、共享梦境和一条梦境宇宙故事。

### 5. 启动服务

```bash
# 终端 1：启动 Web 服务
npm run dev

# 终端 2：启动异步任务 Worker
npm run worker
```

开发模式下 Next.js 支持热更新。生产环境建议先执行 `npm run build`，再运行 `npm run start` 和 `npm run worker`。

### Windows 一键启动

双击项目根目录下的 `start-preview.bat`。启动脚本会依次提示你选择访问方式和启动方式。首次运行时，请选择 **Initialize / Repair**。

脚本以 `.env.local` 为配置来源，首次运行时会从 `.env.example` 创建它。每次启动时，脚本都会将 `.env.local` 复制到 `.env`。

- **Quick Start**（日常使用）：复用已有数据库和构建产物。
- **Initialize / Repair**（首次运行 / 修复）：同步数据库、导入种子数据并重新构建。
- 访问方式可选仅本机或开放局域网访问。临时公网访问需要另行配置隧道工具。

## 项目架构

### 技术栈

| 层 | 技术 |
|---|---|
| 运行时 | Node.js 18.18+ |
| 前端框架 | Next.js 15 App Router |
| UI 库 | React 19 + TypeScript 5.9 |
| 编辑器 | TipTap 2.x 富文本 |
| 图标 | lucide-react |
| 样式 | CSS 自定义变量，夜蓝与暖金配色，响应式布局，打印样式 |
| 认证 | Auth.js v5 Credentials + bcryptjs |
| ORM | Prisma 5.22 |
| 数据库 | PostgreSQL |
| 校验 | zod |
| AI 服务 | 统一服务端 Provider，默认兼容豆包（火山方舟）chat / image 接口 |
| 异步任务 | 数据库驱动 Job Queue + Worker 轮询 |
| 文件存储 | 私有本地文件（`LOCAL_UPLOAD_DIR`，默认 `./tmp/uploads`） |

### 架构总览

```mermaid
graph TB
    subgraph Browser["浏览器"]
        UI["Next.js App Router<br/>React 19 + TypeScript"]
        Voice["Web Speech API<br/>语音听写"]
    end

    subgraph NextJS["Next.js 服务端"]
        API["API Routes<br/>auth / dreams / jobs / insights / community"]
        Lib["Service Layer<br/>dreams / ai-config / insights / community / share-moderation"]
    end

    subgraph Worker["Worker 进程"]
        Poll["Job Queue Polling"]
        AI["AI Provider<br/>对话与图片接口"]
        Proc["Job Processors<br/>analyze / story / image / moderate / universe"]
    end

    subgraph Data["持久化层"]
        PG["PostgreSQL<br/>Dream / Analysis / Element / Job / Story"]
        FS["File Storage<br/>本地文件"]
    end

    UI --> API
    Voice --> UI
    API --> Lib
    Poll --> Proc
    Lib --> PG
    API -->|"创建 Job"| PG
    Poll -->|"拉取 Job"| PG
    Proc --> AI
    Proc --> PG
    Proc --> FS
    UI -->|"轮询 GET /api/jobs/:id"| API
```

### 任务队列流程

```mermaid
sequenceDiagram
    actor U as 用户
    participant FE as 前端页面
    participant API as /api/dreams/:id/analyze
    participant DB as PostgreSQL
    participant W as Worker
    participant AI as AI Provider

    U->>FE: 点击「解析梦境」
    FE->>API: POST /api/dreams/:id/analyze
    API->>DB: INSERT Job (status=QUEUED)
    API-->>FE: { jobId, status: "queued" }

    loop 每 2.5 秒轮询，约 120 秒后停止
        FE->>API: GET /api/jobs/:id
        API->>DB: SELECT Job status
        API-->>FE: { status: "queued" | "running" }
    end

    W->>DB: SELECT QUEUED jobs
    W->>DB: UPDATE Job (status=RUNNING)
    W->>AI: chat/completions
    AI-->>W: 象征解读 / 情绪 / 元素
    W->>DB: INSERT DreamAnalysis + DreamElement
    W->>DB: UPDATE Job (status=SUCCEEDED)

    FE->>API: GET /api/jobs/:id
    API->>DB: SELECT Job
    API-->>FE: { status: "succeeded", output }
    FE-->>U: 刷新展示解析结果
```

### 页面信息架构

```mermaid
graph LR
    Start["/ 入口"] -->|"已登录"| App["/app 总览"]
    Start -->|"未登录"| SignIn["/sign-in 登录"]
    SignIn --> SignUp["/sign-up 注册"]

    App --> New["/dreams/new<br/>新建梦境"]
    App --> Detail["/dreams/[id]<br/>详情 / 编辑 / AI 动作"]
    App --> Timeline["/timeline<br/>时间轴筛选"]
    App --> Elements["/elements<br/>元素图谱"]
    App --> Insights["/insights<br/>洞察报告"]
    App --> Community["/community<br/>共享社区"]
    App --> Settings["/settings<br/>设置中心"]
    Detail --> Print["/exports/print<br/>打印报告"]
```

登录后由 `components/app-shell.tsx` 提供侧边导航，入口依次为“我的日记、记录梦境、时间轴、元素图谱、洞察报告、共享梦境、设置”。窄屏下导航收拢到菜单按钮，侧栏底部显示账号或访客身份与只读状态。

### 架构原则

1. **前端不直连大模型。** 浏览器只请求本项目 API，不解密也不保存真实 API Key。
2. **AI 调用走服务端任务队列。** 解析、故事、图片、共享审核和宇宙故事均以 `Job` 入队，由 Worker 异步执行并持久化结果。
3. **数据持久化。** PostgreSQL 保存日记、解析、故事、图片地址、元素、共享状态、审核记录和任务状态。
4. **用户级 AI 配置。** 每个用户可在设置页保存自己的 API Key 与模型配置，环境变量作为全局兜底。
5. **本地存储优先。** 日记数据默认保存在本机 PostgreSQL，调用外部 AI 服务时会将所需的梦境内容发送给服务商。

### 目录结构

```text
app/              App Router 页面与 API 路由
│  api/           REST API 端点（auth, dreams, jobs, insights, community, settings）
│  sign-in/       登录页
│  sign-up/       注册页
│  start/         清理登录 Cookie 并跳转至登录页
components/       UI 组件（表单、图谱、语音听写、共享审核等）
│  auth/          认证相关组件
docs/             项目文档
lib/              服务层
│  ai/            AI Provider 实现
│  jobs/          任务处理器
│  ai-config.ts   AI 配置读写
│  auth.ts        认证配置
│  community.ts   社区与共享
│  dreams.ts      梦境 CRUD
│  insights.ts    洞察聚合
│  prisma.ts      Prisma 客户端
│  share-moderation.ts  共享审核与脱敏
│  storage.ts     文件存储
│  utils.ts       工具函数
prisma/           Prisma Schema 与 Seed 数据
public/           静态资源与品牌素材
│  uploads/        旧版图片目录（保留并受保护，供兼容读取）
types/            TypeScript 类型扩展
worker/           后台任务处理入口
```

### API 总览

#### 账号

| 方法 | 路径 | 说明 |
|---|---|---|
| `POST` | `/api/auth/register` | 注册新账号 |
| `DELETE` | `/api/account` | 注销个人账号，或重置体验账号数据 |
| `GET` / `PUT` | `/api/settings/ai-config` | AI 配置读写 |
| `GET` / `PUT` | `/api/settings/dream-preferences` | 情绪标签与主题规则 |

#### 梦境

| 方法 | 路径 | 说明 |
|---|---|---|
| `POST` / `GET` | `/api/dreams` | 创建 / 列表 |
| `GET` / `PATCH` / `DELETE` | `/api/dreams/:id` | 详情 / 更新 / 删除 |
| `GET` | `/api/dreams/export` | 全量 Markdown 导出 |

#### 后台任务

提交任务成功后会收到 `{ jobId, status }`。使用 `jobId` 查询任务进度和结果。

| 方法 | 路径 | 说明 |
|---|---|---|
| `POST` | `/api/dreams/:id/analyze` | 解析梦境 |
| `POST` | `/api/dreams/:id/story` | 生成故事 |
| `POST` | `/api/dreams/:id/image` | 生成图片 |
| `POST` | `/api/dreams/:id/share` | 确认后提交匿名共享 |
| `POST` | `/api/dreams/:id/transcribe` | 提交录音转写占位任务，返回任务 ID |
| `GET` | `/api/jobs/:id` | 查询任务状态 |

#### 洞察与社区

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/insights/summary` | 洞察报告数据 |
| `GET` | `/api/community/dreams` | 公开共享池 |
| `POST` | `/api/community/universe` | 生成梦境宇宙 |

### 后台任务类型

| 类型 | 输入 | 输出 |
|---|---|---|
| `ANALYZE_DREAM` | 梦境标题、正文、情绪、清晰度 | 象征解读、情绪分析、压力源、主题、元素 |
| `GENERATE_STORY` | 梦境全文 | 短篇故事（目标 300 至 500 个汉字） |
| `GENERATE_IMAGE` | 图片提示词 | `imageUrl` 包含私有图片路径或远程链接 |
| `MODERATE_SHARE` | 梦境原文 | 脱敏文本 + 审核结果 |
| `GENERATE_UNIVERSE` | 3-5 条公开梦境 | 公共故事（目标 1800 至 2500 个汉字） |
| `TRANSCRIBE` | 音频 | 仅返回占位提示，保留原文 |

任务默认最多执行 3 次（含首次执行，失败后最多重试 2 次），超限后标记为 `FAILED`。

前端 `lib/poll-job.ts` 每 2.5 秒查询一次任务，最多等待约 120 秒。超时后页面停止轮询并提示稍后刷新或检查 Worker，已经入队的任务不会被取消，Worker 仍可在后台执行并持久化结果。

## 使用模式

| 模式 | 访问方式 | 适用场景 |
|---|---|---|
| **本机运行** | `http://localhost:3000` | 使用默认配置时，日记保存在本机数据库。调用外部 AI 服务需要联网 |
| **局域网** | `http://<你的局域网IP>:3000` | 同一 Wi-Fi 下其他设备访问 |
| **隧道** | 通过 Cloudflare Tunnel / ngrok 等工具 | 临时远程访问 |

> 局域网模式下如无法访问，需在 Windows 防火墙中放行 Node.js 或端口 `3000`。

## 视觉系统

界面采用**夜蓝与暖金**的配色风格：夜蓝背景与深色面板承载内容，暖金用于主要按钮、选中状态和清晰度，浅蓝用于链接与图谱高亮。登录页和“我的日记”使用大幅梦境封面图，正文卡片保持低装饰和清晰层级。

颜色令牌、布局、响应式与打印规则以 `app/globals.css` 为准，详见 [功能与视觉系统文档](docs/功能与视觉系统文档.md)。

## 文档

| 文档 | 内容 |
|---|---|
| [项目说明文档](docs/项目说明文档.md) | 项目概述、评分点映射、数据流、创新点、演示建议 |
| [功能与视觉系统文档](docs/功能与视觉系统文档.md) | 页面结构、功能流程、交互状态、色彩与布局系统 |
| [AI API 说明文档](docs/AI-API-说明文档.md) | Provider 配置、任务队列、审核机制、API 汇总 |

## 参与贡献

请先按照[安装与运行](#安装与运行)中的步骤配置环境、初始化数据库，并在两个终端分别运行 `npm run dev` 和 `npm run worker`。

开发时推荐使用 Node.js 24 LTS，以满足代码检查工具的版本要求。提交前运行 `npm run lint`，修复所有错误和警告，再运行 `npm run build` 验证生产构建。

欢迎提交 Issue 和 Pull Request。

## 开源许可

[MIT](LICENSE)

---

DreamSpirit 是独立的第三方开源项目，与任何商业 AI 服务商无关，仅供个人学习、研究和自我探索使用。使用 AI 功能时，请遵守相应服务商的 API 使用条款。
