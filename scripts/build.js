// 编译 src 到 miniprogram_dist，并同步一份到示例项目。
// 不压缩：压缩工具可能删掉 'worklet' 指令，导致 Skyline 动画失效。
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const src = path.join(root, 'src')
const dist = path.join(root, 'miniprogram_dist')
const { name } = require('../package.json')
// 与开发者工具「构建 npm」的产物位置一致，示例的引用方式因此和真实使用者相同
const exampleDist = path.join(root, 'example/miniprogram_npm', name)

const isSource = (file) => file.endsWith('.ts') && !file.endsWith('.d.ts')

function build() {
  const tsc = path.join(path.dirname(require.resolve('typescript/package.json')), 'bin/tsc')
  fs.rmSync(dist, { recursive: true, force: true })

  const { status } = spawnSync(process.execPath, [tsc, '-p', root], { stdio: 'inherit' })
  if (status !== 0) return false

  // wxml / wxss / wxs / json / d.ts 原样复制
  fs.cpSync(src, dist, { recursive: true, filter: (file) => !isSource(file) && !file.endsWith('.DS_Store') })

  fs.rmSync(exampleDist, { recursive: true, force: true })
  fs.cpSync(dist, exampleDist, { recursive: true })
  console.log(`[build] ${path.relative(root, dist)}`)
  return true
}

const ok = build()

if (process.argv.includes('--watch')) {
  let timer = null
  fs.watch(src, { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(build, 100)
  })
  console.log('[build] watching src')
} else if (!ok) {
  process.exit(1)
}
