import { useCount, useCountNum } from './dom.js'

export const WHO = [
    '总经理', '副总经理', '总裁', '副总裁', '事业部总经理', '城市总经理', '分公司总经理',
    '总监', '销售总监', '售前总监', '区域总监', '大区总监', '财务总监', '运营总监', '市场总监', '技术总监',
    '部门经理', '项目经理', '区域经理', '大区经理', '城市经理', '渠道经理', '销售经理',
    '客户经理', '商务经理', '产品经理', '运营经理', '大客户经理', '团队负责人',
    '售前工程师', '解决方案工程师', '实施工程师', '交付工程师', '售后工程师', '技术支持工程师', '驻场工程师',
    '研发工程师', '软件开发工程师', '前端工程师', '后端工程师', '全栈工程师', '测试工程师', '质量工程师', '产品工程师', '算法工程师',
    '运维工程师', 'DevOps 工程师', 'SRE 工程师', '网络工程师', '系统工程师', '安全工程师', '数据工程师', '数据库工程师',
    '商务精英', '商界精英', '职场精英', '行业精英', '企业主', '合伙人', '创始人',
  ]

export const useWho = document.getElementById('useWho')

if (useWho) {
    let lastWho = -1
    const pickWho = () => {
      let next = Math.floor(Math.random() * WHO.length)
      if (next === lastWho) next = (next + 1) % WHO.length
      lastWho = next
      return WHO[next]
    }
    useWho.textContent = pickWho()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion) {
      setInterval(() => {
        if (document.hidden || useCount.hidden) return
        const line = useCount
        const from = line.getBoundingClientRect().width
        useWho.style.opacity = '0'
        setTimeout(() => {
          useWho.textContent = pickWho()
          // 宽度过渡：整行居中，字数一变会左右跳，用 FLIP 把跳变抹平
          const to = line.getBoundingClientRect().width
          line.style.transition = 'none'
          line.style.width = `${from}px`
          void line.offsetWidth
          line.style.transition = 'width 240ms ease-out'
          line.style.width = `${to}px`
          useWho.style.opacity = '1'
          setTimeout(() => {
            line.style.width = ''
            line.style.transition = ''
          }, 260)
        }, 180)
      }, 4500)
    }
  }

export let shownUseCount = null

export let useCountFrame = 0

export function renderUseCount(count, animate = true) {
    const target = Number(count)
    if (!Number.isFinite(target)) return
    useCount.hidden = false

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!animate || reduce || shownUseCount === null) {
      shownUseCount = target
      useCountNum.textContent = target.toLocaleString('zh-CN')
      return
    }

    // 数字滚动：从当前显示值过渡到新值，顺带让「实时刷新」看得见
    cancelAnimationFrame(useCountFrame)
    const from = shownUseCount
    const start = performance.now()
    const duration = 700
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      shownUseCount = Math.round(from + (target - from) * eased)
      useCountNum.textContent = shownUseCount.toLocaleString('zh-CN')
      if (t < 1) useCountFrame = requestAnimationFrame(step)
    }
    useCountFrame = requestAnimationFrame(step)
  }

export function pingUseCount() {
    try {
      if (sessionStorage.getItem('fapiao-merge-counted')) return
      sessionStorage.setItem('fapiao-merge-counted', '1')
    } catch {
      /* 隐私模式下无法用 sessionStorage 就只在内存里挡一次 */
      if (pingUseCount.done) return
      pingUseCount.done = true
    }
    fetch('/api/use', { method: 'POST' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && renderUseCount(data.count))
      .catch(() => {})
  }

export const refreshUseCount = () => {
    fetch('/api/use', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && renderUseCount(data.count, true))
      .catch(() => {})
  }

refreshUseCount()

setInterval(refreshUseCount, 30000)

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshUseCount()
  })
