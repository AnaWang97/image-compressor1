import { useState, useRef, useCallback, useEffect } from 'react'
import './App.css'

interface ImageInfo {
  file: File
  preview: string
  originalSize: number
}

function App() {
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null)
  const [compressedPreview, setCompressedPreview] = useState<string | null>(null)
  const [compressedSize, setCompressedSize] = useState<number>(0)
  const [quality, setQuality] = useState(80)
  const [isCompressing, setIsCompressing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const compressImage = useCallback(async (file: File, qualityValue: number) => {
    return new Promise<string>((resolve) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx?.drawImage(img, 0, 0)
        const compressedDataUrl = canvas.toDataURL('image/jpeg', qualityValue / 100)
        resolve(compressedDataUrl)
      }
      img.src = URL.createObjectURL(file)
    })
  }, [])

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }

    const preview = URL.createObjectURL(file)
    setImageInfo({ file, preview, originalSize: file.size })
    setCompressedPreview(null)
    setCompressedSize(0)

    setIsCompressing(true)
    const compressed = await compressImage(file, quality)
    setCompressedPreview(compressed)

    const base64Length = compressed.split(',')[1].length
    const compressedBytes = Math.floor((base64Length * 3) / 4)
    setCompressedSize(compressedBytes)
    setIsCompressing(false)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items
    if (items) {
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) handleFileSelect(file)
          break
        }
      }
    }
  }, [quality])

  const handleQualityChange = async (newQuality: number) => {
    setQuality(newQuality)
    if (imageInfo) {
      setIsCompressing(true)
      const compressed = await compressImage(imageInfo.file, newQuality)
      setCompressedPreview(compressed)
      const base64Length = compressed.split(',')[1].length
      setCompressedSize(Math.floor((base64Length * 3) / 4))
      setIsCompressing(false)
    }
  }

  const handleDownload = () => {
    if (!compressedPreview || !imageInfo) return
    const link = document.createElement('a')
    link.download = `compressed_${imageInfo.file.name}`
    link.href = compressedPreview
    link.click()
  }

  const handleReset = () => {
    setImageInfo(null)
    setCompressedPreview(null)
    setCompressedSize(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  return (
    <div className="app">
      <header className="header">
        <h1>Image Compressor</h1>
        <p>Upload, paste, or drag & drop images to compress</p>
      </header>

      <main className="main">
        {!imageInfo ? (
          <div
            className="upload-area"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="upload-icon">+</div>
            <p>Click to upload or drag & drop</p>
            <p className="paste-hint">Or paste image (Ctrl/Cmd + V)</p>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleInputChange} hidden />
          </div>
        ) : (
          <div className="result-area">
            <div className="image-comparison">
              <div className="image-box">
                <h3>Original</h3>
                <img src={imageInfo.preview} alt="Original" />
                <p className="size-info">{formatSize(imageInfo.originalSize)}</p>
              </div>
              <div className="image-box">
                <h3>Compressed</h3>
                {isCompressing ? (
                  <div className="loading">Compressing...</div>
                ) : (
                  <>
                    <img src={compressedPreview || ''} alt="Compressed" />
                    <p className="size-info">
                      {formatSize(compressedSize)}
                      {imageInfo.originalSize > 0 && (
                        <span className="savings">
                          (-{Math.round((1 - compressedSize / imageInfo.originalSize) * 100)}%)
                        </span>
                      )}
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="controls">
              <div className="quality-control">
                <label>Quality: {quality}%</label>
                <input type="range" min="10" max="100" value={quality} onChange={(e) => handleQualityChange(Number(e.target.value))} />
              </div>
              <div className="actions">
                <button className="btn btn-primary" onClick={handleDownload}>Download</button>
                <button className="btn btn-secondary" onClick={handleReset}>Reset</button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Images are compressed locally in your browser. No upload to server.</p>
      </footer>
    </div>
  )
}

export default App
