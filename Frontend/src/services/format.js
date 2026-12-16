export const number = n => Number(n ?? 0).toLocaleString('en-IN')
export const pick = n => n == null ? '—' : String(n).padStart(2, '0')
export const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—'
export const stamp = d => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—'
export const values = form => Object.fromEntries(new FormData(form))
