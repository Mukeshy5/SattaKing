const { Server } = require('socket.io')
const cookieParser = require('cookie-parser')
const { verify } = require('../middleware/auth')
const config = require('../config')

module.exports = function socket(server) {
  const io = new Server(server, {
    cors: { credentials: true, origin: config.CLIENT_ORIGINS },
    allowRequest: (req, cb) => cb(null, !req.headers.origin || config.CLIENT_ORIGINS.includes(req.headers.origin))
  })
  io.engine.use(cookieParser())
  // Guest sockets can receive board invalidations only. The default namespace still requires a valid session.
  io.of('/public')
  io.use(async (socket, next) => {
    try {
      const { role, account, exp } = await verify(socket.request.cookies)
      socket.data = { role, id: account.id, exp }
      next()
    } catch { next(new Error('Unauthorized')) }
  })
  io.on('connection', socket => {
    socket.join([socket.data.role, socket.data.id])
    const timer = setTimeout(() => socket.disconnect(), Math.max(0, socket.data.exp * 1000 - Date.now()))
    socket.on('disconnect', () => clearTimeout(timer))
  })
  return io
}
