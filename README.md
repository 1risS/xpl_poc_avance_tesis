# LC Agents - Visual Sonification Live Coding

Entorno de live coding en el navegador donde agentes recorren una imagen y convierten lo que leen en sonido.

## Getting Started

```bash
pnpm install
pnpm dev
```

Abrí http://localhost:5173 en el navegador.

## Cómo funciona

- Panel izquierdo: editor CodeMirror para escribir código.
- Panel derecho: canvas P5.js con la imagen y los agentes.

Shortcuts:

- `Ctrl+Enter` o `Cmd+Enter`: evaluar el bloque actual del editor.
- `Ctrl+.` o `Cmd+.`: ejecutar `limpiar()` y frenar todos los agentes.

El audio se inicializa a partir de la interacción del usuario al evaluar código.

## API actual

La API pública actual usa nombres en español:

```javascript
explorador()
  .pos(x, y)
  .moverX(2)
  .luminosidad()
  .tono([200, 800])
  .salida()
```

También sigue funcionando `explorador(x, y)` como forma corta. Si no definís posición, `explorador()` empieza en `(0, 0)`.

## Métodos disponibles

### Movimiento

- `moverX(speed)` mueve horizontalmente.
- `moverY(speed)` mueve verticalmente.
- `mover(speedX, speedY)` mueve en diagonal.
- `circulo(radius, speed)` recorre una órbita circular.

### Control

- `repetir(iterations)` limita la cantidad de vueltas o recorridos.
- `esperar(seconds)` limita la vida del agente por tiempo.
- `pos(x, y)` mueve el punto inicial del agente sin tener que pasarlo en el constructor.
- `debug()` muestra un tooltip junto al círculo con coordenadas, lectura y mapeo actual.
- Si no usás `sinte(...)`, el agente crea una voz nueva y exclusiva.
- `sinte()` selecciona la voz compartida `default`.
- `sinte(name)` selecciona una voz compartida por nombre.

### Sensado

- `luminosidad()` lee brillo promedio del pixel actual en rango `0..255`.
- `color()` lee el canal rojo del pixel actual en rango `0..255`.

### Mapeo

Cada agente aplica un mapeo activo por vez. Si llamás más de un mapeo, queda el último.

- `tono([minFreq, maxFreq])` mapea la lectura a frecuencia continua.
- `amplitud([min, max])` mapea la lectura a ganancia. Conviene usar valores entre `0` y `1`.
- `disparar(threshold)` dispara una nota al cruzar un umbral.

### Activación y utilidades

- `salida()` activa el agente y lo agrega al canvas.
- `limpiar()` elimina todos los agentes y libera las voces activas.

## Ejemplos

### Scanner horizontal básico

```javascript
limpiar()

explorador()
  .moverX(2)
  .luminosidad()
  .tono([200, 800])
  .salida()
```

### Ritmo vertical por umbral

```javascript
explorador()
  .moverY(1)
  .luminosidad()
  .disparar(128)
  .salida()
```

### Modo debug

```javascript
explorador(120, 80)
  .circulo(60, 1)
  .color()
  .tono([300, 1200])
  .debug()
  .salida()
```

### Dos sintes separados

```javascript
limpiar()

explorador()
  .moverX(1)
  .luminosidad()
  .tono([80, 220])
  .salida()

explorador()
  .circulo(90, 1)
  .color()
  .tono([400, 1200])
  .salida()
```

En este caso cada agente crea su propio sinte, aunque no llames a `limpiar()` entre uno y otro.

### Usar el sinte default compartido

```javascript
limpiar()

explorador()
  .sinte()
  .moverX(1)
  .luminosidad()
  .tono([200, 700])
  .salida()

explorador()
  .sinte()
  .moverY(1)
  .color()
  .amplitud([0.1, 0.9])
  .salida()
```

En ese caso ambos agentes escriben sobre la voz compartida `default`.

### Dos agentes sobre el mismo sinte

```javascript
limpiar()

explorador()
  .sinte('pad')
  .moverX(1)
  .luminosidad()
  .tono([200, 700])
  .salida()

explorador()
  .sinte('pad')
  .moverY(1)
  .color()
  .amplitud([0.1, 0.9])
  .salida()
```

En ese caso ambos agentes escriben sobre la misma voz, pero en parámetros distintos.

### Posición inicial explícita

```javascript
explorador()
  .pos(200, 200)
  .circulo(50, 1)
  .luminosidad()
  .tono([300, 900])
  .salida()
```

Con `circulo(radius, speed)`, una posición explícita pasa a funcionar como centro de la órbita.

## Estado actual de la documentación

Hoy la implementación documentada acá es la cadena JavaScript basada en `explorador()`. El archivo [SYNTAX.md](SYNTAX.md) describe una DSL más ambiciosa, pero esa sintaxis todavía no es la API ejecutable principal del proyecto.

## Arquitectura

- `main.js`: punto de entrada.
- `editor.js`: configuración de CodeMirror y shortcuts del editor.
- `sketch.js`: canvas P5.js, imagen y dibujo de agentes.
- `agent.js`: clase `Explorador`, movimiento, sensado y ruteo de audio.
- `style.css`: layout visual.

## Stack

- Vite
- P5.js
- CodeMirror 6
- Tone.js
