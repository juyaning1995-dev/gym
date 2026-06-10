const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const root = __dirname
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const out = fs.openSync(path.join(root, 'vite-dev.detached.log'), 'a')
const err = fs.openSync(path.join(root, 'vite-dev.detached.err.log'), 'a')

const child = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', '5173'], {
  cwd: root,
  detached: true,
  stdio: ['ignore', out, err],
  windowsHide: true,
})

child.unref()
console.log(child.pid)
