<h1 align="center">DreamSpirit</h1>

<p align="center">
  <b>Keep a dream journal by typing or dictating. Explore your dreams with AI or share them anonymously.</b>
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
  <a href="README.md">中文</a> ·
  <a href="docs/功能与视觉系统文档.md">Features & UI</a> ·
  <a href="docs/AI-API-说明文档.md">AI Docs</a> ·
  <a href="docs/项目说明文档.md">Project Overview</a>
</p>

---

## What is DreamSpirit?

A single image is enough to start a dream journal. Type what you remember when you wake up, or dictate it in your browser. Later, you can add how you felt, rate how clearly you remember the dream, and note anything it reminded you of in waking life.

Browse your entries on a timeline, search for a detail, or see which dreams share a theme or emotion. The insights report helps you spot patterns over time. You can keep a journal, search, export entries, and submit dreams for anonymous sharing without setting up AI.

If you connect an AI service, you can ask it to interpret a dream, turn it into a short story, or illustrate a scene. The element graph shows which people, places, objects, and actions appear together in analyzed dreams. AI interpretations are for personal reflection.

DreamSpirit runs locally as a **Next.js app** with a PostgreSQL database and a separate background worker.

### Quick Start

For a fresh installation with Docker Compose, run the commands below. See [Installation](#installation) for prerequisites and configuration options.

```bash
git clone https://github.com/Xavier-Trump/DreamSpirit.git
cd DreamSpirit
npm install
cp .env.example .env.local
cp .env.local .env
npm run prisma:generate
docker compose up -d --wait
# Wait for PostgreSQL to become ready before initializing the schema.
npx prisma db push
npm run prisma:seed
npm run dev
```

Open a second terminal in the project directory and run `npm run worker`. The worker handles dream analysis, story and image generation, and moderation of entries submitted for sharing.

Open [http://localhost:3000](http://localhost:3000) and sign in with your email and password, or select **Try the Sample Journal** (`体验示例日记`). The sample account is shared, so use a personal account for private entries and API keys. In demo mode, select **Browse as a Guest** (`访客浏览`) for read-only access.

## Screenshots

### Sign-In

<p align="center">
  <img src="docs/images/signin.png" alt="Sign-in page" width="820">
</p>

### My Journal

<p align="center">
  <img src="docs/images/dashboard.png" alt="Dream dashboard page" width="820">
</p>

### Writing and Dictating an Entry

<p align="center">
  <img src="docs/images/new-dream.png" alt="New dream page" width="820">
</p>

### Dream Details

<p align="center">
  <img src="docs/images/dream-detail.png" alt="Dream details page" width="820">
</p>

### Dream Timeline

<p align="center">
  <img src="docs/images/timeline.png" alt="Dream timeline page" width="820">
</p>

### Element Graph

<p align="center">
  <img src="docs/images/elements-graph.png" alt="Dream element graph page" width="820">
</p>

### Insights Report

<p align="center">
  <img src="docs/images/insights-report.png" alt="Insights report page" width="820">
</p>

### Shared Dreams

<p align="center">
  <img src="docs/images/community.png" alt="Shared dream community page" width="820">
</p>

### Settings

<p align="center">
  <img src="docs/images/settings.png" alt="Settings page" width="820">
</p>

## Features

### Journaling

| Feature | Details |
|---|---|
| Rich text editor | Tiptap editor with basic formatting, lists, and paragraphs |
| Voice dictation | Dictate in Mandarin, Cantonese, or English using the Web Speech API. Availability depends on your browser. No AI key is required |
| Dream title | Leave the title blank to use the first 24 characters of the entry, or the entire text if it’s shorter |
| Entry details | Record the date and time, select or add emotion tags, rate clarity from 1 to 5 stars, mark recurring dreams, and note connections to waking life |
| Autosave | When you stop typing for 15 seconds, DreamSpirit saves entries that contain text. New entries start as drafts. Existing entries keep their status |
| Manual save | Choose **Save Dream** (`保存梦境`) or **Save Changes** (`保存变更`) to save an entry. Archived entries stay archived. To keep working on a draft, choose **Save Draft** (`保存草稿`) or **Move to Drafts** (`转为草稿`) |
| Save and Analyze | Once you set up AI, choose **Save and Analyze** (`保存并解析`) to save your entry and queue an analysis. Regular saves skip analysis |

### AI Analysis

| Capability | Description |
|---|---|
| Symbolism | Suggests possible symbolic meanings grounded in specific imagery |
| Emotion analysis | Identifies emotional states and shifts across the dream |
| Stress factors | Surfaces potential stressors |
| Theme tags | Extracts themes for comparison in the insights report |
| Recurring patterns | Highlights events or images you explicitly describe as recurring |
| Element extraction | Extracts characters, locations, objects, and actions for the element graph |

### Stories and Illustrations

| Type | Description |
|---|---|
| Story generation | Short story or poetic prose per dream, targeting 300–500 Chinese characters |
| Image generation | Generate a cover for your entry. DreamSpirit saves a private local copy whenever possible. For existing remote covers and images it can't download, it keeps the original link and lets you know it may expire |

### Exploring Your Journal

| Module | Description |
|---|---|
| Dream dashboard | See how many dreams you’ve recorded, how many you’ve analyzed, and how many recur. Open any of your six most recent entries or browse the full timeline |
| Dream details | Opens directly to the entry text with tabs for **Analysis** (`解读`), **Story** (`故事`), and **Image** (`画面`). **Edit Dream** (`编辑梦境`) or **Continue Writing** (`继续写`) opens the editor. Emotion tags and matched keywords link to the timeline, and up to 3 related entries from your own account appear below |
| Timeline | Groups entries by date with keyword search across title, body, and real-life connections, plus combined date-range, emotion, and clarity filters |
| Element graph | Explore up to 14 elements and 28 links. Larger nodes indicate more frequent elements. Thicker lines connect elements that appear together in more dreams. Select a node to see related elements and up to three recent entries |
| Insights report | See totals for entries, analyses, recurring dreams, and connections to waking life. Counts include active and archived entries. The chart covers six calendar months (UTC) ending with the month of your latest entry. Compare emotion and keyword counts, see up to eight common themes, ten frequently mentioned elements, and six potential stressors, and get suggestions for future entries. Select an emotion to filter the timeline or an element to open it in the graph |

### Community & Sharing

| Feature | Description |
|---|---|
| Anonymous sharing | Preview the redacted title and text, then check the tags that will appear with them. Select **Confirm Anonymous Sharing** (`确认提交匿名共享`) to submit the entry for review |
| Privacy redaction | Local rules mask emails, phone numbers, ID numbers, URLs, QQ handles, and WeChat handles in the title and body |
| Content moderation | Local rules reject or flag entries that contain sensitive personal information, violence, illegal content, or solicitations |
| Dream universe | Choose 3–5 public dreams and ask AI to weave them into a single story of about 1,800–2,500 Chinese characters |

### Export & Settings

| Feature | Description |
|---|---|
| Markdown export | Exports all journal entries as a single Markdown file |
| Print to PDF | Dedicated printable report page that can be saved as PDF via the browser |
| AI settings | Each account can have its own API key. Saved keys are masked. Open **Advanced Settings** (`高级设置`) to change the provider, models, or endpoints |
| Preferences | Add or remove custom emotion tags and theme rules |
| Settings navigation | Jump to AI services (`#ai`), journal preferences (`#preferences`), or account and export options (`#account`). AI setup links take you to `/settings#ai` |

## Installation

### Prerequisites

- **Node.js** 18.18+ (current LTS recommended)
- **Docker Desktop** (includes Docker Compose) or a local PostgreSQL installation. The project's Compose setup uses PostgreSQL 16
- At least 2 GB of free disk space (dependencies and seed data)

### 1. Clone the Repository

```bash
git clone https://github.com/Xavier-Trump/DreamSpirit.git
cd DreamSpirit
npm install
```

### 2. Configure the Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` in the project root. Common variables:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. The example value matches the Docker Compose configuration |
| `AUTH_SECRET` | Yes | Authentication secret. Use the example value only for local development |
| `AUTH_URL` | Yes | `http://localhost:3000` for local runs |
| `AI_PROVIDER` | No | Defaults to `doubao`. Set the endpoints with `DOUBAO_ENDPOINT` and `DOUBAO_IMAGE_ENDPOINT` |
| `DOUBAO_API_KEY` | No | You can also enter your API key in Settings after startup |
| `DOUBAO_CHAT_MODEL` | No | Chat/analysis model ID |
| `DOUBAO_IMAGE_MODEL` | No | Image generation model ID |
| `DOUBAO_ENDPOINT` | No | Chat API endpoint |
| `DOUBAO_IMAGE_ENDPOINT` | No | Image API endpoint |
| `STORAGE_MODE` | No | Currently supports `local` only, saving new images to private local storage when available |
| `LOCAL_UPLOAD_DIR` | No | Private image directory. Defaults to `./tmp/uploads`. Choose a directory outside `public` that both the web app and the worker can access |
| `DEMO_MODE` | No | `false` allows normal sign-up and writes |

> AI settings saved in your account take precedence over environment variables. The app uses the environment defaults for any fields you leave unset.

Next.js reads `.env.local`. For Prisma and the standalone worker to pick up the same values on first setup, run:

```bash
cp .env.local .env
npm run prisma:generate
```

Copying overwrites any existing `.env`. Whenever you edit `.env.local`, sync `.env` and restart both the web server and the worker.

### 3. Start the Database

```bash
docker compose up -d --wait
```

Wait until PostgreSQL is ready before running the next step. If you use an existing PostgreSQL instance, point `DATABASE_URL` to it instead.

### 4. Initialize the Database

```bash
npx prisma db push         # push schema
npm run prisma:seed        # load seed data
```

The seed script creates a sample account with journal entries, interpretations, and graph data. It also adds shared dreams and a story that ties them together.

### 5. Start the App and Worker

```bash
# Terminal 1: Web server
npm run dev

# Terminal 2: Background job worker
npm run worker
```

During development, Next.js reloads the app as you edit it. For production, run `npm run build`, then run `npm run start` and `npm run worker` in separate terminals.

### Starting DreamSpirit on Windows

Double-click `start-preview.bat` in the project root. Choose who can access the app, then select **Initialize / Repair** the first time you run it.

On first launch, the script creates `.env.local` from `.env.example` if needed. It copies `.env.local` to `.env` on every launch.

- **Quick Start** (everyday use): reuses existing database state and build artifacts.
- **Initialize / Repair** (first run / repair): pushes the schema, loads seed data, and rebuilds.
- Choose local access for this computer or LAN access for other devices on the same network. Temporary public access requires a separate tunneling tool.

## Architecture

### Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18.18+ |
| Framework | Next.js 15 App Router |
| UI | React 19 + TypeScript 5.9 |
| Editor | Tiptap 2.x rich text |
| Icons | lucide-react |
| Styling | CSS custom properties, night-blue and warm-gold palette, responsive layout, print styles |
| Auth | Auth.js v5 Credentials + bcryptjs |
| ORM | Prisma 5.22 |
| Database | PostgreSQL |
| Validation | zod |
| AI | Server-side integration with Doubao’s chat and image APIs on Volcengine Ark by default |
| Async jobs | Database-backed job queue + worker polling |
| File storage | Private local files (`LOCAL_UPLOAD_DIR`, default `./tmp/uploads`) |

### System Overview

```mermaid
graph TB
    subgraph Browser["Browser"]
        UI["Next.js App Router<br/>React 19 + TypeScript"]
        Voice["Web Speech API<br/>Voice Dictation"]
    end

    subgraph NextJS["Next.js Server"]
        API["API Routes<br/>auth / dreams / jobs / insights / community"]
        Lib["Service Layer<br/>dreams / ai-config / insights / community / share-moderation"]
    end

    subgraph Worker["Worker Process"]
        Poll["Queue Poller"]
        AI["AI Provider<br/>Chat & Image APIs"]
        Proc["Job Processors<br/>analyze / story / image / moderate / universe"]
    end

    subgraph Data["Persistence"]
        PG["PostgreSQL<br/>Dream / Analysis / Element / Job / Story"]
        FS["File Storage<br/>Local Files"]
    end

    UI --> API
    Voice --> UI
    API --> Lib
    Poll --> Proc
    Lib --> PG
    API -->|"Create Job"| PG
    Poll -->|"Fetch Job"| PG
    Proc --> AI
    Proc --> PG
    Proc --> FS
    UI -->|"Poll GET /api/jobs/:id"| API
```

### How Dream Analysis Works

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant API as /api/dreams/:id/analyze
    participant DB as PostgreSQL
    participant W as Worker
    participant AI as AI Provider

    U->>FE: Click "Analyze Dream"
    FE->>API: POST /api/dreams/:id/analyze
    API->>DB: INSERT Job (status=QUEUED)
    API-->>FE: { jobId, status: "queued" }

    loop Poll every 2.5 seconds, stopping after about 120 seconds
        FE->>API: GET /api/jobs/:id
        API->>DB: SELECT Job status
        API-->>FE: { status: "queued" | "running" }
    end

    W->>DB: SELECT QUEUED jobs
    W->>DB: UPDATE Job (status=RUNNING)
    W->>AI: chat/completions
    AI-->>W: Symbolism / Emotion / Elements
    W->>DB: INSERT DreamAnalysis + DreamElement
    W->>DB: UPDATE Job (status=SUCCEEDED)

    FE->>API: GET /api/jobs/:id
    API->>DB: SELECT Job
    API-->>FE: { status: "succeeded", output }
    FE-->>U: Refresh to show analysis results
```

### Navigation

```mermaid
graph LR
    Start["/ Entry"] -->|"Signed in"| App["/app Dashboard"]
    Start -->|"Not signed in"| SignIn["/sign-in Sign In"]
    SignIn --> SignUp["/sign-up Sign Up"]

    App --> New["/dreams/new<br/>New Dream"]
    App --> Detail["/dreams/[id]<br/>Details / Edit / AI Actions"]
    App --> Timeline["/timeline<br/>Timeline & Filters"]
    App --> Elements["/elements<br/>Element Graph"]
    App --> Insights["/insights<br/>Insights Report"]
    App --> Community["/community<br/>Shared Dreams"]
    App --> Settings["/settings<br/>Settings"]
    Detail --> Print["/exports/print<br/>Print Report"]
```

After sign-in, `components/app-shell.tsx` renders the sidebar navigation in order: My Journal (`我的日记`), Record Dream (`记录梦境`), Timeline (`时间轴`), Element Graph (`元素图谱`), Insights Report (`洞察报告`), Shared Dreams (`共享梦境`), and Settings (`设置`). On narrow screens it collapses behind a menu button, and the footer shows the account or guest identity and read-only status.

### Design Principles

1. **Server-side AI requests.** The browser submits jobs through the app’s API. The worker calls the AI provider using the saved credentials.
2. **Background jobs.** The worker processes each queued `Job` and saves the result. It uses local rules to review dreams submitted for anonymous sharing.
3. **Durable storage.** PostgreSQL stores entries, analyses, stories, image URLs, elements, share states, moderation logs, and job statuses.
4. **Per-account AI config.** Each account can save its own API key and model settings, with environment variables as fallback.
5. **Local storage by default.** DreamSpirit stores your journal in the local PostgreSQL database. When you request an AI feature, it sends the relevant dream content to the configured provider.

### Project Structure

```text
app/              App Router pages & API routes
│  api/           REST endpoints (auth, dreams, jobs, insights, community, settings)
│  sign-in/       Sign-in page
│  sign-up/       Registration page
│  start/         Clears auth cookies and redirects to sign-in
components/       UI components (forms, graph, voice dictation, moderation)
│  auth/          Auth-related components
docs/             Project documentation
lib/              Service layer
│  ai/            AI Provider implementation
│  jobs/          Job processors
│  ai-config.ts   AI config reading/writing
│  auth.ts        Auth configuration
│  community.ts   Community & sharing
│  dreams.ts      Dream entry operations
│  insights.ts    Insight aggregation
│  prisma.ts      Prisma client
│  share-moderation.ts  Share moderation & redaction
│  storage.ts     File storage
│  utils.ts       Utility functions
prisma/           Prisma schema & seed data
public/           Static assets & brand images
│  uploads/        Older images (access restricted to the entry owner)
types/            TypeScript type extensions
worker/           Background job processor entry
```

### API Reference

#### Account

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a personal account |
| `DELETE` | `/api/account` | Delete a personal account, or reset sample-account data |
| `GET` / `PUT` | `/api/settings/ai-config` | Read or update AI config |
| `GET` / `PUT` | `/api/settings/dream-preferences` | Read or update emotion tags and theme rules |

#### Dreams

| Method | Path | Description |
|---|---|---|
| `POST` / `GET` | `/api/dreams` | Create or list entries |
| `GET` / `PATCH` / `DELETE` | `/api/dreams/:id` | Read, update, or delete an entry |
| `GET` | `/api/dreams/export` | Export all entries as Markdown |

#### Background Jobs

Submitting a job returns `{ jobId, status }`. Use the returned ID to poll `GET /api/jobs/:id` for progress and results.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/dreams/:id/analyze` | Queue dream analysis |
| `POST` | `/api/dreams/:id/story` | Queue story generation |
| `POST` | `/api/dreams/:id/image` | Queue image generation |
| `POST` | `/api/dreams/:id/share` | Submit a dream for moderation after confirmation |
| `POST` | `/api/dreams/:id/transcribe` | Queue a placeholder transcription job and return its ID |
| `GET` | `/api/jobs/:id` | Poll job status |

#### Insights & Community

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/insights/summary` | Insights report summary |
| `GET` | `/api/community/dreams` | List public dreams |
| `POST` | `/api/community/universe` | Generate a story from shared dreams |

### Background Job Types

| Type | Input | Output |
|---|---|---|
| `ANALYZE_DREAM` | Title, body, emotions, clarity | Symbolism, emotion analysis, stress factors, themes, elements |
| `GENERATE_STORY` | Full dream text | Short story (target 300–500 Chinese characters) |
| `GENERATE_IMAGE` | Image prompt | `imageUrl` contains a private image path or a remote link |
| `MODERATE_SHARE` | Raw dream text | Redacted text and moderation decision |
| `GENERATE_UNIVERSE` | 3–5 public entries | Collective story (target 1,800–2,500 Chinese characters) |
| `TRANSCRIBE` | Audio | A placeholder message. The original entry is preserved |

By default, the worker makes up to three attempts per job. If the initial attempt and both retries fail, it marks the job as `FAILED`.

The client checks each job every 2.5 seconds for up to two minutes (`lib/poll-job.ts`). If polling times out, the worker can still finish the job and save the result. Refresh the page later to check its status.

## Usage Modes

| Mode | Access | Notes |
|---|---|---|
| **Local** | `http://localhost:3000` | Journal entries are stored locally by default. External AI services require an internet connection |
| **LAN** | `http://<your-lan-ip>:3000` | Replace `<your-lan-ip>` with the host computer’s local IP address. Open the URL on a device connected to the same network |
| **Tunnel** | Cloudflare Tunnel / ngrok | Temporary remote access |

> If LAN access fails, allow Node.js or port `3000` through the Windows firewall.

## Visual Design

The journal pairs **midnight blue and warm gold**. Gold highlights primary actions, selected controls, and clarity ratings. Pale blue marks links and highlights connections in the graph. Large illustrations appear on the sign-in page and at the top of My Journal.

Color tokens, layout, responsive rules, and print styles are defined in `app/globals.css`. See [Features & Visual System](docs/功能与视觉系统文档.md) for details.

## Documentation

| Document | Content |
|---|---|
| [Project Overview](docs/项目说明文档.md) | Overview, rubric mapping, data flows, innovations, demo notes |
| [Features & Visual System](docs/功能与视觉系统文档.md) | Pages, flows, interaction states, color and layout system |
| [AI API Documentation](docs/AI-API-说明文档.md) | Provider config, job queue, moderation, API reference |

## Contributing

Follow [Installation](#installation) to set up the environment and database, then run `npm run dev` and `npm run worker` in separate terminals.

We recommend Node.js 24 LTS for development to meet the linting tools’ version requirements. Before submitting a pull request, run `npm run lint` and fix all errors and warnings. Then run `npm run build` to verify the production build.

Issues and pull requests are welcome.

## License

[MIT](LICENSE)

---

DreamSpirit is an independent open-source project intended for personal study, research, and reflection. It has no affiliation with any commercial AI provider. When you use AI features, follow your provider’s terms of service.
