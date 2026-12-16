const { spawn } = require('node:child_process')
const path = require('node:path')
require('./Backend/config/setup')
const apps = [
  ['Backend', 'server.js'],
  ['Frontend', 'node_modules/vite/bin/vite.js']
].map(([folder, script]) => spawn(process.execPath, [script], {
  cwd: path.join(__dirname, folder), stdio: 'inherit'
}))
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of apps) if (child.exitCode === null) child.kill()
}
for (const child of apps) child.on('exit', code => stop(code || 0))
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
