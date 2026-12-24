function escapeCsvCell(value) {
  const str = String(value ?? '')
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${safe.replaceAll('"', '""')}"`
}

export function downloadCsv(filename, columns, rows) {
  const header = columns.map((col) => escapeCsvCell(col.label)).join(',')
  const body = rows.map((row) => columns.map((col) => escapeCsvCell(col.get(row))).join(','))
  const csv = [header, ...body].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
