import { el, button, icon } from './studio'
import type { Row } from './types'
import { num } from './tools'

export function monitorTools(
  id: string,
  controls: HTMLElement,
  stage: HTMLElement,
  rows: Row[],
  values: string[],
  selected: number,
  change: (index?: number) => void,
) {
  const root = stage.parentElement!
  function toggle(label: string, name: string, initial = false) {
    const node = button(label, () => apply(!root.classList.contains(name)))
    function apply(on: boolean) {
      root.classList.toggle(name, on)
      node.setAttribute('aria-pressed', String(on))
    }
    controls.append(node)
    apply(initial)
  }
  switch (id) {
    case 'code-film': {
      toggle('安全框', 'guides', true)
      const ease = el('select')
      ease.setAttribute('aria-label', '预演缓动')
      for (const label of ['平滑', '匀速', '急停']) ease.add(new Option(label, label))
      ease.value = root.dataset.ease || '平滑'
      ease.onchange = () => {
        root.dataset.ease = ease.value
      }
      controls.append(ease)
      break
    }
    case 'product': {
      toggle('细节放大', 'magnify')
      const light = el('input')
      light.type = 'range'
      light.min = '50'
      light.max = '145'
      light.value = '100'
      light.setAttribute('aria-label', '预览亮度')
      light.oninput = () => stage.style.setProperty('--exposure', light.value + '%')
      controls.append(icon('M12 2v2m0 16v2M2 12h2m16 0h2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'), light)
      stage.onpointermove = (e) => {
        const box = stage.getBoundingClientRect()
        stage.style.setProperty('--mx', ((e.clientX - box.left) / box.width) * 100 + '%')
        stage.style.setProperty('--my', ((e.clientY - box.top) / box.height) * 100 + '%')
      }
      break
    }
    case 'storyboard':
      toggle('构图线', 'guides')
      toggle('隐藏标注', 'clean')
      break
    case 'ugc': {
      toggle('镜像', 'mirror')
      const scale = el('input')
      scale.type = 'range'
      scale.min = '26'
      scale.max = '76'
      scale.value = '44'
      scale.setAttribute('aria-label', '提词字号')
      scale.oninput = () => stage.style.setProperty('--prompt-size', scale.value + 'px')
      controls.append(el('small', '字号'), scale)
      break
    }
    case 'trailer': {
      const row = rows[selected]
      for (const [name, k, by] of [
        ['入点 +1 帧', 1, 1],
        ['出点 −1 帧', 2, -1],
      ] as const) {
        const b = button(name, () => {
          row[k] = String(Math.max(0, Math.round(((Number(row[k]) * 24 + by) * 1000) / 24) / 1000))
          change()
        })
        b.disabled = !(+row[2] - Number(row[1]) > 1 / 24)
        b.title = '按 24 fps 修剪原片'
        controls.append(b)
      }
      break
    }
    case 'subtitle': {
      const modes = ['双语', '原文', '译文']
      for (const mode of modes) {
        const b = button(mode, () => {
          root.dataset.language = mode
          for (const item of controls.children) item.setAttribute('aria-pressed', String(item === b))
        })
        b.setAttribute('aria-pressed', String((root.dataset.language || '双语') === mode))
        controls.append(b)
      }
      break
    }
    case 'mv': {
      const bpm = el('b', num(values[1], 120) + ' BPM')
      const tap = button('点按测速', () => {
        const now = performance.now()
        if (now - (taps.at(-1) ?? 0) > 2000) taps.length = 0
        taps.push(now)
        if (taps.length > 8) taps.shift()
        if (taps.length > 1) {
          const speed = Math.round((60000 * (taps.length - 1)) / (now - taps[0]))
          if (speed >= 30 && speed <= 300) {
            bpm.textContent = speed + ' BPM'
            apply.disabled = false
          }
        } else {
          bpm.textContent = '继续点按'
          apply.disabled = true
        }
      })
      const taps: number[] = []
      const apply = button('采用', () => {
        values[1] = bpm.textContent!.split(' ')[0]
        change()
      })
      apply.disabled = true
      controls.append(bpm, tap, apply)
      break
    }
    case 'lesson':
      toggle('演示画笔', 'annotate')
      const overlay = el('canvas')
      overlay.width = 1280
      overlay.height = 720
      overlay.className = 'annotation'
      stage.append(overlay)
      const ctx = overlay.getContext('2d')!
      ctx.strokeStyle = '#e79552'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      const point = (e: PointerEvent) =>
        [(e.offsetX * 1280) / overlay.clientWidth, (e.offsetY * 720) / overlay.clientHeight] as const
      overlay.onpointerdown = (e) => {
        overlay.setPointerCapture(e.pointerId)
        ctx.beginPath()
        ctx.moveTo(...point(e))
      }
      overlay.onpointermove = (e) => {
        if (overlay.hasPointerCapture(e.pointerId)) {
          ctx.lineTo(...point(e))
          ctx.stroke()
        }
      }
      controls.append(button('擦除', () => ctx.clearRect(0, 0, 1280, 720)))
  }
}
