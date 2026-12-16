const express = require('express')
const http = require('node:http')
const mongoose = require('mongoose')
const cors = require('cors')
const helmet = require('helmet')
const cookieParser = require('cookie-parser')
const { rateLimit } = require('express-rate-limit')
const config = require('./config')
const { connect, write } = require('./config/database')
const { check, errors } = require('./utils/errors')
const { recover } = require('./services/rounds')
const { remind } = require('./services/events')
const routes = require('./routes')
const sockets = require('./socket')

async function createApp() {
  await connect()
  await write(() => recover())
  const app = express()
  const server = http.createServer(app)
  const io = sockets(server)
  app.set('io', io)
  app.set('trust proxy', config.TRUST_PROXY)
  app.use(helmet(), require('compression')())
  app.get('/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1
    res.status(ok ? 200 : 503).json({ app: 'citypick', database: ok ? 'connected' : 'unavailable' })
  })
  app.use('/api', cors({ origin: config.CLIENT_ORIGINS, credentials: true }), (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    check(!req.headers.origin || config.CLIENT_ORIGINS.includes(req.headers.origin), 403, 'Origin not allowed.')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      check(req.is('application/json') || req.get('X-CityPick') === '1', 415, 'Send a JSON request.')
    }
    next()
  }, rateLimit({ limit: 900, windowMs: 60000, message: { message: 'Too many requests. Try again in a minute.' } }),
  express.json({ limit: '24kb' }), cookieParser(), routes)
  app.use((req, res) => res.status(404).json({ message: 'Endpoint not found.' }))
  app.use(errors)
  return { app, server, io }
}

async function start(port = config.PORT) {
  const { app, server, io } = await createApp()
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, config.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1', resolve)
  })
  let running = false
  async function tick() {
    if (running) return
    running = true
    try {
      const count = await write(async () => await recover() + await remind())
      if (count) io.emit('refresh')
    } catch (e) { console.error(new Date().toISOString(), 'Background processing failed', e.name, e.code) }
    finally { running = false }
  }
  const interval = setInterval(tick, 30000)
  await tick()
  return { server, io, close: async () => {
    clearInterval(interval)
    await io.close()
    await mongoose.disconnect()
  } }
}
if (require.main === module) {
  start().then(({ close }) => {
    console.log('CityPick API listening on port ' + config.PORT + ' · MongoDB ' + config.MONGO_DB)
    process.once('SIGTERM', close)
    process.once('SIGINT', close)
  }).catch(err => {
    console.error('Startup failed:', err.publicMessage || err.name, err.code || '', 'Check MongoDB and Backend/.env.')
    process.exit(1)
  })
}
let serverlessApp
async function handler(req, res) {
  if (!serverlessApp) serverlessApp = createApp().then(({ app }) => app)
  const app = await serverlessApp
  return app(req, res)
}
module.exports = { start, createApp, handler }
