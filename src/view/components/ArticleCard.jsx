import Avatar from './Avatar.jsx'

const formatDate = iso =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

const excerpt = (text, len = 160) =>
  text.length > len ? text.slice(0, len) + '…' : text

export default function ArticleCard({ article, isOwner, onView, onEdit, onDelete }) {
  return (
    <div className="card card-article mb-3">
      <div className="card-body p-4">

        {/* Méta */}
        <div className="d-flex align-items-center flex-wrap gap-2 mb-3">
          <small className="text-muted">
            <i className="bi bi-calendar3 me-1"></i>
            {formatDate(article.createdAt)}
          </small>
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
          <small className="text-muted ms-auto">
            <i className="bi bi-chat-dots me-1"></i>
            {article.comments?.length ?? 0}
          </small>
        </div>

        {/* Titre */}
        <h5
          className="article-title-link fw-bold mb-2"
          onClick={() => onView(article)}
        >
          {article.title}
        </h5>

        {/* Extrait */}
        <p className="text-muted mb-3" style={{ fontSize: '.92rem', lineHeight: 1.7 }}>
          {excerpt(article.content)}
        </p>

        {/* Actions */}
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-outline-primary btn-sm" onClick={() => onView(article)}>
            <i className="bi bi-eye me-1"></i>Lire
          </button>
          {isOwner && (
            <>
              <button className="btn btn-outline-secondary btn-sm" onClick={() => onEdit(article)}>
                <i className="bi bi-pencil me-1"></i>Modifier
              </button>
              <button className="btn btn-outline-danger btn-sm" onClick={() => onDelete(article.id)}>
                <i className="bi bi-trash me-1"></i>Supprimer
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  )
}