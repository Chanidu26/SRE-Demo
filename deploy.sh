#!/usr/bin/env bash
set -euo pipefail

# kubectl apply -k overlays/dev/

# kubectl apply -k overlays/prod/

kubectl apply -k k8s/base/

## helm install prometheus
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts

helm repo update

kubectl create namespace monitoring

helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  -f observability/custom-values.yaml

kubectl apply -f observability/monitor.yaml