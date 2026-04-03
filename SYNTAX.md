# LC Agents — Syntax Examples

Pipeline-based DSL for visual sonification live coding. Each line spawns an
agent that scans an image and generates sound from what it senses.

Core idea: `@ >> movement >> sensing >> mapping`

---

## Basics

```
# simplest agent — scan right, hear brightness as pitch
@ >> moveX 2 >> bright >> pitch 200..800

# vertical scan, trigger a note at brightness threshold
@ >> moveY 1 >> bright >> trigger 128

# circular movement, reading color
@ >> circle 150 1 >> color >> pitch 300..1200

# start at a specific position
@ 200,200 >> circle 50 1 >> bright >> pitch 300..900

# diagonal movement
@ >> move 2 1 >> bright >> pitch 200..800

# negative speed — scan right to left
@ 350,0 >> moveX -2 >> bright >> pitch 200..800
```

## Lifetime Control

```
# loop 3 times then stop
@ >> moveX 3 | loop 3 >> bright >> pitch 200..800

# live for 5 seconds
@ >> circle 150 1 | wait 5 >> color >> pitch 400..1000

# both: loop 3 times OR 10 seconds, whichever comes first
@ >> moveX 2 | loop 3 | wait 10 >> bright >> pitch 200..800
```

## Multiple Agents

Each line is one agent. No ceremony, no wrapping.

```
@ >> moveX 1 >> bright >> pitch 200..400
@ >> circle 100 2 >> color >> pitch 600..1000
@ 0,350 >> moveX 3 >> bright >> trigger 100
```

## Clearing

```
clear
```

Removes all agents and stops audio.

## Patterns

Values in brackets cycle through over time (inspired by TidalCycles):

```
# speed alternates between 1 and 3 each loop
@ >> moveX [1 3] >> bright >> pitch 200..800

# pitch range floor shifts over time
@ >> moveX 2 >> bright >> pitch [200 300 400]..800

# different trigger thresholds cycle
@ >> moveY 1 >> bright >> trigger [80 128 200]
```

## Signal Routing Between Agents

Named agents allow one agent's reading to feed another's parameter:

```
a = @ >> moveX 2 >> bright
@ >> circle 100 1 >> color >> pitch a..1000
```

Here `a` resolves to the first agent's current brightness reading (0–255),
so the pitch floor moves with what the horizontal scanner sees.

## Movement Modifiers

```
# bounce off edges instead of wrapping
@ >> moveX 2 | bounce >> bright >> pitch 200..800

# move with friction/damping
@ >> move 3 2 | drag 0.98 >> bright >> pitch 200..800

# random walk
@ >> wander 2 >> bright >> pitch 200..800
```

## Image Processing Layers

Agents can sense a processed version of the image instead of the raw pixels:

```
# edge-detected image
@ >> moveX 2 >> edges >> bright >> trigger 60

# blurred image (kernel size 5)
@ >> moveX 2 >> blur 5 >> bright >> pitch 200..800

# threshold mask
@ >> moveX 2 >> thresh 128 >> bright >> pitch 200..800
```

## Agent Interactions

```
# one agent follows another's trail (canon/fugue)
leader = @ >> moveX 2 >> bright >> pitch 200..600
@ >> follow leader 30 >> bright >> pitch 400..1000

# collision events
@ >> moveX 2 | tag "a" >> bright >> pitch 200..800
@ >> moveY 2 | tag "b" >> bright >> pitch 400..1000
on collide "a" "b" >> drum "kick"
```

## Timing and Rhythm

```
bpm 120

# agent completes one full scan per bar
@ >> moveX auto | sync 1bar >> bright >> pitch 200..800

# trigger quantized to 16th notes
@ >> moveX 2 >> bright >> trigger 128 | quant 16n
```

## Full Performance Example

```
clear
bpm 140

# bass — slow horizontal bounce, low register
@ >> moveX 1 | bounce >> bright >> pitch 60..300 | quant 8n

# melody — circular, mid register, shifting speed
@ 200,200 >> circle 80 [1 2 1 3] | wait 16 >> bright >> pitch 400..1200

# rhythm — fast vertical over edge-detected image
@ >> moveY 4 >> edges >> bright >> trigger [80 120 80 160] | quant 16n

# texture — wandering color reader, quiet
@ >> wander 1.5 >> color >> pitch 800..2000 >> amp 0.1..0.3
```

---

## Syntax Summary

| Element     | Syntax             | Notes                           |
| ----------- | ------------------ | ------------------------------- |
| Spawn agent | `@` or `@ x,y`     | Origin or explicit position     |
| Pipeline    | `>>`               | Chains stages left to right     |
| Modifier    | `\|` after a stage | Modifies the preceding stage    |
| Pattern     | `[1 2 3]`          | Cycles through values over time |
| Range       | `200..800`         | Numeric range (for mapping)     |
| Assignment  | `name = ...`       | Names an agent for routing      |
| Comment     | `# ...`            | Line comment                    |
| Clear       | `clear`            | Remove all agents, stop audio   |
| Tempo       | `bpm N`            | Set global BPM                  |

### Movement stages

| Stage    | Args          | Description                  |
| -------- | ------------- | ---------------------------- |
| `moveX`  | speed         | Horizontal scan              |
| `moveY`  | speed         | Vertical scan                |
| `move`   | speedX speedY | Diagonal scan                |
| `circle` | radius speed  | Circular path                |
| `wander` | speed         | Random walk                  |
| `follow` | agent delay   | Follow another agent's trail |

### Movement modifiers

| Modifier | Args     | Description                          |
| -------- | -------- | ------------------------------------ |
| `loop`   | N        | Repeat N times then stop             |
| `wait`   | seconds  | Live for N seconds                   |
| `bounce` | —        | Bounce off edges instead of wrapping |
| `drag`   | factor   | Apply friction to movement           |
| `tag`    | name     | Tag agent for collision detection    |
| `sync`   | duration | Sync scan to musical time            |

### Sensing stages

| Stage    | Args | Description                 |
| -------- | ---- | --------------------------- |
| `bright` | —    | Grayscale luminance (0–255) |
| `color`  | —    | Color value (0–255)         |

### Image processing stages

| Stage    | Args  | Description           |
| -------- | ----- | --------------------- |
| `edges`  | —     | Edge detection filter |
| `blur`   | size  | Gaussian blur         |
| `thresh` | value | Binary threshold mask |

### Mapping stages

| Stage     | Args      | Description                         |
| --------- | --------- | ----------------------------------- |
| `pitch`   | lo..hi    | Map sensor to frequency range       |
| `trigger` | threshold | Fire note when sensor crosses value |
| `amp`     | lo..hi    | Map sensor to amplitude range       |

### Mapping modifiers

| Modifier | Args     | Description                      |
| -------- | -------- | -------------------------------- |
| `quant`  | division | Quantize output to rhythmic grid |
