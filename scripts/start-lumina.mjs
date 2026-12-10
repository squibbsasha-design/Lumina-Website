import https from 'node:https'
import net from 'node:net'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, openSync, closeSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = String.raw`E:\genshin 7.0\LunaGC_7.0.0-latest\LunaGC_7.0.0-latest`
const java = String.raw`C:\Program Files\Java\jdk-21.0.12\bin\java.exe`
const mongoRoot = path.join(process.env.USERPROFILE, 'mongodb')
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
const logs = path.join(root, 'logs')
mkdirSync(logs, { recursive: true })
function launch(exe, args, cwd, name) {
  const fd = openSync(path.join(logs, name + '.log'), 'a')
  const child = spawn(exe, args, { cwd, detached: true, windowsHide: true, stdio: ['ignore', fd, fd] })
  closeSync(fd)
  child.on('error', err => { console.error(`${name}: ${err.message}`); process.exitCode = 1 })
  child.unref()
}
function health(port) {
  return new Promise(resolve => {
    const req = https.get({ hostname: '127.0.0.1', port, path: '/lumina/places', rejectUnauthorized: false, timeout: 3000 }, res => {
      let body = ''
      res.on('data', chunk => { body += chunk })
      res.on('end', () => {
        try { const data = JSON.parse(body); resolve(res.statusCode === 200 && Array.isArray(data.places)) }
        catch { resolve(false) }
      })
      res.on('error', () => resolve(false))
    })
    req.on('timeout', () => req.destroy())
    req.on('error', () => resolve(false))
  })
}
function listening(port) {
  return new Promise(resolve => {
    const socket = net.connect({ host: '127.0.0.1', port })
    socket.setTimeout(1000)
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('error', () => resolve(false))
    socket.once('timeout', () => { socket.destroy(); resolve(false) })
  })
}
async function waitReady(port, seconds, label) {
  const until = Date.now() + seconds * 1000
  let next = 0
  while (Date.now() < until) {
    if (await health(port)) { console.log(`${label} ready.`); return }
    if (Date.now() >= next) { console.log(`Waiting for ${label}...`); next = Date.now() + 15000 }
    await delay(2000)
  }
  throw new Error(`${label} did not become ready. Check ${logs} and the game server logs/latest.log.`)
}
const lock = net.createServer()
try {
  await new Promise((resolve, reject) => { lock.once('error', reject); lock.listen(5174, '127.0.0.1', resolve) })
  console.log('Starting Lumina and checking its game backend...')
  if (!await health(443)) {
    const running = execFileSync('powershell.exe', ['-NoProfile', '-Command', String.raw`@(Get-CimInstance Win32_Process -Filter "name = 'java.exe'" | Where-Object { $_.CommandLine -match 'emu\.grasscutter\.Grasscutter|LunaGC.*\.jar' }).Count`], { encoding: 'utf8', windowsHide: true }).trim()
    if (Number(running) === 0) {
      if (await listening(443)) throw new Error('Port 443 is occupied, but the Lumina backend is unavailable. No existing process was stopped.')
      if (!existsSync(java) || !existsSync(path.join(server, 'LunaGC-7.0.0.jar'))) throw new Error('Game server or Java path is missing; check scripts/start-lumina.mjs.')
      if (!await listening(27017)) {
        const mongod = path.join(mongoRoot, 'mongodb-win32-x86_64-windows-7.0.14', 'bin', 'mongod.exe')
        if (!existsSync(mongod)) throw new Error('MongoDB executable is missing.')
        launch(mongod, ['--dbpath', path.join(mongoRoot, 'data', 'db'), '--logpath', path.join(mongoRoot, 'mongod.log'), '--logappend'], mongoRoot, 'mongodb-startup')
        for (let i = 0; i < 30 && !await listening(27017); i++) await delay(1000)
        if (!await listening(27017)) throw new Error('MongoDB did not start; check its log.')
      }
      launch(java, ['-cp', 'keyoverride;LunaGC-7.0.0.jar', 'emu.grasscutter.Grasscutter'], server, 'game-server-startup')
    }
    console.log('Game resources can take several minutes to load.')
    await waitReady(443, 420, 'game backend')
  } else console.log('Game backend already ready.')
  if (!await health(5173)) {
    if (!await listening(5173)) {
      if (!existsSync(path.join(root, 'node_modules/vite/bin/vite.js'))) throw new Error('Lumina dependencies are missing. Run npm.cmd install in the Lumina folder.')
      if (!existsSync(path.join(root, 'certs/localhost.pem')) || !existsSync(path.join(root, 'certs/localhost-key.pem'))) {
        execFileSync(process.execPath, ['scripts/gen-cert.mjs'], { cwd: root, stdio: 'inherit', windowsHide: true })
      }
      launch(process.execPath, ['node_modules/vite/bin/vite.js'], root, 'vite')
    }
    await waitReady(5173, 45, 'Lumina website and API proxy')
  }
  console.log('Lumina ready: https://localhost:5173')
  if (!process.argv.includes('--no-browser')) execFileSync('powershell.exe', ['-NoProfile', '-Command', "Start-Process 'https://localhost:5173'"], { windowsHide: true })
} catch (err) {
  console.error(err.code === 'EADDRINUSE' ? 'Another Lumina launcher is running, or startup port 5174 is occupied.' : err.message)
  process.exitCode = 1
} finally { lock.close() }
