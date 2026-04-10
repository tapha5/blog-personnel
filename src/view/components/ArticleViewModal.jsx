import { useState } from 'react'
import Avatar from './Avatar.jsx'

const formatDate = iso =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

export default function ArticleViewModal({ article, onClose, onComment }) {
  const [commentText, setCommentText] = useState('')

  const handleComment = () => {
    if (!commentText.trim()) return
    onComment(article.id, commentText.trim())
    setCommentText('')
  }

  return (
    <div className="modal show d-block" tabIndex="-1"
      style={{ background: 'rgba(0,0,0,.65)' }}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">

          <div className="modal-header">
            <div className="d-flex align-items-center gap-2">
              <div>
                <div className="text-muted" style={{ fontSize: '.78rem' }}>
                  {formatDate(article.createdAt)}
                </div>
              </div>
            </div>
            <button className="btn-close ms-auto" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">

            {/* Badges */}
            <div className="d-flex gap-2 mb-3">
              {article.isPublic
                ? <span className="badge bg-success-subtle text-success border border-success-subtle">
                    <i className="bi bi-globe2 me-1"></i>Public
                  </span>
                : <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                    <i className="bi bi-lock-fill me-1"></i>Privé
                  </span>
              }
              {!article.allowComments &&
                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle">
                  <i className="bi bi-chat-slash me-1"></i>Sans commentaires
                </span>
              }
            </div>

            {/* Titre */}
            <h2 className="fw-bold mb-4" style={{ fontSize: '1.75rem', lineHeight: 1.2 }}>
              {article.title}
            </h2>

            {/* Corps */}
            <div style={{ fontSize: '1.02rem', lineHeight: 1.88, whiteSpace: 'pre-wrap' }}>
              {article.content}
            </div>

            <hr className="my-4" />

            {/* Commentaires */}
            <h6 className="fw-bold mb-3">
              <i className="bi bi-chat-dots me-2 text-accent"></i>
              Commentaires ({article.comments?.length ?? 0})
            </h6>

            {!article.comments || article.comments.length === 0
              ? <p className="text-muted" style={{ fontSize: '.9rem' }}>
                  Aucun commentaire pour l'instant.
                </p>
              : article.comments.map(c => (
                  <div key={c.id} className="comment-item">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <Avatar name={c.authorId} size="sm" />
                      <span className="text-muted" style={{ fontSize: '.78rem' }}>
                        {formatDate(c.createdAt)}
                      </span>
                    </div>
                    <p className="mb-0 ms-4" style={{ fontSize: '.91rem' }}>{c.text}</p>
                  </div>
                ))
            }

            {/* Formulaire commentaire */}
            {article.allowComments && (
              <div className="d-flex gap-2 mt-3">
                <input
                  className="form-control"
                  placeholder="Ajouter un commentaire…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleComment()}
                />
                <button className="btn btn-primary" onClick={handleComment}>
                  <i className="bi bi-send"></i>
                </button>
              </div>
            )}

          </div>

          <div className="modal-footer">
            <button className="btn btn-outline-secondary" onClick={onClose}>Fermer</button>
          </div>

        </div>
      </div>
    </div>
  )
}