#!/usr/bin/env bash
# Launch the MLX OpenAI-compatible server using the `mlx` conda env's Python.
# We call the env interpreter by absolute path rather than `conda run`/`conda
# activate`, which on this machine resolve `python` to the system Python 2.7.
set -euo pipefail

MLX_PYTHON="${MLX_PYTHON:-/opt/anaconda3/envs/mlx/bin/python}"

if [ ! -x "$MLX_PYTHON" ]; then
  echo "MLX Python not found at $MLX_PYTHON" >&2
  echo "Set MLX_PYTHON to your mlx env's python, e.g.:" >&2
  echo "  MLX_PYTHON=\$(conda run -n mlx which python) ./start.sh" >&2
  exit 1
fi

exec "$MLX_PYTHON" -m mlx_lm.server --host 127.0.0.1 --port 8080
