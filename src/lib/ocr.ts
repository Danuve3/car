let workerInstance: import('tesseract.js').Worker | null = null

async function getWorker(digitsOnly = false) {
  const { createWorker } = await import('tesseract.js')
  if (!workerInstance) {
    workerInstance = await createWorker(['spa', 'eng'])
  }
  if (digitsOnly) {
    await workerInstance.setParameters({ tessedit_char_whitelist: '0123456789' })
  } else {
    await workerInstance.setParameters({ tessedit_char_whitelist: '' })
  }
  return workerInstance
}

export async function ocrOdometer(imageFile: File): Promise<string> {
  const worker = await getWorker(true)
  const { data } = await worker.recognize(imageFile)
  return data.text.replace(/\D/g, '').trim()
}

export async function ocrDocument(imageFile: File): Promise<string> {
  const worker = await getWorker(false)
  const { data } = await worker.recognize(imageFile)
  return data.text.trim()
}

export function terminateOCR() {
  if (workerInstance) {
    workerInstance.terminate()
    workerInstance = null
  }
}
