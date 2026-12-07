import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const publicDir = path.join(root, 'public')

fs.mkdirSync(publicDir, { recursive: true })

const LOGO = {
  viewBox: '0 0 1030 1024',
  disc: { cx: 518.96, cy: 512, r: 511.976 },
  paths: [
    'M485.833 393.878h66.245v50.79h-66.245z m0-77.277h66.245v35.327h-66.245z m194.311 103.78v-26.503h-64.037v50.79h39.75c17.663 0 25.735-8.072 24.287-24.288z m-322.369-26.503h64.037v50.79h-64.037z',
    'M518.96 0C236.205 0 6.984 229.213 6.984 512.024 6.984 794.779 236.204 1024 518.96 1024s511.976-229.221 511.976-511.976C1030.936 229.214 801.714 0 518.96 0z m-247.3 274.651h499.016v41.958h-154.56v35.327H744.18v68.452c1.456 44.158-19.871 65.51-64.029 64.03H293.738v-132.49h128.066V316.6H271.651v-41.95zM728.725 515.32v41.958H309.194V515.32h419.532zM271.659 756.005V718.47c45.614-8.831 76.525-30.91 92.74-66.237h70.66c-23.566 60.334-78.044 94.94-163.4 103.772z m496.809 0c-85.388-8.832-139.857-43.438-163.392-103.78h68.452c19.112 35.327 50.782 57.414 94.94 66.237v37.543z m4.416-121.443H563.126v55.198c1.448 47.093-23.567 69.892-75.077 68.452h-55.197v-41.95h24.287c23.526 1.448 34.566-8.111 33.126-28.71v-52.99h-225.23v-41.95h507.849v41.95z',
  ],
}

function logoGroup(x, y, size) {
  const scale = size / 1024
  return `<g transform="translate(${x},${y}) scale(${scale})">
    <circle cx="${LOGO.disc.cx}" cy="${LOGO.disc.cy}" r="${LOGO.disc.r}" fill="#ffffff"/>
    ${LOGO.paths.map((d) => `<path d="${d}" fill="#0958d9"/>`).join('')}
  </g>`
}

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="12%" cy="0%" r="70%">
      <stop offset="0%" stop-color="#e6f4ff"/>
      <stop offset="100%" stop-color="#fafbfc"/>
    </radialGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0958d9"/>
      <stop offset="100%" stop-color="#003eb3"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g1)"/>
  <rect x="0" y="0" width="1200" height="6" fill="#0958d9"/>
  ${logoGroup(80, 68, 64)}
  <text x="160" y="112" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="28" font-weight="700" fill="#0f172a">发票匣子</text>
  <text x="80" y="250" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="58" font-weight="700" fill="#0f172a">把散在各处的发票，</text>
  <text x="80" y="330" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="58" font-weight="700" fill="#0958d9">收进一个匣子。</text>
  <text x="80" y="400" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="24" fill="#475569">Windows 发票管理 · 收票 / 归集 / 合并打印</text>
  <rect x="80" y="452" width="360" height="54" rx="8" fill="url(#g2)"/>
  <text x="110" y="487" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="20" font-weight="700" fill="#ffffff">下载 Windows 版</text>
  <text x="80" y="560" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="18" fill="#5b6673">fapiaobox.download · v2.21.18</text>
  <g opacity="0.9">
    <rect x="720" y="170" width="400" height="290" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
    <rect x="720" y="170" width="400" height="44" rx="10" fill="#f4f6f9"/>
    <circle cx="742" cy="192" r="5" fill="#cbd5e1"/>
    <circle cx="758" cy="192" r="5" fill="#cbd5e1"/>
    <circle cx="774" cy="192" r="5" fill="#cbd5e1"/>
    <rect x="744" y="238" width="140" height="12" rx="6" fill="#0f172a"/>
    <rect x="744" y="264" width="240" height="8" rx="4" fill="#e2e8f0"/>
    <rect x="744" y="296" width="352" height="52" rx="6" fill="#fafbfc" stroke="#e2e8f0"/>
    <rect x="758" y="312" width="110" height="8" rx="4" fill="#cbd5e1"/>
    <rect x="758" y="328" width="70" height="6" rx="3" fill="#e2e8f0"/>
    <rect x="1000" y="312" width="80" height="20" rx="10" fill="#e6f4ff"/>
    <rect x="744" y="362" width="352" height="52" rx="6" fill="#fafbfc" stroke="#e2e8f0"/>
    <rect x="758" y="378" width="150" height="8" rx="4" fill="#cbd5e1"/>
    <rect x="758" y="394" width="90" height="6" rx="3" fill="#e2e8f0"/>
    <rect x="1000" y="378" width="80" height="20" rx="10" fill="#ecfdf5"/>
    <rect x="744" y="428" width="352" height="20" rx="6" fill="#e2e8f0"/>
  </g>
</svg>`

await sharp(Buffer.from(ogSvg)).png().toFile(path.join(publicDir, 'og.png'))
console.log('[make-og] public/og.png')

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO.viewBox}" width="512" height="512">
  <circle cx="${LOGO.disc.cx}" cy="${LOGO.disc.cy}" r="${LOGO.disc.r}" fill="#ffffff"/>
  ${LOGO.paths.map((d) => `<path d="${d}" fill="#0958d9"/>`).join('')}
</svg>`

for (const size of [180, 512]) {
  await sharp(Buffer.from(iconSvg)).resize(size, size).png().toFile(path.join(publicDir, `icon-${size}.png`))
  console.log(`[make-og] public/icon-${size}.png`)
}
