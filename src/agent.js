import * as Tone from 'tone'

// Global agent registry
export const agents = []

// Named synth voices for audio output
const synthVoices = new Map()
let audioInitialized = false
let audioInitPromise = null
let activationVersion = 0
let synthInstanceCount = 0

function createDedicatedSynthName () {
  synthInstanceCount += 1
  return `synth-${synthInstanceCount}`
}

function normalizeSynthName (name) {
  if (typeof name !== 'string') {
    return 'default'
  }

  const trimmedName = name.trim()
  return trimmedName || 'default'
}

function createSynthVoice () {
  const gainNode = new Tone.Gain(0.5).toDestination()
  const synth = new Tone.Synth().connect(gainNode)
  return { synth, gainNode }
}

function getSynthVoice (name = 'default') {
  const normalizedName = normalizeSynthName(name)

  if (!synthVoices.has(normalizedName)) {
    synthVoices.set(normalizedName, createSynthVoice())
  }

  return {
    name: normalizedName,
    voice: synthVoices.get(normalizedName)
  }
}

function releaseAllSynthVoices () {
  synthVoices.forEach(({ synth }) => {
    if (synth?.envelope?.value) {
      synth.triggerRelease()
    }
  })
}

// Initialize audio (must be called after user interaction)
async function initAudio () {
  if (audioInitialized) {
    return true
  }

  if (!audioInitPromise) {
    audioInitPromise = Tone.start()
      .then(() => {
        audioInitialized = true
        console.log('Audio initialized')
        return true
      })
      .catch(error => {
        console.error('Failed to initialize audio:', error)
        return false
      })
      .finally(() => {
        audioInitPromise = null
      })
  }

  return audioInitPromise
}

export class Explorador {
  constructor (x = 0, y = 0) {
    this.x = x
    this.y = y
    this.moveConfig = null
    this.senseConfig = null
    this.mapConfig = null
    this.trail = []
    this.maxTrailLength = 50
    this.time = 0
    this.lastTriggerValue = 0
    this.loopCount = Infinity // How many times to loop (-1 = infinite)
    this.currentLoop = 0
    this.duration = Infinity // How long to keep agent alive (in seconds)
    this.createdAt = Date.now()
    this.startX = x
    this.startY = y
    this.hasCustomPosition = x !== 0 || y !== 0
    this.debugEnabled = false
    this.synthName = createDedicatedSynthName()
    this.lastSensorLabel = 'lectura'
    this.lastSensorValue = null
    this.lastMapLabel = 'mapeo'
    this.lastMapValue = null
  }

  // Métodos de movimiento
  moverX (speed) {
    this.moveConfig = { type: 'moveX', speed }
    return this
  }

  moverY (speed) {
    this.moveConfig = { type: 'moveY', speed }
    return this
  }

  mover (speedX, speedY) {
    this.moveConfig = { type: 'move', speedX, speedY }
    return this
  }

  circulo (radius, speed) {
    this.moveConfig = { type: 'circle', radius, speed }
    return this
  }

  // Métodos de control
  repetir (iterations) {
    this.loopCount = iterations
    return this
  }

  esperar (seconds) {
    this.duration = seconds * 1000 // Convertir a milisegundos
    return this
  }

  pos (x, y) {
    this.x = x
    this.y = y
    this.startX = x
    this.startY = y
    this.hasCustomPosition = true
    return this
  }

  sinte (name) {
    if (arguments.length === 0) {
      this.synthName = 'default'
      return this
    }

    this.synthName = normalizeSynthName(name)
    return this
  }

  debug () {
    this.debugEnabled = true
    return this
  }

  // Métodos de sensado
  luminosidad () {
    this.senseConfig = { type: 'brightness' }
    return this
  }

  color () {
    this.senseConfig = { type: 'color' }
    return this
  }

  // Métodos de mapeo
  tono (range) {
    this.mapConfig = { type: 'pitch', range }
    return this
  }

  amplitud (range) {
    this.mapConfig = { type: 'amplitude', range }
    return this
  }

  disparar (threshold) {
    this.mapConfig = { type: 'trigger', threshold }
    return this
  }

  // Activar el explorador
  async salida () {
    const currentActivationVersion = activationVersion
    const audioReady = await initAudio()

    if (!audioReady || currentActivationVersion !== activationVersion) {
      return this
    }

    getSynthVoice(this.synthName)

    this.startX = this.x
    this.startY = this.y
    this.createdAt = Date.now()
    this.currentLoop = 0
    this.trail = []
    agents.push(this)
    return this
  }

  // Check if agent should be removed
  shouldRemove (img) {
    // Check duration
    const elapsed = Date.now() - this.createdAt
    if (elapsed >= this.duration) {
      return true
    }

    // Check loop count
    if (this.loopCount !== Infinity && this.currentLoop >= this.loopCount) {
      return true
    }

    return false
  }

  // Update agent position and behavior
  update (p, img) {
    if (!this.moveConfig || !img || !img.pixels || img.pixels.length === 0)
      return

    // Update movement
    switch (this.moveConfig.type) {
      case 'moveX':
        this.x += this.moveConfig.speed
        // Detectar cruce de borde y contar iteración
        if (this.moveConfig.speed > 0 && this.x >= img.width) {
          this.x = 0
          this.currentLoop++
        } else if (this.moveConfig.speed < 0 && this.x <= 0) {
          this.x = img.width
          this.currentLoop++
        }
        break

      case 'moveY':
        this.y += this.moveConfig.speed
        // Detectar cruce de borde y contar iteración
        if (this.moveConfig.speed > 0 && this.y >= img.height) {
          this.y = 0
          this.currentLoop++
        } else if (this.moveConfig.speed < 0 && this.y <= 0) {
          this.y = img.height
          this.currentLoop++
        }
        break

      case 'move':
        this.x += this.moveConfig.speedX
        this.y += this.moveConfig.speedY
        // Detectar cruce de borde y contar iteración (contar cuando cualquier borde se cruza)
        let edgeCrossed = false
        if (this.moveConfig.speedX > 0 && this.x >= img.width) {
          this.x = 0
          edgeCrossed = true
        } else if (this.moveConfig.speedX < 0 && this.x <= 0) {
          this.x = img.width
          edgeCrossed = true
        }
        if (this.moveConfig.speedY > 0 && this.y >= img.height) {
          this.y = 0
          edgeCrossed = true
        } else if (this.moveConfig.speedY < 0 && this.y <= 0) {
          this.y = img.height
          edgeCrossed = true
        }
        if (edgeCrossed) {
          this.currentLoop++
        }
        break

      case 'circle':
        const centerX = this.hasCustomPosition ? this.startX : img.width / 2
        const centerY = this.hasCustomPosition ? this.startY : img.height / 2
        this.time += this.moveConfig.speed * 0.01
        this.x = centerX + Math.cos(this.time) * this.moveConfig.radius
        this.y = centerY + Math.sin(this.time) * this.moveConfig.radius
        break
    }

    // Keep position within bounds
    this.x = Math.max(0, Math.min(img.width - 1, this.x))
    this.y = Math.max(0, Math.min(img.height - 1, this.y))

    // Add to trail
    this.trail.push({ x: this.x, y: this.y })
    if (this.trail.length > this.maxTrailLength) {
      this.trail.shift()
    }

    // Sense and map to audio
    this.senseAndMap(img)
  }

  senseAndMap (img) {
    if (!this.senseConfig || !this.mapConfig || !img?.pixels?.length) return

    let sensorValue = 0
    let sensorLabel = 'lectura'

    // Get pixel data
    const x = Math.floor(this.x)
    const y = Math.floor(this.y)
    const idx = (x + y * img.width) * 4
    const red = img.pixels[idx]
    const green = img.pixels[idx + 1]
    const blue = img.pixels[idx + 2]

    if (![red, green, blue].every(Number.isFinite)) {
      return
    }

    // Sense
    switch (this.senseConfig.type) {
      case 'brightness':
        sensorValue = (red + green + blue) / 3
        sensorLabel = 'luminosidad'
        break

      case 'color':
        // Use red channel for now (could be expanded)
        sensorValue = red
        sensorLabel = 'color'
        break
    }

    if (!Number.isFinite(sensorValue)) {
      return
    }

    this.lastSensorLabel = sensorLabel
    this.lastSensorValue = sensorValue

    const { name: synthName, voice } = getSynthVoice(this.synthName)

    // Map to audio
    switch (this.mapConfig.type) {
      case 'pitch':
        const [minFreq, maxFreq] = this.mapConfig.range
        const freq = minFreq + (sensorValue / 255) * (maxFreq - minFreq)
        this.lastMapLabel = `tono -> ${synthName}`
        this.lastMapValue = Number.isFinite(freq)
          ? `${Math.round(freq)} Hz`
          : null
        if (voice && Number.isFinite(freq) && freq > 0) {
          voice.synth.frequency.rampTo(freq, 0.05)
          if (!voice.synth.envelope.value) {
            voice.synth.triggerAttack(freq)
          }
        }
        break

      case 'amplitude':
        const [minAmp, maxAmp] = this.mapConfig.range
        const amplitude = minAmp + (sensorValue / 255) * (maxAmp - minAmp)
        const safeAmplitude = Math.max(0, Math.min(1, amplitude))
        this.lastMapLabel = `amplitud -> ${synthName}`
        this.lastMapValue = safeAmplitude.toFixed(2)
        if (voice) {
          voice.gainNode.gain.rampTo(safeAmplitude, 0.05)
        }
        break

      case 'trigger':
        // Trigger note when crossing threshold
        const didTrigger =
          this.lastTriggerValue < this.mapConfig.threshold &&
          sensorValue >= this.mapConfig.threshold
        this.lastMapLabel = `disparo -> ${synthName}`
        this.lastMapValue = didTrigger
          ? `activado @ ${this.mapConfig.threshold}`
          : `esperando @ ${this.mapConfig.threshold}`
        if (
          this.lastTriggerValue < this.mapConfig.threshold &&
          sensorValue >= this.mapConfig.threshold
        ) {
          if (voice) {
            voice.synth.triggerAttackRelease('C4', '16n')
          }
        }
        this.lastTriggerValue = sensorValue
        break
    }
  }

  // Draw agent visualization
  draw (p, imageLayout) {
    if (!imageLayout) {
      return
    }

    const projectX = value => imageLayout.offsetX + value * imageLayout.scale
    const projectY = value => imageLayout.offsetY + value * imageLayout.scale

    // Draw trail
    p.push()
    p.noFill()
    p.stroke(100, 200, 255, 100)
    p.strokeWeight(Math.max(1, imageLayout.scale * 2))
    p.beginShape()
    this.trail.forEach(pt => {
      p.vertex(projectX(pt.x), projectY(pt.y))
    })
    p.endShape()
    p.pop()

    // Draw agent
    p.push()
    p.fill(255)
    p.noStroke()
    p.circle(
      projectX(this.x),
      projectY(this.y),
      Math.max(8, imageLayout.scale * 12)
    )
    p.pop()

    if (this.debugEnabled) {
      this.drawDebugTooltip(p, imageLayout)
    }
  }

  drawDebugTooltip (p, imageLayout) {
    const circleX = imageLayout.offsetX + this.x * imageLayout.scale
    const circleY = imageLayout.offsetY + this.y * imageLayout.scale
    const lines = [
      `x: ${Math.round(this.x)}  y: ${Math.round(this.y)}`,
      `${this.lastSensorLabel}: ${this.formatDebugValue(this.lastSensorValue)}`,
      `${this.lastMapLabel}: ${this.formatDebugValue(this.lastMapValue)}`
    ]
    const paddingX = 10
    const paddingY = 8
    const lineHeight = 16
    const tooltipWidth =
      Math.max(...lines.map(line => p.textWidth(line))) + paddingX * 2
    const tooltipHeight = lines.length * lineHeight + paddingY * 2
    const desiredX = circleX + 14
    const desiredY = circleY - tooltipHeight - 14
    const tooltipX = p.constrain(desiredX, 8, p.width - tooltipWidth - 8)
    const tooltipY = p.constrain(desiredY, 8, p.height - tooltipHeight - 8)

    p.push()
    p.textFont('monospace')
    p.textSize(12)
    p.noStroke()
    p.fill(0, 0, 0, 180)
    p.rect(tooltipX, tooltipY, tooltipWidth, tooltipHeight, 6)
    p.fill(255)

    lines.forEach((line, index) => {
      p.text(
        line,
        tooltipX + paddingX,
        tooltipY + paddingY + 12 + index * lineHeight
      )
    })

    p.pop()
  }

  formatDebugValue (value) {
    if (value == null) {
      return '-'
    }

    if (typeof value === 'number') {
      return Number.isInteger(value) ? `${value}` : value.toFixed(2)
    }

    return String(value)
  }
}

// Función global para crear exploradores
window.explorador = (x, y) => new Explorador(x, y)

// Función para limpiar todos los exploradores
window.limpiar = () => {
  activationVersion++
  agents.length = 0
  releaseAllSynthVoices()
}
