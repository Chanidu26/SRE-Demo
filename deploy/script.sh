#!/usr/bin/env bash
set -euo pipefail

kubectl apply -k ../k8s/overlays/dev/

kubectl apply -k ../k8s/overlays/prod/

## helm install prometheus
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace

kubectl apply -f ../k8s/observability/prometheus.yaml

