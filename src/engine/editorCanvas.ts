import { fabric } from 'fabric'

export const VIBRANT_RED = '#ff0000'
export const SOFT_RED = 'rgba(255, 0, 0, 0.15)'

export interface EditorControlObject extends fabric.Object {
  id?: string
  customType?: 'textbox' | 'checkbox' | 'group'
  label?: string
  previewText?: string
  checkMark?: fabric.Text
  _checked?: boolean
  required?: boolean
  minLength?: number
  maxLength?: number
  pattern?: string
  validationType?: string
  fontFamilyId?: string
  originalLeft?: number
  originalTop?: number
  originalWidth?: number
  originalHeight?: number
  defaultText?: string
  text?: string
  fontSize?: number
  fontFamily?: string
}

const TO_OBJECT_PROPERTIES = [
  'id',
  'label',
  'customType',
  'previewText',
  'required',
  'minLength',
  'maxLength',
  'pattern',
  'fontFamilyId',
  'radioGroup',
  '_checked',
]

type FabricObjectOptions = fabric.IObjectOptions & {
  id?: string
  label?: string
  customType?: string
  previewText?: string
  fontFamilyId?: string
}

let toObjectPatched = false
function patchToObject() {
  if (toObjectPatched) return
  toObjectPatched = true
  const original = fabric.Object.prototype.toObject
  fabric.Object.prototype.toObject = function (propertiesToInclude?: string[]): any {
    return original.call(this, [...TO_OBJECT_PROPERTIES].concat(propertiesToInclude || []))
  }
}

export function snapGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize
}

export function saveControlState(obj: fabric.Object): void {
  const ctrl = obj as EditorControlObject
  ctrl.originalLeft = obj.left
  ctrl.originalTop = obj.top
  ctrl.originalWidth = obj.width
  ctrl.originalHeight = obj.height
}

export function restoreControlState(obj: fabric.Object): void {
  const ctrl = obj as EditorControlObject
  if (ctrl.originalLeft !== undefined) obj.set('left', ctrl.originalLeft)
  if (ctrl.originalTop !== undefined) obj.set('top', ctrl.originalTop)
  if (ctrl.originalWidth !== undefined) obj.set('width', ctrl.originalWidth)
  if (ctrl.originalHeight !== undefined) obj.set('height', ctrl.originalHeight)
}

export function getFontIdByDisplayName(
  displayName: string,
  fontList: { id: string; display_name: string }[],
  builtinFonts: { id: string; name: string }[],
): string {
  const dynamic = fontList.find(f => f.display_name === displayName)
  if (dynamic) return dynamic.id
  const builtin = builtinFonts.find(f => f.name === displayName)
  if (builtin) return builtin.id
  return displayName
}

function drawCenteringGuidelines(canvas: fabric.Canvas, isSnappingEnabled: () => boolean): void {
  const snap = 10
  function drawGuide(x1: number, y1: number, x2: number, y2: number) {
    const line = new fabric.Line([x1, y1, x2, y2], {
      stroke: '#00e676',
      strokeWidth: 1,
      selectable: false,
      evented: false,
      strokeDashArray: [5, 5] as unknown as number[],
    })
    ;(line as unknown as EditorControlObject).id = 'guide'
    canvas.add(line)
  }
  canvas.on('object:moving', function (e: fabric.IEvent) {
    if (!isSnappingEnabled()) return
    const active = e.target
    if (!active) return
    const center = active.getCenterPoint()
    const existingGuides = canvas.getObjects('line') as fabric.Line[]
    existingGuides.forEach(l => {
      if ((l as unknown as EditorControlObject).id === 'guide') canvas.remove(l)
    })
    canvas.getObjects().forEach(obj => {
      if (obj === active || (obj as unknown as EditorControlObject).id === 'guide') return
      const target = obj.getCenterPoint()
      if (Math.abs(center.x - target.x) < snap) {
        active.set({ left: target.x - (active.width! * active.scaleX!) / 2 }).setCoords()
        drawGuide(target.x, 0, target.x, canvas.getHeight() / canvas.getZoom())
      }
      if (Math.abs(center.y - target.y) < snap) {
        active.set({ top: target.y - (active.height! * active.scaleY!) / 2 }).setCoords()
        drawGuide(0, target.y, canvas.getWidth() / canvas.getZoom(), target.y)
      }
    })
  })
  canvas.on('object:modified', () => {
    const existingGuides = canvas.getObjects('line') as fabric.Line[]
    existingGuides.forEach(l => {
      if ((l as unknown as EditorControlObject).id === 'guide') canvas.remove(l)
    })
  })
}

function normalizeCheckboxGroup(obj: fabric.Object): void {
  const ctrl = obj as unknown as EditorControlObject
  const newWidth = obj.width! * obj.scaleX!
  const newHeight = obj.height! * obj.scaleY!
  const side = Math.round((newWidth + newHeight) / 2)
  obj.set({ width: side, height: side, scaleX: 1, scaleY: 1 })
  const group = obj as unknown as fabric.Group
  const rect = group._objects?.[0]
  if (rect) {
    rect.set({ width: side, height: side, scaleX: 1, scaleY: 1 })
  }
  if (ctrl.checkMark) ctrl.checkMark.set('fontSize', side * 0.8)
  obj.setCoords()
}

function normalizeTextbox(obj: fabric.Object): void {
  const newWidth = obj.width! * obj.scaleX!
  const newHeight = obj.height! * obj.scaleY!
  obj.set({ width: newWidth, height: newHeight, scaleX: 1, scaleY: 1 })
  obj.setCoords()
}

export function setupCanvas(
  canvasEl: HTMLCanvasElement,
  width: number,
  height: number,
  isSnappingEnabled: () => boolean,
): fabric.Canvas {
  patchToObject()

  const canvas = new fabric.Canvas(canvasEl, {
    width,
    height,
    backgroundColor: '#fff',
    preserveObjectStacking: true,
    selectionColor: 'rgba(33, 150, 243, 0.15)',
    selectionBorderColor: '#2196f3',
    selectionLineWidth: 1,
    uniScaleKey: 'shiftKey',
    centeredScaling: false,
  })

  fabric.Object.prototype.set({
    transparentCorners: false,
    cornerColor: '#2196f3',
    cornerStyle: 'circle',
    borderColor: '#2196f3',
    cornerSize: 8,
    padding: 5,
    lockScalingX: false,
    lockScalingY: false,
  })

  drawCenteringGuidelines(canvas, isSnappingEnabled)

  canvas.on('object:modified', (e: fabric.IEvent) => {
    const obj = e.target
    if (!obj || (obj as unknown as EditorControlObject).id === 'guide') return
    const ctrl = obj as unknown as EditorControlObject
    if (ctrl.customType === 'checkbox') {
      normalizeCheckboxGroup(obj)
      canvas.renderAll()
    } else if (ctrl.customType === 'textbox') {
      normalizeTextbox(obj)
      canvas.renderAll()
    }
  })

  return canvas
}

export function loadBackgroundImage(canvas: fabric.Canvas, url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    fabric.Image.fromURL(
      url,
      img => {
        img.set({ selectable: false, evented: false, originX: 'left', originY: 'top' })
        canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas))
        resolve()
      },
      { crossOrigin: 'anonymous' },
    )
  })
}

export function addTextControl(
  canvas: fabric.Canvas,
  fontList: { id: string; display_name: string }[],
  builtinFonts: { id: string; name: string }[],
): EditorControlObject {
  const id = `textbox_${Math.random().toString(36).substr(2, 5)}`
  const vpCenter = canvas.getVpCenter()
  let defaultFont = 'Arial'
  if (fontList.length > 0) defaultFont = fontList[0].display_name
  else if (builtinFonts.length > 0) defaultFont = builtinFonts[0].name

  const obj = new fabric.Textbox('预览文本', {
    left: vpCenter.x - 50,
    top: vpCenter.y - 50,
    id,
    label: '未定义字段',
    customType: 'textbox',
    width: 180,
    fontSize: 22,
    backgroundColor: SOFT_RED,
    fill: '#000',
    stroke: VIBRANT_RED,
    strokeWidth: 1,
    hasBorders: true,
    fontFamily: defaultFont,
  } as FabricObjectOptions) as EditorControlObject
  obj.fontFamilyId = getFontIdByDisplayName(defaultFont, fontList, builtinFonts)
  obj.previewText = '预览文本'
  canvas.add(obj)
  return obj
}

export function addCheckboxControl(canvas: fabric.Canvas): EditorControlObject {
  const id = `checkbox_${Math.random().toString(36).substr(2, 5)}`
  const vpCenter = canvas.getVpCenter()
  const rect = new fabric.Rect({
    width: 35,
    height: 35,
    fill: 'transparent',
    stroke: VIBRANT_RED,
    strokeWidth: 3,
    originX: 'center',
    originY: 'center',
  })
  const checkMark = new fabric.Text('✓', {
    fontSize: 28,
    fontFamily: 'Arial',
    fill: '#2c5f2d',
    visible: false,
    originX: 'center',
    originY: 'center',
  })
  const group = new fabric.Group([rect, checkMark], {
    left: vpCenter.x - 50,
    top: vpCenter.y - 50,
    id,
    label: '未定义字段',
    customType: 'checkbox',
    subTargetCheck: true,
    width: 35,
    height: 35,
  } as FabricObjectOptions) as unknown as EditorControlObject
  group._checked = false
  group.checkMark = checkMark
  canvas.add(group)
  return group
}

export function updateCheckDisplay(obj: fabric.Object, checked: boolean): void {
  const ctrl = obj as EditorControlObject
  ctrl._checked = checked
  if (ctrl.checkMark) ctrl.checkMark.set('visible', checked)
  if (obj.canvas) obj.canvas.renderAll()
}

export function selectObject(canvas: fabric.Canvas, obj: fabric.Object): void {
  canvas.setActiveObject(obj)
  canvas.renderAll()
}

export function setObjectLocked(obj: fabric.Object, locked: boolean): void {
  obj.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockRotation: locked,
    lockScalingX: locked,
    lockScalingY: locked,
  })
}

export function validateEditorText(obj: fabric.Object): string | null {
  const ctrl = obj as unknown as EditorControlObject
  const text = ctrl.text || ''
  if (ctrl.minLength && text.length < ctrl.minLength) {
    obj.set('stroke', '#ff0000')
    return `文本长度不能小于${ctrl.minLength}`
  }
  if (ctrl.maxLength && text.length > ctrl.maxLength) {
    obj.set('stroke', '#ff0000')
    return `文本长度不能大于${ctrl.maxLength}`
  }
  if (ctrl.pattern && !new RegExp(ctrl.pattern).test(text)) {
    obj.set('stroke', '#ff0000')
    return '格式不正确'
  }
  obj.set('stroke', VIBRANT_RED)
  return null
}

export function applyRulesToControls(canvas: fabric.Canvas, rules: any[]): void {
  const controls = canvas.getObjects().filter(obj => {
    const ctrl = obj as unknown as EditorControlObject
    return ctrl.id && ctrl.customType && ctrl.id !== 'guide'
  }) as unknown as EditorControlObject[]

  controls.forEach(ctrl => {
    ctrl.required = false
    ctrl.minLength = null as unknown as number
    ctrl.maxLength = null as unknown as number
    ctrl.pattern = null as unknown as string
    ctrl.validationType = null as unknown as string
    if (ctrl.customType === 'checkbox') {
      ctrl._checked = false
      if (ctrl.checkMark) ctrl.checkMark.set('visible', false)
    }
  })

  rules.forEach(rule => {
    if (rule.type === 'required') {
      const target = controls.find(c => c.id === rule.target)
      if (target) target.required = true
    } else if (rule.type === 'default_value') {
      const target = controls.find(c => c.id === rule.target)
      if (target) {
        if (target.customType === 'checkbox') {
          target._checked = rule.defaultValue === true
          if (target.checkMark) target.checkMark.set('visible', target._checked)
        } else if (target.customType === 'textbox') {
          const defaultText = rule.defaultValue || ''
          target.set('text', defaultText)
          target.previewText = defaultText
        }
      }
    } else if (rule.type === 'validation') {
      const target = controls.find(c => c.id === rule.target)
      if (target && target.customType === 'textbox') {
        target.minLength = rule.minLength || null
        target.maxLength = rule.maxLength || null
        target.pattern = rule.pattern || null
        target.validationType = rule.validationType || 'text'
      }
    }
  })

  canvas.renderAll()
}

export function getControlsFromCanvas(canvas: fabric.Canvas): any[] {
  return canvas
    .getObjects()
    .filter(o => (o as unknown as EditorControlObject).id && (o as unknown as EditorControlObject).id !== 'guide')
    .map(obj => {
      const ctrl = obj as unknown as EditorControlObject
      return {
        id: ctrl.id,
        type: ctrl.customType,
        label: ctrl.label,
        x: Math.round(obj.left || 0),
        y: Math.round(obj.top || 0),
        width: Math.round(obj.width || 0),
        height: Math.round(obj.height || 0),
        fontSize: ctrl.fontSize,
        fontFamily: ctrl.fontFamily,
        defaultText: ctrl.customType === 'textbox' ? ctrl.previewText || '' : undefined,
      }
    })
}

export function applyControlsToCanvas(canvas: fabric.Canvas, controls: any[]): void {
  controls.forEach((ctrl: any) => {
    let obj: EditorControlObject
    if (ctrl.type === 'textbox') {
      obj = new fabric.Textbox(ctrl.defaultText || '', {
        left: ctrl.x,
        top: ctrl.y,
        id: ctrl.id,
        label: ctrl.label,
        customType: ctrl.type,
        width: ctrl.width,
        fontSize: ctrl.fontSize,
        fontFamily: ctrl.fontFamily,
        backgroundColor: SOFT_RED,
        stroke: VIBRANT_RED,
        strokeWidth: 1,
      } as FabricObjectOptions) as EditorControlObject
      obj.previewText = ctrl.defaultText || ''
    } else {
      const rect = new fabric.Rect({
        width: ctrl.width,
        height: ctrl.height,
        fill: 'transparent',
        stroke: VIBRANT_RED,
        strokeWidth: 3,
        originX: 'center',
        originY: 'center',
      })
      const checkMark = new fabric.Text('✓', {
        fontSize: ctrl.width * 0.8,
        fontFamily: 'Arial',
        fill: '#2c5f2d',
        visible: false,
        originX: 'center',
        originY: 'center',
      })
      const group = new fabric.Group([rect, checkMark], {
        left: ctrl.x,
        top: ctrl.y,
        id: ctrl.id,
        label: ctrl.label,
        customType: ctrl.type,
        subTargetCheck: true,
        width: ctrl.width,
        height: ctrl.height,
      } as FabricObjectOptions) as unknown as EditorControlObject
      group._checked = false
      group.checkMark = checkMark
      obj = group
    }
    canvas.add(obj)
  })
  canvas.renderAll()
}

function drawTextHandwritten(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  fontFamily: string,
): void {
  ctx.save()
  const globalTilt = (Math.random() - 0.5) * 2
  ctx.translate(x, y)
  ctx.rotate((globalTilt * Math.PI) / 180)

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
    const charRotation = ((Math.random() - 0.5) * 3 * Math.PI) / 180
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
    void inkIntensity
  }
  ctx.restore()
}

function drawCheckHandwritten(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  ctx.save()
  const centerX = x + size / 2
  const centerY = y + size / 2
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

export function generateTextLayerDataURLEditor(
  canvas: fabric.Canvas,
  controls: EditorControlObject[],
): string {
  const offCanvas = document.createElement('canvas')
  const w = canvas.getWidth()
  const h = canvas.getHeight()
  offCanvas.width = w
  offCanvas.height = h
  const offCtx = offCanvas.getContext('2d')
  if (!offCtx) throw new Error('无法创建离屏画布')
  offCtx.clearRect(0, 0, offCanvas.width, offCanvas.height)

  controls.forEach(ctrl => {
    if (!ctrl.visible) return
    if (ctrl.customType === 'textbox' && ctrl.text && ctrl.text.trim() !== '') {
      const fontSize = ctrl.fontSize || 28
      const fontFamily = ctrl.fontFamily || 'Arial'
      offCtx.font = `${fontSize}px '${fontFamily}', sans-serif`
      offCtx.textBaseline = 'top'
      drawTextHandwritten(offCtx, ctrl.text.trim(), ctrl.left || 0, ctrl.top || 0, fontSize, fontFamily)
    } else if (ctrl.customType === 'checkbox' && ctrl._checked) {
      const size = ctrl.width || 35
      drawCheckHandwritten(offCtx, ctrl.left || 0, ctrl.top || 0, size)
    }
  })

  const dataURL = offCanvas.toDataURL('image/png')
  if (!dataURL || dataURL === 'data:,') {
    throw new Error('生成文本图层失败')
  }
  return dataURL
}
