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

# deploy observability monitoring k8s resources
kubectl apply -k monitoring/



## helm install EFK Stack logging

kubectl create namespace logging

helm repo add elastic https://helm.elastic.co
helm repo add fluent https://fluent.github.io/helm-charts
helm repo update

helm install elasticsearch elastic/elasticsearch \
  --namespace logging \
  --set replicas=1 \
  --set minimumMasterNodes=1 \
  --set persistence.labels.enabled=true \
  --set volumeClaimTemplate.resources.requests.storage=10Gi

helm install kibana elastic/kibana \
  --namespace logging \
  --set service.type=NodePort \
  --set service.nodePort=30601

helm install fluent-bit fluent/fluent-bit \
  --namespace logging \
  -f logging/fluent-bit-values.yaml




