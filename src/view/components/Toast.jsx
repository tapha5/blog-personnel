// Notification temporaire (succès ou erreur)
import { useEffect } from 'react'

export default function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3500)
    return () => clearTimeout(t)
  }, [message, onDone])

  const icon    = message.type === 'success'
    ? 'bi-check-circle-fill'
    : 'bi-exclamation-circle-fill'
  const bgClass = message.type === 'success' ? 'bg-success' : 'bg-danger'

  return (
    <div className="toast-custom">
      <div className={`toast show text-white ${bgClass} border-0 shadow`}>
        <div className="toast-body d-flex align-items-center gap-2">
          <i className={`bi ${icon}`}></i>
          {message.text}
        </div>
      </div>
    </div>
  )
}