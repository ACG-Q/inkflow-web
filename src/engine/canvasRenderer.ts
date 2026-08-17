export interface RenderControl {
  id: string
  type: 'textbox' | 'checkbox'
  x: number
  y: number
  width: number
  height: number
  fontSize?: number
  fontFamily?: string
}

export function drawPaperTexture(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = 'rgba(248, 245, 230, 0.12)'
  ctx.fillRect(0, 0, width, height)
  for (let i = 0; i < 200; i++) {
    ctx.beginPath()
    ctx.moveTo(Math.random() * width, Math.random() * height)
    ctx.lineTo(Math.random() * width, Math.random() * height)
    ctx.strokeStyle = `rgba(100, 80, 50, ${Math.random() * 0.08})`
    ctx.lineWidth = 0.5 + Math.random() * 1
    ctx.stroke()
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(80, 60, 40, ${Math.random() * 0.1})`
    ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1)
  }
  ctx.restore()
}

export function drawTextOnContext(ctx: CanvasRenderingContext2D, text: string, ctrl: RenderControl): void {
  ctx.save()
  const fontSize = ctrl.fontSize || 28
  let fontFamily = ctrl.fontFamily || 'Arial'
  const builtinFontMap: Record<string, string> = { 'Arial': 'Arial, sans-serif' }
  if (builtinFontMap[fontFamily]) {
    fontFamily = builtinFontMap[fontFamily]
  } else {
    fontFamily = `'${fontFamily}', sans-serif`
  }
  ctx.font = `${fontSize}px ${fontFamily}`
  ctx.textBaseline = 'top'

  const globalTilt = (Math.random() - 0.5) * 2
  ctx.translate(ctrl.x, ctrl.y)
  ctx.rotate(globalTilt * Math.PI / 180)

  let xOffset = 0
  let baseLineY = 0
  const chars = text.split('')

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]
    if (char === ' ') {
      xOffset += fontSize * 0.4
      continue
    }

    baseLineY += (Math.random() - 0.5) * 0.8
    baseLineY = Math.min(Math.max(baseLineY, -2), 2)
    const jitterY = (Math.random() - 0.5) * 2 + baseLineY
    const charRotation = (Math.random() - 0.5) * 3 * Math.PI / 180
    const inkOpacity = 0.85 + Math.random() * 0.15
    const inkIntensity = 60 + Math.random() * 70

    ctx.save()
    ctx.translate(xOffset, jitterY)
    ctx.rotate(charRotation)

    ctx.shadowBlur = 0.8
    ctx.shadowColor = 'rgba(0,0,0,0.15)'
    ctx.fillStyle = `rgba(20, 20, 25, ${inkOpacity})`
    ctx.fillText(char, 0, 0)
    ctx.shadowBlur = 0
    ctx.restore()

    const inkSpots = Math.random() > 0.85 ? Math.floor(Math.random() * 2) + 1 : 0
    for (let s = 0; s < inkSpots; s++) {
      ctx.save()
      const spotX = xOffset + (Math.random() - 0.5) * fontSize * 0.4
      const spotY = jitterY + (Math.random() - 0.5) * fontSize * 0.3
      ctx.translate(spotX, spotY)
      const spotSize = Math.random() * 1.5 + 0.5
      ctx.beginPath()
      ctx.arc(0, 0, spotSize, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(30, 30, 35, ${0.3 + Math.random() * 0.4})`
      ctx.fill()
      ctx.restore()
    }

    const charWidth = ctx.measureText(char).width
    const spacingVariation = (Math.random() - 0.5) * 1.5
    xOffset += charWidth + spacingVariation
  }
  ctx.restore()
}

export function drawCheckOnContext(ctx: CanvasRenderingContext2D, ctrl: RenderControl): void {
  ctx.save()
  const size = ctrl.width || 32
  const centerX = ctrl.x + size / 2
  const centerY = ctrl.y + size / 2
  const offset = size * 0.25
  const randomOffset = () => (Math.random() - 0.5) * size * 0.03
  const startX = centerX - offset + randomOffset()
  const startY = centerY + randomOffset()
  const midX = centerX - offset * 0.4 + randomOffset()
  const midY = centerY + offset * 0.9 + randomOffset()
  const endX = centerX + offset + randomOffset()
  const endY = centerY - offset * 0.6 + randomOffset()

  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.quadraticCurveTo(startX + 3, startY + 4, midX, midY)
  ctx.quadraticCurveTo(midX + 2, midY - 2, endX, endY)
  ctx.lineWidth = Math.max(3, size * 0.12)
  ctx.strokeStyle = '#1a1a1a'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowBlur = 1.2
  ctx.shadowColor = 'rgba(0,0,0,0.3)'
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.restore()
}

export function renderPreview(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  bgImg: HTMLImageElement
  controls: RenderControl[]
  getValue: (id: string) => any
  isVisible: (id: string) => boolean
}): void {
  const { ctx, width, height, bgImg, controls, getValue, isVisible } = params
  if (!bgImg.complete || bgImg.naturalWidth === 0) return
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(bgImg, 0, 0, width, height)
  drawPaperTexture(ctx, width, height)

  controls.forEach(ctrl => {
    if (!isVisible(ctrl.id)) return

    const value = getValue(ctrl.id)
    if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
      drawTextOnContext(ctx, String(value).trim(), ctrl)
    } else if (ctrl.type === 'checkbox' && value === true) {
      drawCheckOnContext(ctx, ctrl)
    }
  })
}

export function generateTextLayerDataURL(params: {
  width: number
  height: number
  controls: RenderControl[]
  getValue: (id: string) => any
  isVisible: (id: string) => boolean
}): string {
  const { width, height, controls, getValue, isVisible } = params
  const offCanvas = document.createElement('canvas')
  offCanvas.width = width
  offCanvas.height = height
  const offCtx = offCanvas.getContext('2d')
  if (!offCtx) throw new Error('生成文本图层失败')
  offCtx.clearRect(0, 0, offCanvas.width, offCanvas.height)
  offCtx.globalCompositeOperation = 'source-over'

  drawPaperTexture(offCtx, offCanvas.width, offCanvas.height)

  controls.forEach(ctrl => {
    if (!isVisible(ctrl.id)) return

    const value = getValue(ctrl.id)
    if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
      drawTextOnContext(offCtx, String(value).trim(), ctrl)
    } else if (ctrl.type === 'checkbox' && value === true) {
      drawCheckOnContext(offCtx, ctrl)
    }
  })

  const dataURL = offCanvas.toDataURL('image/png')
  if (!dataURL || dataURL === 'data:,') {
    throw new Error('生成文本图层失败')
  }
  return dataURL
}