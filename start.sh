#!/usr/bin/env bash
# Launch the MLX OpenAI-compatible server in the `mlx` conda env.
set -euo pipefail
exec conda run --no-capture-output -n mlx \
  python -m mlx_lm.server --host 127.0.0.1 --port 8080
