import p5 from 'p5'
import { agents } from './agent.js'

let img
let p5Instance
let imageReady = false

function getCanvasSize () {
  const container = document.querySelector('#canvas-container')

  return {
    width: container?.clientWidth || 800,
    height: container?.clientHeight || 600
  }
}

function getImageLayout (p) {
  if (!img || !img.width || !img.height) {
    return null
  }

  const scale = Math.min(p.width / img.width, p.height / img.height)
  const drawWidth = img.width * scale
  const drawHeight = img.height * scale

  return {
    offsetX: (p.width - drawWidth) / 2,
    offsetY: (p.height - drawHeight) / 2,
    drawWidth,
    drawHeight,
    scale
  }
}

const sketch = p => {
  p.setup = function () {
    const { width, height } = getCanvasSize()
    const canvas = p.createCanvas(width, height)
    canvas.parent('canvas-container')

    p.loadImage(
      '/pixxelCat.png',
      loadedImage => {
        loadedImage.loadPixels()
        img = loadedImage
        imageReady = true
      },
      error => {
        imageReady = false
        console.error('No se pudo cargar pixxelCat.png:', error)
      }
    )
  }

  p.draw = function () {
    p.background(10)
    const imageLayout = getImageLayout(p)

    // Dibujar la imagen si está cargada
    if (imageReady && img && imageLayout) {
      p.image(
        img,
        imageLayout.offsetX,
        imageLayout.offsetY,
        imageLayout.drawWidth,
        imageLayout.drawHeight
      )
    }

    // Actualizar y dibujar todos los exploradores, remover los expirados
    for (let i = agents.length - 1; i >= 0; i--) {
      const explorador = agents[i]
      explorador.update(p, imageReady ? img : null)
      explorador.draw(p, imageLayout)

      // Remover explorador si se debe remover
      if (explorador.shouldRemove(imageReady ? img : null)) {
        agents.splice(i, 1)
      }
    }
  }

  p.windowResized = function () {
    const { width, height } = getCanvasSize()
    p.resizeCanvas(width, height)
  }
}

export function setupSketch () {
  p5Instance = new p5(sketch)
}

export function getP5Instance () {
  return p5Instance
}

export function getImage () {
  return img
}
