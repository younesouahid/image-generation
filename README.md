# Qwen Creative Studio

A local, full-stack AI creative assistant that combines conversational chat and text-to-image generation in a single workspace. It uses Qwen language and image models running on the user's own machine, with a React interface, a FastAPI backend, and PostgreSQL for persistent application data.

The project demonstrates how to build an end-to-end generative AI application on consumer hardware: **16 GB RAM and an NVIDIA RTX 3060 Laptop GPU with 6 GB VRAM**. Once the software and model files are installed, generation does not require a paid inference API or an internet connection.

> Academic project — local development and demonstration. The application is designed for a single-machine deployment rather than a production multi-user GPU cluster.

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [AI models](#ai-models)
- [Project structure](#project-structure)
- [Installation and setup](#installation-and-setup)
- [Running the application](#running-the-application)
- [Using the application](#using-the-application)
- [Database design](#database-design)
- [REST API](#rest-api)
- [Testing](#testing)
- [Performance and limitations](#performance-and-limitations)
- [Repository hygiene](#repository-hygiene)

## Features

### Conversational assistant

- Multi-turn conversations with contextual history.
- Automatic detection of whether a user requests a text response or an image.
- Explicit **Auto**, **Chat**, and **Image** modes.
- Progressive text responses through Server-Sent Events (SSE).
- Markdown, tables, code blocks, and syntax-highlighted responses.
- Conversation creation, renaming, pinning, archiving, restoration, and deletion.

### Image generation

- Local text-to-image generation using a quantized Qwen Image Turbo model.
- Optional prompt enhancement through the language model.
- Custom width and height of 512, 768, or 1024 pixels.
- Persistent generation jobs, status tracking, and cancellation of queued jobs.
- Image metadata including original/enhanced prompt, model, resolution, seed when available, sampling steps, CFG scale, and generation time.
- Contextual follow-up prompts and image regeneration from text; these do not constitute pixel-level image editing.

### Image gallery

- View previously generated images in one place.
- Preview, download, and delete images.
- Search loaded images by prompt, filter by resolution, and sort by date, generation time, or resolution.
- Open the originating conversation or reuse an image prompt in a new conversation.

### Account and preferences

- Registration, login, token refresh, and logout.
- User profile, username, avatar URL, and password management.
- User-specific conversations and image access.
- Persistent light, dark, and system appearance modes.
- Default conversation mode, image resolution, prompt enhancement, text streaming, and maximum response token preferences.
- Responsive interface with a collapsible sidebar, modern scrollbars, and a compact prompt composer.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui (Radix primitives), Lucide icons, Motion, Sonner |
| Routing and state | React Router, Zustand, TanStack Query |
| Message rendering | react-markdown, remark-gfm, rehype-highlight |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Database and migrations | PostgreSQL, SQLAlchemy, Alembic |
| Language model inference | PyTorch, Hugging Face Transformers, Qwen2.5-1.5B-Instruct |
| Image model inference | stable-diffusion.cpp CLI, GGUF, CUDA |
| Real-time communication | Server-Sent Events (SSE), REST polling fallback |
| Authentication | JWT-based access and refresh tokens |
| Development environment | Windows, PowerShell, Conda, NVIDIA CUDA runtime |

The frontend uses types generated from the FastAPI OpenAPI contract. TanStack Query manages server data and invalidation, while Zustand manages authentication, interface state, and active generation job references.

## Architecture

The application separates the UI, API, database, job processing, and model inference. The AI models are not loaded directly into the browser.

```mermaid
flowchart TB
    U[User] --> FE[React and TypeScript frontend]
    FE <-->|REST JSON and authenticated image requests| API[FastAPI REST API]
    API -->|SSE job and text events| FE
    API --> S[Application services and repositories]
    S <--> DB[(PostgreSQL)]
    W[Background generation worker] <-->|Claims and updates jobs| DB
    W --> O[AI orchestrator]
    O --> D[Intent detection and prompt enhancement]
    D --> C[Qwen Chat model]
    O --> M[Model manager]
    M --> C
    M --> I[Qwen Image via stable-diffusion.cpp CLI]
    I --> F[(Local PNG image files)]
    W -->|Persist assistant message and job status| DB
    API -->|Protected image content and download| F
```

### Backend responsibilities

- **API layer:** validates request schemas, authenticates users, and exposes REST and streaming endpoints.
- **Service layer:** implements account, conversation, message, image, settings, and generation workflows.
- **Repository layer:** encapsulates SQLAlchemy database access.
- **AI layer:** detects intent, enhances prompts, manages models and inference, and orchestrates the selected task.
- **Worker:** processes queued generation jobs independently of HTTP requests. The local deployment uses a single generation worker to avoid competing for GPU resources.

### Generation workflow

```mermaid
flowchart TD
    A[User submits a prompt] --> B[API saves user message and queues a job]
    B --> C[Worker starts job]
    C --> D{Requested mode}
    D -->|AUTO| E[Detect intent using context]
    D -->|CHAT| G[Generate text]
    D -->|IMAGE| H[Prepare image prompt]
    E -->|CHAT| G
    E -->|IMAGE| H
    G --> J[Stream partial text when enabled]
    J --> K[Save assistant response]
    H --> I[Optional prompt enhancement]
    I --> L[Release language model resources for image inference]
    L --> M[Run local image CLI]
    M --> N[Save PNG and image metadata]
    N --> K
    K --> O[Mark job completed and notify frontend]
```

The frontend receives job status updates and cumulative text chunks over SSE. If the connection is interrupted, it can reconnect and fall back to job polling. Completed assistant messages are retrieved from the API and are the authoritative persisted responses.

Job lifecycle: `QUEUED → PROCESSING → COMPLETED` or `FAILED`. A queued job may also become `CANCELLED`. Cancelling an already-running image inference is not part of the current workflow.

## AI models

| Component | Local model/file | Purpose |
| --- | --- | --- |
| Chat model | `Qwen2.5-1.5B-Instruct/` | Assistant responses, intent classification, prompt enhancement |
| Diffusion model | `qwen-image-2.1-turbo-Q4_K.gguf` | Quantized image generation model |
| Text encoder | `Qwen3-VL-8B-Instruct-UD-Q4_K_XL.gguf` | Image prompt conditioning |
| VAE | `qwen_image_2.1_vae_bf16.safetensors` | Decoding generated latent representations into images |
| Inference engine | `stable-diffusion/sd-cli.exe` | CUDA-enabled local image inference |

The Turbo configuration uses **8 sampling steps and CFG scale 1.0**. These values are fixed by the application's validated settings; they are not arbitrary user-adjustable parameters. The application supports independent width and height selections of 512, 768, and 1024 pixels.

The implementation uses quantized image weights, CUDA execution, automatic memory fitting, and tiled VAE decoding. It releases the chat model before image inference to reduce GPU memory pressure. The Qwen3-VL file is used as a conditioning encoder in this pipeline, not as a separate image-understanding assistant.

## Project structure

The following tree summarizes the major components of the implementation. Supporting modules and files are omitted for clarity.

```text
image-generation/
├── backend/
│   ├── app/
│   │   ├── ai/                 # Model lifecycle, intent, prompts, orchestration
│   │   ├── api/v1/              # Versioned REST endpoints
│   │   ├── core/                # Configuration and common application logic
│   │   ├── database/            # SQLAlchemy base and session
│   │   ├── models/              # Database entities
│   │   ├── schemas/             # Pydantic request/response contracts
│   │   ├── repositories/        # Database access
│   │   ├── services/            # Business logic and generation events
│   │   ├── workers/             # Background generation worker
│   │   └── main.py              # FastAPI entry point and lifespan
│   ├── alembic/                 # Database migrations
│   ├── tests/                   # Unit, integration, and live model tests
│   └── alembic.ini
├── frontend/
│   ├── src/
│   │   ├── app/                 # Router, layouts, providers
│   │   ├── components/ui/       # UI primitives
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── chats/
│   │   │   ├── messages/
│   │   │   ├── generation/
│   │   │   ├── images/
│   │   │   ├── settings/
│   │   │   ├── users/
│   │   │   └── workspace/
│   │   ├── shared/              # API types, clients, query keys, shared stores
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── models/
│   ├── Qwen2.5-1.5B-Instruct/
│   ├── stable-diffusion/
│   │   └── sd-cli.exe
│   ├── cuda-runtime/
│   ├── qwen-image-2.1-turbo-Q4_K.gguf
│   ├── Qwen3-VL-8B-Instruct-UD-Q4_K_XL.gguf
│   └── qwen_image_2.1_vae_bf16.safetensors
├── outputs/
│   └── images/
└── README.md
```

## Installation and setup

### Prerequisites

- Windows 11 and PowerShell for the documented setup.
- Python 3.11 and Conda (the validated environment is named `qwen-studio`).
- Node.js and npm compatible with the frontend's `package.json` and lockfile.
- A running PostgreSQL instance and a dedicated application database.
- A compatible NVIDIA driver, CUDA-enabled PyTorch installation, and the CUDA-compatible stable-diffusion.cpp executable/runtime DLLs.
- Sufficient disk space for the AI models, generated images, database, and dependencies. The image model, encoder, and VAE files alone occupy approximately 9 GB on the tested machine.

The commands below use PowerShell from the project root. They describe the existing local setup; a fresh installation also requires the actual backend environment settings and compatible dependency versions.

### 1. Prepare the backend environment

```powershell
cd backend
conda activate qwen-studio
```

For a new Conda environment, create it first:

```powershell
conda create -n qwen-studio python=3.11 -y
conda activate qwen-studio
```

Install the project's backend dependencies from its dependency manifest if supplied:

```powershell
python -m pip install -r requirements.txt
```

If no `requirements.txt` is included, use the dependencies from the existing working environment rather than guessing versions. Install the CUDA-enabled PyTorch build appropriate for that environment and check it locally:

```powershell
python -c "import torch; print('CUDA available:', torch.cuda.is_available()); print('Device:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU')"
```

### 2. Configure PostgreSQL and application settings

Create a dedicated database in your local PostgreSQL instance. Configure `backend/.env` using the settings defined in `backend/app/core/config.py`.

The configuration must include the PostgreSQL connection information, authentication signing secret and token lifetimes as required by the application, plus the local model and output paths where the defaults do not match your installation. Keep the actual credentials and secrets out of Git. Use the variable names defined in the backend settings class; they are not reproduced here because the precise environment-variable contract depends on that file.

Run the committed database migrations from `backend/`:

```powershell
alembic upgrade head
```

Check the connection:

```powershell
python -c "from app.database.session import engine; from sqlalchemy import text; conn=engine.connect(); print(conn.execute(text('SELECT 1')).scalar()); conn.close()"
```

A successful query returns `1`. Use the existing migration history rather than generating a new initial migration for each installation.

### 3. Prepare the models

Place all model files in the root `models/` directory as shown in the project tree. The image CLI is a CUDA-capable `sd-cli.exe`, with its accompanying backend DLLs, and the CUDA runtime directory contains the required DLLs for the selected build (including `cublas64_12.dll`, `cublasLt64_12.dll`, and `cudart64_12.dll` in the tested installation).

Model sources used during development:

- Chat: [Qwen/Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct)
- Quantized image model: [DogukanUrker/Qwen-Image-2.1-Turbo-GGUF](https://huggingface.co/DogukanUrker/Qwen-Image-2.1-Turbo-GGUF)

Use the matching encoder and VAE files from the validated setup. Model weights, binaries and CUDA runtime packages should be obtained from their respective trusted sources and distributed according to their licenses.

Verify the expected local paths from the root:

```powershell
Get-ChildItem .\models
Get-ChildItem .\models\stable-diffusion -Recurse -Filter sd-cli.exe
Get-ChildItem .\models\cuda-runtime -Recurse -Filter *.dll
```

### 4. Install and configure the frontend

From the project root:

```powershell
cd frontend
npm ci
```

Use `npm install` instead if the project does not have a lockfile.

Create `frontend/.env` with:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

The backend CORS configuration allows `http://localhost:5173` and `http://127.0.0.1:5173` in the local development setup. Keep the frontend origin consistent with those settings.

## Running the application

Open two PowerShell terminals.

### Terminal 1 — Backend

```powershell
cd D:\Education\school-project\image-generation\backend
conda activate qwen-studio
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Replace the example project path if necessary. Running a single Uvicorn worker prevents multiple independent worker processes from competing for the same local GPU. The FastAPI lifespan starts the background generation worker and releases model resources during a graceful shutdown.

- Health check: <http://127.0.0.1:8000/api/v1/health>
- Interactive API documentation: <http://127.0.0.1:8000/docs>
- OpenAPI specification: <http://127.0.0.1:8000/openapi.json>

### Terminal 2 — Frontend

```powershell
cd D:\Education\school-project\image-generation\frontend
npm run dev
```

Open <http://localhost:5173>.

To compile the production frontend:

```powershell
npm run build
```

To regenerate the TypeScript API schema after changing the backend, start FastAPI and run from `frontend/`:

```powershell
npm exec --yes --package=typescript@5 --package=openapi-typescript@7.13.0 -- openapi-typescript http://127.0.0.1:8000/openapi.json -o src/shared/api/schema.d.ts
```

The isolated CLI invocation avoids changing the project's TypeScript dependency to satisfy the OpenAPI generator's separate peer dependency.

## Using the application

1. Register a local account and sign in.
2. Create a conversation and select **Auto**, **Chat**, or **Image**.
3. Enter a prompt, optionally choose image dimensions and prompt enhancement, and submit it.
4. Follow the generation status; text responses can appear progressively when streaming is enabled.
5. Open the gallery to preview, download, reuse, or delete generated images.
6. Open Settings to customize appearance, generation defaults, streaming, profile, and password.

Example prompts for a demonstration:

| Mode | Prompt |
| --- | --- |
| Chat | Explain how a diffusion model works in simple terms. |
| Image | Generate a cinematic image of a Moroccan medina at sunset, warm lanterns, detailed architecture, and atmospheric lighting. |
| Image | Create a minimalist logo for a fictional coffee shop named Atlas Coffee. |
| Auto | Write a detailed image-generation prompt for a futuristic city. |
| Follow-up | Make another version of the city at night with blue and violet lighting. |

For a reliable live demonstration, start with 512 × 512 image generation and use explicit Image mode for image requests. Auto mode is useful for demonstrating intent routing, but the small language model can occasionally misclassify ambiguous requests.

## Database design

The PostgreSQL schema separates users, preferences, conversations, messages, images, generation jobs, and refresh tokens. The following diagram is a conceptual relationship overview rather than a replacement for the committed Alembic migration definitions.

```mermaid
erDiagram
    USERS ||--|| USER_SETTINGS : has
    USERS ||--o{ CHATS : owns
    USERS ||--o{ REFRESH_TOKENS : has
    CHATS ||--o{ MESSAGES : contains
    MESSAGES ||--o{ IMAGES : contains
    MESSAGES ||--o{ GENERATION_JOBS : requests
    MESSAGES |o--o{ GENERATION_JOBS : result_of
    IMAGES |o--o{ IMAGES : source_of
```

| Entity | Responsibility |
| --- | --- |
| `users` | Identity, password hash, profile, role, account status |
| `user_settings` | Appearance and default AI generation preferences |
| `chats` | User-owned conversation history, title, mode, pin and archive flags |
| `messages` | User and assistant content, role, message type, status, model used |
| `generation_jobs` | Requested mode, detected job type, state, parameter snapshot, execution timestamps and errors |
| `images` | Generated image metadata and references to the associated message and optional source image |
| `refresh_tokens` | Refresh-token lifecycle for authentication sessions |

Image files are stored locally under `outputs/images/`. Their metadata is persisted in PostgreSQL, and the frontend retrieves image content through authenticated API requests instead of exposing the whole output directory as a public file share.

## REST API

Base URL: `http://127.0.0.1:8000/api/v1`

The API's interactive documentation at `/docs` is the authoritative source for request bodies, query parameters, response types, and authentication requirements.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Application and database health |
| POST | `/auth/register` | Register an account |
| POST | `/auth/login` | Authenticate and receive tokens |
| POST | `/auth/refresh` | Refresh the session tokens |
| POST | `/auth/logout` | Log out |
| GET, PATCH | `/users/me` | Read or update the current profile |
| PATCH | `/users/me/password` | Change the current user's password |
| GET, PATCH | `/settings` | Read or update user preferences |
| GET, POST | `/chats` | List or create conversations |
| GET, PATCH, DELETE | `/chats/{chat_id}` | Read, update, or delete a conversation |
| GET, POST | `/chats/{chat_id}/messages` | List messages or submit a new generation request |
| GET | `/messages/{message_id}` | Retrieve a message |
| GET | `/jobs/{job_id}` | Retrieve a generation job status |
| See OpenAPI | `/jobs/{job_id}/cancel` | Cancel a queued generation job |
| GET | `/jobs/{job_id}/events` | Stream job status and cumulative text through SSE |
| GET | `/images` | List the user's generated images |
| GET, DELETE | `/images/{image_id}` | Retrieve metadata or delete an image |
| GET | `/images/{image_id}/content` | Retrieve authenticated image bytes |
| GET | `/images/{image_id}/download` | Download an image |

Example message request body for an existing conversation:

```json
{
  "content": "Generate an illustration of a futuristic Moroccan city at sunset",
  "mode": "IMAGE",
  "width": 512,
  "height": 512,
  "prompt_enhancement": true
}
```

The message creation endpoint returns a `message_id`, a `job_id`, and a job status such as `QUEUED`. Generation happens asynchronously; the frontend follows the job and retrieves the persisted assistant output after completion.

Authenticated operations use short-lived access tokens and refresh tokens. The frontend keeps the access token in memory and the refresh token in session storage for this local prototype, with session-aware query cache isolation. Backend ownership checks protect conversations, messages, jobs and image operations. This design is not a substitute for a production security review or production-grade deployment configuration.

## Testing

Development validation covered repository operations, schema and endpoint integration, intent detection, prompt enhancement, orchestration, streaming, generation persistence/failure handling, job events, settings, and account operations. Live chat and image generation were exercised on the development GPU, and the frontend was built and manually tested during development.

A selection of the existing test modules can be run from `backend/` in the activated Conda environment:

```powershell
python -m tests.test_repositories
python -m tests.test_intent_detector
python -m tests.test_prompt_enhancer
python -m tests.test_orchestrator
python -m tests.test_message_service
python -m tests.test_generation_service
python -m tests.test_job_event_service
python -m tests.test_callback_streamer
python -m tests.test_streaming_buffer
```

Live model tests require the downloaded model files and an available GPU:

```powershell
python -m tests.test_intent_detector_live
python -m tests.test_prompt_enhancer_live
python -m tests.test_orchestrator_live
python -m tests.test_chat_streaming_live
```

Run tests that create or update database records against an appropriate test/development database. The separate live generation pipeline test requires a valid job ID. Additional formal end-to-end automation and the optional performance-optimization phase were not implemented as part of the final scope.

Frontend compilation check:

```powershell
cd frontend
npm run build
```

## Performance and limitations

| Aspect | Current implementation |
| --- | --- |
| Hardware target | 16 GB system RAM, RTX 3060 Laptop GPU, 6 GB VRAM |
| Image generation | 8-step Turbo inference, quantized model, automatic memory fitting and VAE tiling |
| Concurrency | One local background generation worker for the GPU |
| Text generation | Small local instruction model with configurable maximum new tokens (32–1024) |
| Example performance | A logged 512 × 512 orchestration test completed image generation in approximately 43 seconds on the development laptop; actual latency varies |
| Network usage | Core local inference works offline after installation; external avatar URLs may require network access |

Important limitations:

- The small language model may produce imperfect responses or automatic intent classifications. Explicit Chat and Image modes provide a manual fallback.
- Larger resolutions can increase inference time and RAM/VRAM demand; 512 × 512 is the recommended demonstration starting point.
- Image regeneration uses text and context, not image-to-image or masked editing.
- Cancelling an already-running model subprocess, multi-GPU scheduling, and hosted production scaling are outside the current scope.
- The gallery filters and searches the images loaded in the frontend rather than providing server-side full-history search.
- Avatar customization uses image URLs; local avatar uploads and interface localization are not implemented.
- Known local job references can be recovered after a same-tab refresh; complete recovery of unknown jobs across browser sessions is outside the current scope.

## Repository hygiene

Commit source code, migrations, dependency manifests and lockfiles, and this README. Keep local configuration credentials, model weights, runtime binaries, generated images, virtual environments, frontend dependencies, and build output outside Git. For example, review your `.gitignore` for entries such as:

```gitignore
.env
.env.*
!.env.example
__pycache__/
*.pyc
.venv/
node_modules/
dist/
/models/
/outputs/
```

The project integrates separately licensed models, runtimes, and open-source libraries. The README does not assign a license to the project's own source code; review and document the chosen license and any third-party distribution requirements before publishing.

---

**Qwen Creative Studio** — a local creative workspace integrating conversational AI and image generation through a unified, persistent web application.
