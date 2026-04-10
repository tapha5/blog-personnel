import { useState, useEffect } from 'react'
import * as api from '../../controller/ApiClient.js'
import ArticleCard from '../components/ArticleCard.jsx'
import ArticleFormModal from '../components/ArticleFormModal.jsx'
import ArticleViewModal from '../components/ArticleViewModal.jsx'

export default function MyArticlesPage({ token, notify }) {
  const [articles, setArticles]       = useState([])
  const [showCreate, setShowCreate]   = useState(false)
  const [editArticle, setEditArticle] = useState(null)
  const [viewArticle, setViewArticle] = useState(null)
  const [filter, setFilter]           = useState('all')
  const [loading, setLoading]         = useState(true)

  const load = async () => {
    try {
      const data = await api.fetchMyArticles(token)
      setArticles(data)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleSave = async (data) => {
    try {
      if (editArticle) {
        await api.updateArticle(token, editArticle.id, data)
        notify('Article modifié !', 'success')
        setEditArticle(null)
      } else {
        await api.createArticle(token, data)
        notify('Article publié !', 'success')
        setShowCreate(false)
      }
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cet article définitivement ?')) return
    try {
      await api.deleteArticle(token, id)
      notify('Article supprimé.', 'success')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleComment = async (articleId, text) => {
    try {
      await api.addComment(token, articleId, text)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const displayed = filter === 'all'
    ? articles
    : articles.filter(a => filter === 'public' ? a.isPublic : !a.isPublic)

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
      <div className="spinner-border text-danger"></div>
    </div>
  )

  return (
    <div className="container-fluid py-4">
      <div className="container">

        {/* Header */}
        <div className="page-header">
          <div>
            <h2 className="fw-bold mb-1">Mes Articles</h2>
            <p className="text-muted mb-0">
              <i className="bi bi-file-earmark-text me-1"></i>
              {articles.length} article{articles.length !== 1 ? 's' : ''} rédigé{articles.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <i className="bi bi-plus-lg me-2"></i>Nouvel article
          </button>
        </div>

        {/* Filtres */}
        {articles.length > 0 && (
          <div className="d-flex gap-2 mb-4">
            {[
              { key: 'all',     label: `Tous (${articles.length})` },
              { key: 'public',  label: `Publics (${articles.filter(a => a.isPublic).length})` },
              { key: 'private', label: `Privés (${articles.filter(a => !a.isPublic).length})` },
            ].map(f => (
              <button key={f.key}
                className={`btn btn-sm ${filter === f.key ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Articles */}
        {articles.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <i className="bi bi-pencil-square display-4 d-block mb-3 opacity-50"></i>
            <h5>Pas encore d'articles</h5>
            <p style={{ fontSize: '.9rem' }}>Cliquez sur "Nouvel article" pour commencer à écrire.</p>
            <button className="btn btn-primary mt-2" onClick={() => setShowCreate(true)}>
              <i className="bi bi-plus-lg me-1"></i>Créer mon premier article
            </button>
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-4 text-muted">
            <p>Aucun article dans cette catégorie.</p>
          </div>
        ) : (
          displayed.map(a => (
            <ArticleCard key={a.id} article={a}
              isOwner={true}
              onView={setViewArticle}
              onEdit={setEditArticle}
              onDelete={handleDelete}
            />
          ))
        )}

      </div>

      {/* Modales */}
      {(showCreate || editArticle) && (
        <ArticleFormModal
          article={editArticle}
          onSave={handleSave}
          onClose={() => { setShowCreate(false); setEditArticle(null) }}
        />
      )}
      {viewArticle && (
        <ArticleViewModal
          article={articles.find(a => a.id === viewArticle.id) || viewArticle}
          token={token}
          onClose={() => setViewArticle(null)}
          onComment={handleComment}
        />
      )}
    </div>
  )
}