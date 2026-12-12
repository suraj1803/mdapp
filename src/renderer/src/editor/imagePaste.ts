import { EditorSelection, type Extension } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

async function saveAndInsertImage(
  view: EditorView,
  file: File,
  insertPos?: number
): Promise<void> {
  try {
    const buffer = await file.arrayBuffer()
    const saved = await window.api.saveImage({
      data: new Uint8Array(buffer),
      mimeType: file.type || 'image/png',
      name: file.name
    })

    const alt = file.name
      ? file.name.replace(/\.[^.]+$/, '').replace(/[\[\]]/g, '') || 'image'
      : 'image'
    const markdown = `![${alt}](${saved.url})`

    const pos = insertPos ?? view.state.selection.main.from
    const to = insertPos ?? view.state.selection.main.to

    view.dispatch({
      changes: { from: pos, to, insert: markdown },
      selection: EditorSelection.cursor(pos + markdown.length),
      scrollIntoView: true
    })
  } catch (err) {
    console.error('Failed to save pasted image:', err)
  }
}

export const imagePasteExtension: Extension = EditorView.domEventHandlers({
  paste(event, view) {
    const items = event.clipboardData?.items
    if (!items) return false

    const imageFiles: File[] = []
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) imageFiles.push(file)
      }
    }

    if (imageFiles.length === 0) return false

    event.preventDefault()
    void (async () => {
      for (const file of imageFiles) {
        await saveAndInsertImage(view, file)
      }
    })()
    return true
  },

  drop(event, view) {
    const files = event.dataTransfer?.files
    if (!files || files.length === 0) return false

    const imageFiles = Array.from(files).filter((f) =>
      f.type.startsWith('image/')
    )
    if (imageFiles.length === 0) return false

    event.preventDefault()
    const dropPos =
      view.posAtCoords({ x: event.clientX, y: event.clientY }) ??
      view.state.selection.main.head

    void (async () => {
      for (const file of imageFiles) {
        await saveAndInsertImage(view, file, dropPos)
      }
    })()
    return true
  }
})
