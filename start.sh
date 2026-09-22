#!/usr/bin/env bash
# Launch the MLX OpenAI-compatible server (mlx_lm.server) on 127.0.0.1:8080.
#
# Finding the right Python: this needs a Python that has `mlx-lm` installed.
#   1. If MLX_PYTHON is set, use it (point it at your env's python).
#   2. Else use `python3` if it can import mlx_lm (e.g. you've activated a venv
#      or conda env that has mlx-lm).
#   3. Else fall back to a common conda location (/opt/anaconda3/envs/mlx).
# Override anytime, e.g.:  MLX_PYTHON=/path/to/env/bin/python ./start.sh
set -euo pipefail

HOST="${MLX_HOST:-127.0.0.1}"
PORT="${MLX_PORT:-8080}"

# mlx_lm.server calls mx.distributed.init() on startup, which dlopens
# libmpi.dylib. With a conda-based Python that can resolve to conda's MPICH;
# MLX requires Open MPI and aborts (SIGABRT) before the server ever listens.
# This UI is single-process, so point the MPI lookup at nothing by default.
# To really use MPI (with Open MPI installed):
#   MLX_MPI_LIBNAME=libmpi.dylib ./start.sh
export MLX_MPI_LIBNAME="${MLX_MPI_LIBNAME:-/nonexistent/libmpi.dylib}"

find_python() {
  if [ -n "${MLX_PYTHON:-}" ]; then
    echo "$MLX_PYTHON"; return
  fi
  if python3 -c 'import mlx_lm' >/dev/null 2>&1; then
    command -v python3; return
  fi
  if [ -x /opt/anaconda3/envs/mlx/bin/python ] \
     && /opt/anaconda3/envs/mlx/bin/python -c 'import mlx_lm' >/dev/null 2>&1; then
    echo /opt/anaconda3/envs/mlx/bin/python; return
  fi
  echo ""
}

PY="$(find_python)"

if [ -z "$PY" ] || ! "$PY" -c 'import mlx_lm' >/dev/null 2>&1; then
  cat >&2 <<'EOF'
Could not find a Python with mlx-lm installed.

Install it (Apple Silicon Mac required), e.g.:
  python3 -m venv .venv && source .venv/bin/activate
  pip install mlx-lm

Then either run start.sh from that activated environment, or point MLX_PYTHON at it:
  MLX_PYTHON=/path/to/env/bin/python ./start.sh
EOF
  exit 1
fi

echo "Starting mlx_lm.server with: $PY  (http://$HOST:$PORT)"
exec "$PY" -m mlx_lm.server --host "$HOST" --port "$PORT"
