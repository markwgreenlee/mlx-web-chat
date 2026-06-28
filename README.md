# MLX Web Chat

A local web chat UI for MLX language models on Apple Silicon. React + Vite
frontend talking directly to `mlx_lm.server`'s OpenAI-compatible streaming API.

## Prerequisites

- Apple Silicon Mac
- Conda env `mlx` with `mlx-lm` installed (Python 3.12)
- Node.js 18+

## Run

Two terminals:

**1. MLX server**

```bash
./start.sh
```

Serves the OpenAI-compatible API on `http://127.0.0.1:8080`. The model named in
the UI is downloaded from Hugging Face on first use (the first request to a new
model can take a while).

**2. Frontend**

```bash
npm install   # first time only
npm run dev
```

Open http://localhost:5173. Vite proxies `/v1/*` to the MLX server.

## Features

- Streaming responses with markdown + code highlighting
- Conversations saved to `localStorage` (sidebar to switch / delete)
- Editable system prompt
- Model selection (curated list + custom HF id), temperature, max tokens

## Tests

```bash
npm test
```

## Default model

`mlx-community/Qwen2.5-7B-Instruct-4bit` (~4 GB download on first use).
