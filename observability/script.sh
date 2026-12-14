#!/usr/bin/env bash
set -euo pipefail

## helm install prometheus
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace
  -f custom-values.yaml

kubectl apply -f monitor.yaml