const { spawn } = require('node:child_process')
const path = require('node:path')
require('./Backend/config/setup')
const { PORT } = require('./Backend/config')
const children = []
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) if (child.exitCode === null) child.kill()
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

async function launch(folder, script, url, marker) {
  const existing = await fetch(url, { signal: AbortSignal.timeout(1800), redirect: 'error' })
    .then(r => r.text()).catch(() => '')
  if (existing.includes(marker)) {
    console.log(folder + ' is already running at ' + url)
    return
  }
  if (stopping) return
  const child = spawn(process.execPath, [script], { cwd: path.join(__dirname, folder), stdio: 'inherit' })
  children.push(child)
  child.on('exit', code => stop(code ?? 1))
}
Promise.all([
  launch('Backend', 'server.js', 'http://127.0.0.1:' + PORT + '/health', '"app":"citypick"'),
  launch('Frontend', 'node_modules/vite/bin/vite.js', 'http://localhost:5175/', '<title>CityPick')
]).catch(error => { console.error(error.message); stop(1) })
