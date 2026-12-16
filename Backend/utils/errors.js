function check(ok, status, message) {
  if (!ok) throw Object.assign(new Error(message), { status, publicMessage: message })
}
function errors(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.name === 'ZodError') {
    const first = error.issues[0]
    return res.status(400).json({ message: [first.path.join('.'), first.message].filter(Boolean).join(' – ') })
  }
  if (error.code === 11000) return res.status(409).json({ message: 'That ' + Object.keys(error.keyPattern || {})[0] + ' is already in use.' })
  if (error.publicMessage) return res.status(error.status).json({ message: error.publicMessage })
  if (error.status === 400 || error.status === 413) return res.status(error.status).json({ message: 'Invalid request body.' })
  console.error(new Date().toISOString(), req.method, req.path, error.name, error.code || '', error.stack?.split('\n').slice(1, 4).join('\n'))
  res.status(500).json({ message: 'Could not complete this request. Refresh before retrying.' })
}
module.exports = { check, errors }
