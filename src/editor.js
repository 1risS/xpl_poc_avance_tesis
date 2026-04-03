import { EditorView, keymap } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { javascript } from '@codemirror/lang-javascript'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { oneDark } from '@codemirror/theme-one-dark'

let editorView

const evalKeybinding = keymap.of([
  {
    key: 'Ctrl-Enter',
    mac: 'Cmd-Enter',
    run: view => {
      const code = view.state.doc.toString()
      evalCode(code)
      return true
    }
  },
  {
    key: 'Ctrl-.',
    mac: 'Cmd-.',
    run: () => {
      if (typeof window.limpiar === 'function') {
        window.limpiar()
      }
      return true
    }
  }
])

function evalCode (code) {
  try {
    // Evaluate the code in the global scope
    const func = new Function(code)
    func()
  } catch (error) {
    console.error('Evaluation error:', error)
  }
}

export function setupEditor () {
  const startState = EditorState.create({
    doc: `// Exploradores - Experimento inicial
// Presioná Ctrl/Enter para evaluar
// Presioná Ctrl+. para limpiar
// El audio suena la evaluar el código

limpiar(); // Limpiar agentes previos

explorador()
  .moverX(2)
  .luminosidad()
  .tono([200, 800])
  .salida();
`,
    extensions: [
      javascript(),
      history(),
      oneDark,
      evalKeybinding,
      keymap.of(historyKeymap),
      keymap.of(defaultKeymap),
      EditorView.lineWrapping
    ]
  })

  editorView = new EditorView({
    state: startState,
    parent: document.querySelector('#editor')
  })
}

export function getEditorView () {
  return editorView
}
