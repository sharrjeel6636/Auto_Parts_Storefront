'use client'

import React, { useState } from 'react'
import type { ImportError, ImportResult } from '../lib/import'

type FileType = 'parts' | 'fitment'

interface ImportJob {
  id: string | number
}

const ImportView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null)
  const [fileType, setFileType] = useState<FileType>('parts')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [job, setJob] = useState<ImportJob | null>(null)
  const [csvContent, setCsvContent] = useState<string>('')

  // File ya type badalne par purana dry run hata dein
  const resetDryRun = () => {
    setResult(null)
    setJob(null)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    resetDryRun()
    setCsvContent('')
    const selected = e.target.files?.[0] ?? null
    setFile(selected)
    if (!selected) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setCsvContent(event.target?.result as string)
    }
    reader.readAsText(selected)
  }

  const handleDryRun = async () => {
    if (!file || !csvContent) return
    setLoading(true)
    resetDryRun()
    try {
      const response = await fetch('/api/import_jobs/dry-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileType,
          csvContent,
          fileName: file.name,
        }),
      })
      const data = await response.json()
      if (data.error) {
        alert(data.error)
      } else {
        setResult(data.result)
        setJob(data.job)
      }
    } catch (err: unknown) {
      console.error(err)
      alert('Error during dry run')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    if (!job || !csvContent) return
    setLoading(true)
    try {
      const response = await fetch(`/api/import_jobs/confirm/${job.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvContent }),
      })
      const data = await response.json()
      if (data.error) {
        alert(data.error)
      } else {
        setResult(data.result)
        setJob(null) // dobara confirm na ho
        alert('Import completed successfully')
      }
    } catch (err: unknown) {
      console.error(err)
      alert('Error during import')
    } finally {
      setLoading(false)
    }
  }

  const downloadErrorReport = () => {
    if (!result) return
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`
    const headers = 'Row,Column,Reason\n'
    const csv = result.errors
      .map((e: ImportError) => `${e.row},${quote(e.column)},${quote(e.reason)}`)
      .join('\n')
    const blob = new Blob([headers + csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `error_report_${fileType}_${new Date().toISOString()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>CSV Import</h1>
      <div style={{ marginBottom: '20px' }}>
        <label style={{ marginRight: '10px' }}>File Type:</label>
        <select
          value={fileType}
          disabled={loading}
          onChange={(e) => {
            setFileType(e.target.value as FileType)
            resetDryRun()
          }}
        >
          <option value="parts">Parts</option>
          <option value="fitment">Fitment</option>
        </select>
      </div>
      <div style={{ marginBottom: '20px' }}>
        <input type="file" accept=".csv" disabled={loading} onChange={handleFileChange} />
      </div>
      <button
        onClick={handleDryRun}
        disabled={loading || !file}
        style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', marginRight: '10px' }}
      >
        {loading ? 'Processing...' : 'Dry Run'}
      </button>

      {result && (
        <div style={{ marginTop: '30px', padding: '20px', border: '1px solid #ddd', borderRadius: '4px' }}>
          <h3>Results</h3>
          <p>Total Rows: {result.total}</p>
          <p style={{ color: 'green' }}>Valid Rows: {result.valid}</p>
          <p style={{ color: 'red' }}>Invalid Rows: {result.invalid}</p>

          {result.invalid > 0 && (
            <button
              onClick={downloadErrorReport}
              style={{ padding: '5px 10px', cursor: 'pointer', marginBottom: '10px' }}
            >
              Download Error Report
            </button>
          )}

          <div style={{ marginTop: '20px' }}>
            <button
              onClick={handleConfirm}
              disabled={loading || !job || result.valid === 0}
              style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: 'green', color: 'white', border: 'none', borderRadius: '4px' }}
            >
              Confirm Import ({result.valid} rows)
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ImportView