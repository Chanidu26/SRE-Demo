const { metrics } = require('@opentelemetry/api');
const { MeterProvider } = require('@opentelemetry/sdk-metrics');
const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');

const exporter = new PrometheusExporter({ preventServerStart: true });
const meterProvider = new MeterProvider({ readers: [exporter] });
metrics.setGlobalMeterProvider(meterProvider);

const meter = metrics.getMeter('api-service');

const httpRequestCounter = meter.createCounter('http_requests_total', {
  description: 'Total HTTP requests',
});

const httpRequestDuration = meter.createHistogram('http_request_duration_ms', {
  description: 'HTTP request duration in milliseconds',
  unit: 'ms',
});

// Helper to monitor pg.Pool health
function registerDbPoolMetrics(pool) {
  const dbPoolConnections = meter.createObservableGauge('db_pool_connections', {
    description: 'PostgreSQL connection pool state',
  });

  dbPoolConnections.addCallback((result) => {
    result.observe(pool.totalCount, { state: 'total' });
    result.observe(pool.idleCount, { state: 'idle' });
    result.observe(pool.waitingCount, { state: 'waiting' });
  });
}

module.exports = {
  exporter,
  httpRequestCounter,
  httpRequestDuration,
  registerDbPoolMetrics,
};
