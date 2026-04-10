import { useState } from 'react'

export default function ArticleFormModal({ article, onSave, onClose }) {
  const [form, setForm] = useState({
    title:         article?.title         ?? '',
    content:       article?.content       ?? '',
    isPublic:      article?.isPublic      ?? true,
    allowComments: article?.allowComments ?? true,
  })
  const [error, setError] = useState('')

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSave = () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError('Le titre et le contenu sont requis.')
      return
    }
    onSave(form)
  }

  return (
    <div className="modal show d-block" tabIndex="-1"
      style={{ background: 'rgba(0,0,0,.65)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">

          <div className="modal-header">
            <h5 className="modal-title fw-bold">
              <i className={`bi ${article ? 'bi-pencil-square' : 'bi-plus-circle'} me-2 text-accent`}></i>
              {article ? "Modifier l'article" : 'Nouvel article'}
            </h5>
            <button className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">

            {/* Titre */}
            <div className="mb-3">
              <label className="form-label fw-semibold small text-uppercase text-muted">
                Titre <span className="text-danger">*</span>
              </label>
              <input
                className={`form-control ${error && !form.title.trim() ? 'is-invalid' : ''}`}
                placeholder="Un titre accrocheur…"
                value={form.title}
                onChange={e => set('title', e.target.value)}
              />
            </div>

            {/* Contenu */}
            <div className="mb-3">
              <label className="form-label fw-semibold small text-uppercase text-muted">
                Contenu <span className="text-danger">*</span>
              </label>
              <textarea
                className={`form-control ${error && !form.content.trim() ? 'is-invalid' : ''}`}
                placeholder="Rédigez votre article…"
                rows={8}
                value={form.content}
                onChange={e => set('content', e.target.value)}
              />
            </div>

            <div className="row g-3">
              {/* Visibilité */}
              <div className="col-md-6">
                <label className="form-label fw-semibold small text-uppercase text-muted">
                  Visibilité
                </label>
                <div className="toggle-group">
                  <button
                    className={`toggle-btn ${form.isPublic ? 'active' : ''}`}
                    onClick={() => set('isPublic', true)}>
                    <i className="bi bi-globe2 me-1"></i>Public
                  </button>
                  <button
                    className={`toggle-btn ${!form.isPublic ? 'active' : ''}`}
                    onClick={() => set('isPublic', false)}>
                    <i className="bi bi-lock-fill me-1"></i>Privé
                  </button>
                </div>
              </div>

              {/* Commentaires */}
              <div className="col-md-6">
                <label className="form-label fw-semibold small text-uppercase text-muted">
                  Commentaires
                </label>
                <div className="toggle-group">
                  <button
                    className={`toggle-btn ${form.allowComments ? 'active' : ''}`}
                    onClick={() => set('allowComments', true)}>
                    <i className="bi bi-chat-dots me-1"></i>Autorisés
                  </button>
                  <button
                    className={`toggle-btn ${!form.allowComments ? 'active' : ''}`}
                    onClick={() => set('allowComments', false)}>
                    <i className="bi bi-chat-slash me-1"></i>Désactivés
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-center gap-2 mt-3 py-2">
                <i className="bi bi-exclamation-triangle-fill"></i>{error}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-outline-secondary" onClick={onClose}>
              Annuler
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              <i className={`bi ${article ? 'bi-floppy' : 'bi-send'} me-2`}></i>
              {article ? 'Sauvegarder' : 'Publier'}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}