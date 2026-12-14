#!/usr/bin/env bash
set -euo pipefail

# kubectl apply -k overlays/dev/

# kubectl apply -k overlays/prod/

kubectl apply -k base/

