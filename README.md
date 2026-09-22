# MLX Web Chat

A small, local web chat UI for running [MLX](https://github.com/ml-explore/mlx)
language models on Apple Silicon. A React + Vite frontend talks directly to
[`mlx_lm.server`](https://github.com/ml-explore/mlx-lm)'s OpenAI-compatible
streaming API — there is **no custom backend** and nothing leaves your machine.

- Streaming responses with markdown + code syntax highlighting
- Multiple conversations, saved in your browser (`localStorage`)
- Editable system prompt per conversation
- Model selection (curated list + any Hugging Face MLX model id), temperature, max tokens
- "Stop" mid-response and "Retry" on errors

> Everything runs locally. Models are downloaded from Hugging Face on first use
> and cached; there is no telemetry and no API key.

## Requirements

- An **Apple Silicon** Mac (M1/M2/M3/…)
- **Python 3.9+** with [`mlx-lm`](https://pypi.org/project/mlx-lm/) installed
- **Node.js 18+**

## Install

```bash
# 1. Get the code
git clone https://github.com/markwgreenlee/mlx-web-chat.git
cd mlx-web-chat

# 2. Install the Python MLX server (in a venv or conda env)
python3 -m venv .venv
source .venv/bin/activate
pip install mlx-lm

# 3. Install the frontend
npm install
```

(If you prefer conda: `conda create -n mlx python=3.12 && conda activate mlx && pip install mlx-lm`.)

## Run

You need two processes. Open two terminals:

**Terminal 1 — the MLX model server**

```bash
./start.sh
```

This serves the OpenAI-compatible API on `http://127.0.0.1:8080`.

`start.sh` looks for a Python that has `mlx-lm`: it uses `python3` if that can
import `mlx_lm` (so run it from your activated env), otherwise set `MLX_PYTHON`:

```bash
MLX_PYTHON=/path/to/env/bin/python ./start.sh
```

You can also override the bind address with `MLX_HOST` / `MLX_PORT`.

`start.sh` also defaults `MLX_MPI_LIBNAME` to a nonexistent path. `mlx_lm.server`
calls `mx.distributed.init()` on startup, which loads `libmpi.dylib`. With a
conda-based Python, that can resolve to conda's MPICH. MLX requires Open MPI, so
it aborts (exit 134) before the server ever starts listening.
This app is single-process, so the lookup is switched off. If you have Open MPI
installed and want it used:

```bash
MLX_MPI_LIBNAME=libmpi.dylib ./start.sh
```

**Terminal 2 — the web app**

```bash
npm run dev
```

Then open **http://localhost:5173**. Vite proxies `/v1/*` to the MLX server, so
the browser only ever talks to `localhost`.

## Usage

1. Type a message and press **Enter** (Shift+Enter for a newline) or click **Send**.
2. The reply streams in token by token, with markdown and code blocks rendered.
3. **Right panel:** pick a **Model**, set a **System prompt**, and adjust
   **Temperature** / **Max tokens**. These apply to the current conversation.
4. **Left panel:** **+ New chat** to start a fresh conversation, click a past
   chat to switch, or **×** to delete one. Conversations persist across reloads.
5. While a reply is generating, **Stop** halts it (partial text is kept). If the
   server is unreachable, the message shows an error with a **Retry** button.

**First run is slow:** the selected model downloads from Hugging Face the first
time you use it (the default, `Qwen2.5-7B-Instruct-4bit`, is ~4.3 GB). After
that it loads from cache. For a quick test, pick a smaller model such as
`mlx-community/Qwen2.5-1.5B-Instruct-4bit`.

Any MLX-format chat model works — browse
[mlx-community on Hugging Face](https://huggingface.co/mlx-community) and paste an
id into the model field's **Custom…** option.

> Note: these are offline language models with no internet access, so they can't
> look up live information (weather, news, etc.) — they answer from training data.

## Develop

```bash
npm test         # unit tests (Vitest)
npm run build    # type-check + production build
```

Source layout: pure logic in `src/lib` (SSE parser, reducer, storage, api),
the streaming hook in `src/hooks`, and React components in `src/components`.
The design spec and implementation plan live in `docs/`.

## License

MIT — see [LICENSE](LICENSE).
