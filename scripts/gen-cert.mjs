import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const certDir = join(root, 'certs')
const keyPath = join(certDir, 'localhost-key.pem')
const certPath = join(certDir, 'localhost.pem')

if (existsSync(keyPath) && existsSync(certPath)) {
  console.log('HTTPS cert already exists in', certDir)
  process.exit(0)
}

const candidates = [
  process.env.OPENSSL,
  'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
  'openssl',
]
let openssl = candidates.find((c) => c && (c === 'openssl' || existsSync(c)))
if (!openssl) {
  console.error('openssl not found — install Git for Windows or set OPENSSL env var.')
  process.exit(1)
}

mkdirSync(certDir, { recursive: true })
execFileSync(openssl, [
  'req', '-x509', '-newkey', 'rsa:2048',
  '-keyout', keyPath, '-out', certPath,
  '-days', '3650', '-nodes',
  '-subj', '/CN=Lumina.com',
  '-addext', 'subjectAltName=DNS:Lumina.com,DNS:localhost,IP:127.0.0.1,IP:::1',
], { stdio: 'ignore' })

console.log('HTTPS cert generated in', certDir)
