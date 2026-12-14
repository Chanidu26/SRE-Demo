#!/usr/bin/env bash
set -euo pipefail

# deploy base application k8s resources
kubectl apply -k k8s/base/

## helm install prometheus
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts

helm repo update

kubectl create namespace monitoring

helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  -f custom-values.yaml

# deploy observability k8s resources
kubectl apply -k observability/