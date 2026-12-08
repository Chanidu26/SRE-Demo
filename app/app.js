const express = require('express');
const { Pool } = require('pg');
const { exporter, httpRequestCounter, httpRequestDuration, registerDbPoolMetrics } = require('./metrics');

const app = express();
const PORT = 8000;
const database = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 5,
});
let tasksTableInitialization;

// Register DB pool metrics right after creating `database`
registerDbPoolMetrics(database);

// Serve OTel metrics directly on your main Express server
app.get('/metrics', (req, res) => {
  exporter.getMetricsRequestHandler(req, res);
});

app.use((req, res, next) => {
  // Skip Kubernetes probes so they don't skew API traffic metrics
  if (req.path === '/healthz' || req.path === '/readyz') {
    return next();
  }
  const start = Date.now();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route ? req.route.path : 'unmatched',
      status_code: res.statusCode,
    };
    httpRequestCounter.add(1, labels);
    httpRequestDuration.record(Date.now() - start, labels);
  });
  next();
});

app.use(express.json());

async function ensureTasksTable() {
  if (!tasksTableInitialization) {
    tasksTableInitialization = database.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `).catch((error) => {
      tasksTableInitialization = undefined;
      throw error;
    });
  }
  await tasksTableInitialization;
}

app.get('/healthz', (req, res) => {
  res.json({ message: 'API is healthy!' });
});

app.post('/api/tasks', async (req, res) => {
  const { title, description = '' } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string') {
    return res.status(400).json({ error: 'title is required and description must be a string' });
  }

  try {
    await ensureTasksTable();
    const result = await database.query(
      'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING id, title, description, created_at',
      [title.trim(), description],
    );
    const task = result.rows[0];
    res.status(201).location(`/api/tasks/${task.id}`).json(task);
  } catch (error) {
    console.error('Failed to create task:', error);
    res.status(503).json({ error: 'task storage is unavailable' });
  }
});

app.get('/api/tasks', async (req, res) => {
  try {
    await ensureTasksTable();
    const result = await database.query(
      'SELECT id, title, description, created_at FROM tasks ORDER BY created_at DESC, id DESC',
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Failed to list tasks:', error);
    res.status(503).json({ error: 'task storage is unavailable' });
  }
});

app.get('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ error: 'task id must be a positive integer' });
  }

  try {
    await ensureTasksTable();
    const result = await database.query(
      'SELECT id, title, description, created_at FROM tasks WHERE id = $1',
      [id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'task not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Failed to get task:', error);
    res.status(503).json({ error: 'task storage is unavailable' });
  }
});

app.get('/readyz', async (req, res) => {
  try {
    await database.query('SELECT 1');
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    console.error('Database readiness check failed:', error);
    res.status(503).json({ status: 'not ready' });
  }
});

app.listen(PORT, () => {
  console.log(`API & metrics running on port ${PORT}`);
});
