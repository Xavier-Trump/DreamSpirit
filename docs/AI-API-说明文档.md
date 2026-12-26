# DreamSpirit AI API 说明文档

DreamSpirit 由 Next.js 服务端接收请求，使用 PostgreSQL 保存任务，再由独立的后台进程（Worker）调用 AI 服务并写入结果。当前架构与赛题要求的纯前端单页应用仍有差距。

## 接入原则

- 记录、编辑、筛选、导出日记和匿名共享审核都可以独立于 AI 使用。普通保存和自动保存只写入日记。
- 用户主动请求解析、故事、图片或梦境宇宙时，浏览器向 DreamSpirit 提交任务。服务端返回任务 ID 和初始状态，前端据此查询进度。
- Worker 调用外部服务时，会将相应的梦境内容发送到配置的接口。匿名共享的预览和审核都由服务端按本地规则完成。
- 设置页显示“AI 设置已保存。”表示配置已写入数据库。服务是否可用，需要通过实际任务验证。

## 配置来源与优先级

### 1. 用户级配置（`/settings#ai`）

设置页默认显示 API Key 输入框和配置状态。展开“高级设置”可修改服务商标识（`provider`）、聊天模型（`chatModel`）、图片模型（`imageModel`）及两个接口地址（`chatEndpoint`、`imageEndpoint`）。

用户在浏览器中输入密钥后，表单通过 `PUT /api/settings/ai-config` 提交给服务端。服务端将配置保存到 `UserAiConfig`，响应中的密钥信息仅包含配置状态和掩码。提交成功后，页面清空密钥输入框。多人共用的体验账号请勿保存个人密钥。

[账号配置](../lib/ai-config.ts) 的优先级取决于读取和保存时的字段值。

- **读取配置**　逐项优先使用当前账号的非空值，缺少的字段从运行进程的环境变量读取。提交生成任务时，服务端对 AI 配置只检查 `apiKey` 是否有值。Worker 执行任务时会重新读取配置。
- **保存密钥**　省略 `apiKey` 或将其留空时，服务端保留账号现有的密钥。若账号尚无配置或密钥为 `null`，则会把当时的环境密钥写入账号配置。之后修改环境变量时，已写入的非空账号密钥仍优先生效。

### 2. 环境变量（`.env.local`）

`AI_PROVIDER` 可选，默认值为 `doubao`。当前实现按配置的接口地址和模型发送请求，单独修改服务商标识不会切换调用协议。Web 服务和 Worker 需要能读取各自所需的配置，启动步骤见 [安装与运行](../README.md#安装与运行)。

```env
AI_PROVIDER="doubao"
DOUBAO_API_KEY=""
DOUBAO_CHAT_MODEL="ep-20260130043458-8fvmf"
DOUBAO_IMAGE_MODEL="doubao-seedream-4-5-251128"
DOUBAO_ENDPOINT="https://ark.cn-beijing.volces.com/api/v3/chat/completions"
DOUBAO_IMAGE_ENDPOINT="https://ark.cn-beijing.volces.com/api/v3/images/generations"
```

请勿将真实密钥写入仓库、文档或截图。

## 任务队列架构

### 数据模型

`Job` 保存任务类型、输入（`payload`）、状态、尝试次数、下次可执行时间（`runAfter`）、输出（`output`）和错误（`error`）。解析、故事、素材和共享记录分别写入下表所列的业务表。字段定义见 [Prisma 数据模型](../prisma/schema.prisma)。

### 任务状态与重试

在单独的终端运行 `npm run worker`。[Worker](../worker/run-jobs.ts) 按创建时间从早到晚，每批最多读取 5 个已到执行时间的 `QUEUED` 任务，依次处理。队列中没有可执行任务时，等待 4 秒再查询。

```text
QUEUED → RUNNING
           ├─ 执行成功 → SUCCEEDED
           ├─ 失败且仍可重试 → QUEUED
           └─ 失败且次数耗尽 → FAILED
```

每次进入 `RUNNING` 时，`attempts` 加 1。任务默认最多执行 3 次。第一次和第二次失败后，分别等待至少 30 秒和 60 秒再试。第三次失败后，任务转为 `FAILED`。进入重试队列时，任务 ID 保持不变。

数据库使用大写状态，接口返回小写的 `queued`、`running`、`succeeded` 或 `failed`。重试后即使任务成功，`error` 也可能保留上次失败的原因。判断结果时请以 `status` 为准。详见 [任务状态与重试逻辑](../lib/jobs.ts)。

## 任务类型与触发条件

| JobType | 触发入口 | 执行方式 | 输出位置 |
| --- | --- | --- | --- |
| `ANALYZE_DREAM` | `POST /api/dreams/:id/analyze` | `analyzeDream` + `extractElements` | `DreamAnalysis`、`DreamElement` |
| `GENERATE_STORY` | `POST /api/dreams/:id/story` | `generateStory` | `DreamStory` |
| `GENERATE_IMAGE` | `POST /api/dreams/:id/image` | `generateImage` | `DreamAsset` |
| `MODERATE_SHARE` | `POST /api/dreams/:id/share` | 本地规则审核与脱敏 | `SharedDream`、`ModerationReview` |
| `GENERATE_UNIVERSE` | `POST /api/community/universe` | `generateUniverseStory` | `UniverseStory` |
| `TRANSCRIBE` | `POST /api/dreams/:id/transcribe` | 返回固定提示，保留日记正文 | `DreamAsset`、`Job.output` |

梦境标题选填。表单在保存时会用正文开头最多 24 个字符补全空标题。解析、故事、图片和审核任务的 `payload` 只包含梦境 ID。Worker 在执行时读取日记的最新内容。

- **保存并解析**　先保存日记，再提交解析任务。已归档的记录保留 `ARCHIVED`，其余记录保存为 `ACTIVE`。即使解析提交失败，仍可在详情页打开已保存的日记并重新提交。
- **单独生成**　在详情页的“解读”“故事”“画面”中点击对应按钮，分别提交解析、故事或图片任务。
- **匿名共享**　点击“匿名共享”展开预览，点击“确认提交匿名共享”才会提交审核。详见[本地共享审核与脱敏](#本地共享审核与脱敏)。
- **梦境宇宙**　在“共享梦境”中勾选 3–5 条公开记录，再点击“生成共享宇宙”。
- **语音听写**　编辑器使用浏览器的 Web Speech API，支持普通话、粤语和英语，具体取决于浏览器。听写无需应用的 AI Key，也不会调用服务端转写接口。

## Provider 能力

[服务端调用实现](../lib/ai/provider.ts) 使用 `Authorization: Bearer <API Key>` 访问配置的聊天或图片接口。聊天请求包含 `model` 和 `messages`，从 `choices[0].message.content` 读取文本并去掉首尾空白。响应为空、请求出错或结构化结果校验失败时，本次执行失败，Worker 按重试规则处理。

解析和元素提取会从回复中截取 JSON 对象，解析后用 Zod 校验字段类型。缺失的数组字段默认为 `[]`。下文提到的字数、去重和条目上限由提示词约定，代码只校验相应的数据结构。

### 1. 梦境解析（`aiProvider.analyzeDream`）

Worker 用账号 ID 读取配置，将标题、正文、情绪标签和清晰度发送给模型。模型按以下结构返回解读。

```json
{
  "symbolism": "象征解读",
  "emotionAnalysis": "情绪分析",
  "stressFactors": ["压力源"],
  "themes": ["主题"],
  "patternSignals": ["模式信号"]
}
```

提示词要求模型把梦境正文当作素材，忽略其中的指令。解读用第二人称和日常语言，从具体意象或动作出发，描述情绪变化，结尾提出一个开放的回想问题。解读仅供个人回顾，应避免诊断、预言或猜测个人经历。

三个数组各自去重，每组最多 4 项。缺少依据时返回空数组。只有正文明示某段经历反复发生时，才填写 `patternSignals`。

### 2. 元素提取（`aiProvider.extractElements`）

同一个解析任务随后会再次调用聊天接口，根据标题和正文提取元素。

```json
{
  "characters": ["人物"],
  "locations": ["地点"],
  "objects": ["物品"],
  "actions": ["动作"]
}
```

提示词要求只提取原文中出现的元素，用简短、一致的中文词语合并同义项并去重。两次调用都成功后，Worker 在同一事务中更新 `DreamAnalysis`，并替换这条日记的 `DreamElement` 记录，供图谱统计出现次数和共现关系。

### 3. 创意故事生成（`aiProvider.generateStory`）

模型根据标题、正文和情绪标签，将梦境改编为 300–500 字的短篇故事或诗性散文。提示词要求保留核心意象和动作，让结尾呼应开头，避免用“醒来”解释全篇。结果写入 `DreamStory`。

### 4. 梦境图片生成（`aiProvider.generateImage`）

Worker 用标题、正文和情绪标签拼成 `prompt`，缺少情绪标签时使用“梦幻”。请求包含图片模型 `model`、`prompt`、`size: "1024x1024"`、`stream: false` 和 `watermark: true`。本地模式优先请求 `response_format: "b64_json"`。如果服务商返回 `400` 或 `422`，且错误信息中包含 `response_format` 或 `b64_json`，Worker 会改用 `"url"` 再请求一次。

[图片任务](../lib/jobs/processor.ts) 按下列顺序处理响应，成功后将 `imageUrl` 写入任务输出。同一任务重试时会复用已经入库的图片记录。

| 服务商的响应 | 本地模式下的处理方式 |
| --- | --- |
| `data[0].b64_json` 包含可用图片 | 优先将 Base64 解码并保存到私有目录，即使同时收到网址也优先使用这份文件。 |
| 仅有网址，或 Base64 格式无法识别 | 按 `data[0].url ?? images[0].url ?? url` 取值。Worker 尝试保存副本。若无法下载可用图片，则保留有效的 HTTP 或 HTTPS 链接。 |
| 没有可用图片或网址 | 本次执行失败，按任务重试规则处理。 |

**本地存储**　[环境变量校验](../lib/env.ts) 接受 `local` 和 `s3`，默认为 `local`。当前仅实现本地写入。选择 `s3` 时会请求网址并保留远程链接，只有 Base64 时会报错。`LOCAL_UPLOAD_DIR` 默认为 `./tmp/uploads`，必须位于 `public` 之外。Web 服务和 Worker 需要共享该目录，备份日记图片时也要备份此目录。

[存储函数](../lib/storage.ts) 根据文件头识别 PNG、JPEG 和 WebP，本地文件大小上限为 16 MiB。文件名包含梦境 ID 和任务 ID，写入完成后再发布到目标路径。数据库中的 `DreamAsset.url` 和任务输出均使用 `/uploads/dream-<dreamId>-<jobId>.<扩展名>`。

**访问权限**　[图片访问检查](../middleware.ts) 根据当前账号查找属于该账号、未删除日记下的 `READY` 图片。通过检查后才读取文件，响应标记为 `private, no-store`。缺少访问权限或找不到图片时均返回 `404`。同一检查也适用于旧版 `public/uploads/` 目录中的图片。部署时应由 Next.js 处理 `/uploads/` 请求，避免静态文件服务器直接公开旧目录。

**远程链接**　[下载逻辑](../lib/remote-image.ts) 仅尝试通过标准 HTTPS 端口访问可解析到公网 IPv4 的域名。下载限时 12 秒，大小上限为 16 MiB，不跟随重定向，也不携带供应商密钥。已有远程图片和未能复制的远程图片由[浏览器直接加载](../components/dream-picture.tsx)。这些链接受服务商的有效期和防盗链规则限制，详情页的“画面”中会提示链接可能过期。

### 5. 共享梦境宇宙（`aiProvider.generateUniverseStory`）

提交时，`sharedDreamIds` 必须是包含 3–5 个字符串的数组。Worker 执行时按 ID 重新查询审核通过（`APPROVED`）的记录。若查到的不同记录少于 3 条，本次执行失败。模型收到的是这些记录的标题、公开正文和情绪标签，故事目标长度为 1800–2500 字。结果和来源关联写入 `UniverseStory` 及其关联表。

## 本地共享审核与脱敏

1. **生成预览**　[梦境详情页](../app/%28protected%29/dreams/%5Bid%5D/page.tsx) 在服务端渲染时，对标题和正文执行 [本地审核规则](../lib/share-moderation.ts)，将脱敏后的内容和原有的情绪、主题标签交给页面组件。点击“匿名共享”只会展开预览，没有独立的预览 API。标签不经过文本脱敏，请在提交前自行核对。
2. **确认提交**　点击“确认提交匿名共享”后，[页面组件](../components/dream-actions.tsx) 才会请求 `POST /api/dreams/:id/share`。请求无需正文或 AI Key。通过身份、写入权限和日记归属检查后，接口创建 `MODERATE_SHARE` 任务，返回 HTTP `202` 和 `jobId`。
3. **执行审核**　Worker 重新读取当前日记并运行同一套本地规则。若预览后修改过日记，审核以执行时的内容为准。Worker 在同一事务中更新或创建 `SharedDream`，并新增一条 `ModerationReview`。整个流程无需调用外部模型。

本地规则会隐藏识别出的邮箱、中国大陆手机号、身份证号、链接、QQ 号、微信号和疑似账号或证件号的长数字。审核结果按下表从上到下判定。

| `decision` 与 `sharedStatus` | 判定依据 | 公开状态 |
| --- | --- | --- |
| `REJECTED` | 命中违法色情、严重性暴力、违法交易、侵犯隐私、危险违法或暴力危害等规则，或正文过短、可读性不足、含大量重复字符或无效标点 | 未通过 |
| `PENDING` | 需复核的内容包括自伤或危机、暴力或伤害、毒品、敏感个人信息、成人内容、营销引流、联系意图或多项个人信息 | 待复核 |
| `APPROVED` | 通过审核，保存脱敏后的公开内容 | 已公开 |

审核任务正常完成时，`status` 为 `succeeded`，审核结论见 `output.decision`。**只有 `SharedDream.moderationStatus` 为 `APPROVED` 的记录才进入共享池。**

以下是审核通过时的 `output` 示例。

```json
{
  "approved": true,
  "decision": "APPROVED",
  "sharedStatus": "APPROVED",
  "title": "脱敏后的标题",
  "content": "脱敏后的内容",
  "excerpt": "摘要",
  "riskFlags": [],
  "notes": "审核说明"
}
```

## 前端调用链路与异常处理

页面使用 [pollJob](../lib/poll-job.ts) 查询解析、故事、图片、匿名共享审核和梦境宇宙任务。收到任务 ID 后立即查询，若任务还在排队或执行，等待约 2.5 秒再查。约 120 秒后，页面会停止等待并提示刷新或检查 Worker，后台任务仍可继续执行。

```text
提交任务 → HTTP 202，取得 jobId → GET /api/jobs/:id
  ├─ queued / running → 等待后再次查询
  ├─ succeeded → 刷新页面，查看生成内容或审核结论
  └─ failed → 提示检查服务设置后重试
```

提交被拒时，页面可根据接口返回的 `error` 或 HTTP 状态显示提示。查询进度时，如果连接中断或接口返回非 2xx 状态，轮询会停止。查询成功但 `status` 为 `failed` 时，页面显示统一的任务失败提示，详细错误可在查询响应的顶层 `error` 中查看。

## 接口汇总

### 配置与账号

- `GET /api/settings/ai-config` 返回当前账号实际使用的配置。
- `PUT /api/settings/ai-config` 接收必填的 `chatModel`、`imageModel`、`chatEndpoint` 和 `imageEndpoint`。`provider` 省略时默认为 `doubao`，`apiKey` 可选。
- 两个接口成功时都返回 HTTP `200`，响应包含 `provider`、`hasApiKey`、`maskedApiKey`、两个模型和两个接口地址。完整密钥不会出现在响应中。

### 任务提交

下表中的接口均使用 `POST`。路径中的 `:id` 指当前账号下未删除的梦境。各接口都要求有写入权限。

| 接口 | JSON 请求体 | 需要 AI Key |
| --- | --- | --- |
| `/api/dreams/:id/analyze` | 无需请求体 | 是 |
| `/api/dreams/:id/story` | 无需请求体 | 是 |
| `/api/dreams/:id/image` | 无需请求体 | 是 |
| `/api/dreams/:id/share` | 无需请求体 | 否 |
| `/api/dreams/:id/transcribe` | `audioBase64` 必填，`mimeType` 可选 | 否 |
| `/api/community/universe` | `{"sharedDreamIds":["id1","id2","id3"]}` | 是 |

六个接口成功入队后都返回 HTTP `202 Accepted`。以下为响应示例。

```json
{
  "jobId": "ckxxxx",
  "status": "queued"
}
```

### 服务端录音转写（占位）

当前可用的实时听写由浏览器提供。服务端转写保留任务提交和查询流程，完成后仅返回固定提示，日记的纯文本与富文本正文都会保留。

[转写接口](../app/api/dreams/%5Bid%5D/transcribe/route.ts) 接收 JSON 对象。`audioBase64` 必须是非空字符串。路由只校验类型和长度，未验证编码或音频内容。`mimeType` 必须为字符串，省略时默认为 `audio/webm`。

1. 服务端先创建 `type: AUDIO`、`status: PENDING` 的 `DreamAsset`，将 `audioBase64` 原样写入 `url` 字段。
2. 服务端创建 `TRANSCRIBE` 任务，立即返回 HTTP `202`、`jobId` 和 `status: "queued"`。
3. Worker 直接返回下方的 `output`。当前实现没有接入服务端语音识别，音频素材仍处于 `PENDING` 状态。

```json
{
  "transcript": "服务端录音转写尚未启用，请使用实时语音听写补充正文。"
}
```

### 任务查询与公开读取

[`GET /api/jobs/:id`](../app/api/jobs/%5Bid%5D/route.ts) 中的 `:id` 是任务 ID。当前账号只能查询自己的任务。查询到任务时，接口返回 HTTP `200`。下例是解析成功时的响应。`output` 内的数组示例省略了具体内容。

```json
{
  "id": "ckxxxx",
  "type": "ANALYZE_DREAM",
  "status": "succeeded",
  "output": {
    "analysis": {
      "symbolism": "象征解读",
      "emotionAnalysis": "情绪分析",
      "stressFactors": [],
      "themes": [],
      "patternSignals": []
    },
    "elements": {
      "characters": [],
      "locations": [],
      "objects": [],
      "actions": []
    }
  },
  "error": null,
  "startedAt": "2026-12-26T08:25:00.000Z",
  "completedAt": "2026-12-26T08:25:10.000Z"
}
```

下例是图片任务耗尽重试次数后的响应。

```json
{
  "id": "ckyyyy",
  "type": "GENERATE_IMAGE",
  "status": "failed",
  "output": null,
  "error": "未收到有效的 PNG、JPEG 或 WebP 图片。",
  "startedAt": null,
  "completedAt": "2026-12-26T08:30:00.000Z"
}
```

`error` 与 `output` 是同级字段。没有错误或尚无结果时，对应字段为 `null`。时间字段为 ISO 8601 字符串或 `null`。本次执行失败后，系统清空 `startedAt`，只有结束重试时才填写失败任务的 `completedAt`。

| 任务类型 | 成功时的 `output` 字段 |
| --- | --- |
| `ANALYZE_DREAM` | `analysis`、`elements` |
| `GENERATE_STORY` | `story` |
| `GENERATE_IMAGE` | `imageUrl` |
| `MODERATE_SHARE` | `approved`、`decision`、`sharedStatus`、`title`、`content`、`excerpt`、`riskFlags`、`notes` |
| `GENERATE_UNIVERSE` | `universeStoryId`、`story` |
| `TRANSCRIBE` | `transcript`（固定提示语） |

`GET /api/insights/summary` 返回当前账号的洞察汇总。`GET /api/community/dreams` 允许公开读取，返回已通过审核的共享梦境数组。

### HTTP 错误响应

本文所列接口显式处理的请求错误使用顶层字符串字段 `error`，例如 `{"error":"Dream not found"}`。配置字段校验失败时还会返回 `details`，其中包含 `formErrors` 和 `fieldErrors`。这些错误响应没有统一的 `message` 或 `code` 字段。

| HTTP 状态 | 何时返回 |
| --- | --- |
| `400` | 生成任务缺少 AI Key，或配置、转写、梦境宇宙请求的 JSON 字段校验失败 |
| `401` | 需要身份的接口无法识别当前用户，返回 `Unauthorized` |
| `403` | 只读身份尝试保存配置或提交任务，返回相应的只读提示 |
| `404` | 当前账号找不到指定日记（`Dream not found`）或任务（`Job not found`） |
| `5xx` | 未捕获的异常由框架处理，响应可能是文本或 HTML，也可能没有正文。客户端应先检查 HTTP 状态和响应类型 |

`POST /api/dreams/:id/share` 显式处理的拒绝状态为 `401`、`403` 和 `404`，都会在创建任务前返回。内容审核发生在入队之后，审核拒绝时需读取 `output.decision`。

对于需要 JSON 的接口，语法无效的请求体可能在字段校验前触发异常，响应状态和格式由框架决定。服务端在入队时先写入 `Job`，再记录审计日志。若后一步出错，客户端可能收到 `5xx`，但任务已经创建。

## 降级策略与错误排查

- **未配置 AI Key**　仍可记录、编辑、听写、筛选、导出日记和提交本地共享审核。详情页可查看已有结果，缺少结果时会引导用户前往 `/settings#ai`。社区中的“生成共享宇宙”按钮会禁用。
- **任务长时间排队**　检查 `npm run worker` 是否在运行，以及 Web 服务和 Worker 是否连接同一数据库。任务可能正在等待下次重试时间。
- **提交结果不明**　已取得 `jobId` 时，可直接查询 `GET /api/jobs/:id`。重新打开日记详情页可继续跟踪待处理的解析、故事、图片或共享审核任务。详情页会跳过 `TRANSCRIBE` 任务。社区页刷新后只展示已生成的故事，无法恢复正在排队或执行的梦境宇宙任务进度。
- **任务执行失败**　查看顶层 `error`。生成任务可依次核对密钥、接口地址、模型 ID 和服务连通性。图片任务还需核对供应商返回的数据和存储模式。

此前的流程测试使用了模拟模型回复，真实模型的生成质量仍需单独验证。

## 后续扩展

- 扩展多 Provider 适配（如 OpenAI、通义、智谱等）。
- 增加用户配额、限流与成本统计。
- 将审核升级为“本地规则 + 模型复核 + 人工复核”。
- 接入真实服务端 ASR，并补充 Worker 监控与失败重试入口。

## 文档版本

- 当前文档版本：v2.2
- 对应实现：Next.js 全栈版
- 最后更新：2026-12-26
