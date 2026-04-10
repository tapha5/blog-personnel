import { useState, useEffect } from 'react'
import * as api from '../../controller/ApiClient.js'
import ArticleCard from '../components/ArticleCard.jsx'
import ArticleFormModal from '../components/ArticleFormModal.jsx'
import ArticleViewModal from '../components/ArticleViewModal.jsx'
import Avatar from '../components/Avatar.jsx'

export default function DashboardPage({ token, user, notify }) {
  const [articles, setArticles]       = useState([])
  const [friends, setFriends]         = useState([])
  const [pending, setPending]         = useState([])
  const [tab, setTab]                 = useState('feed')
  const [showCreate, setShowCreate]   = useState(false)
  const [editArticle, setEditArticle] = useState(null)
  const [viewArticle, setViewArticle] = useState(null)
  const [loading, setLoading]         = useState(true)

  const load = async () => {
    try {
      const [feed, fr, pend] = await Promise.all([
        api.fetchArticles(token),
        api.getFriends(token),
        api.getPendingReceived(token),
      ])
      setArticles(feed)
      setFriends(fr)
      setPending(pend)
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
    if (!window.confirm('Supprimer cet article ?')) return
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
      setViewArticle(prev => articles.find(a => a.id === prev.id) || prev)
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleRespond = async (friendshipId, accept) => {
    try {
      await api.respondFriendRequest(token, friendshipId, accept)
      notify(accept ? 'Ami ajouté !' : 'Demande refusée.', accept ? 'success' : 'error')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const myArticles    = articles.filter(a => a.authorId === user.id)
  const friendArticles = articles.filter(a => a.authorId !== user.id)
  const displayed     = tab === 'feed' ? articles : tab === 'mine' ? myArticles : friendArticles

  const stats = {
    totalArticles:  myArticles.length,
    publicArticles: myArticles.filter(a => a.isPublic).length,
    privateArticles: myArticles.filter(a => !a.isPublic).length,
    totalComments:  myArticles.reduce((s, a) => s + a.comments.length, 0),
    totalFriends:   friends.length,
  }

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
            <h2 className="fw-bold mb-1">Tableau de bord</h2>
            <p className="text-muted mb-0">Bonjour, {user.fullName} 👋</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <i className="bi bi-plus-lg me-2"></i>Nouvel article
          </button>
        </div>

        <div className="row g-4">

          {/* Colonne principale */}
          <div className="col-lg-8">
            <div className="section-tabs">
              {[
                { key: 'feed',    label: `Fil complet (${articles.length})` },
                { key: 'mine',    label: `Mes articles (${myArticles.length})` },
                { key: 'friends', label: `Amis (${friendArticles.length})` },
              ].map(t => (
                <button key={t.key}
                  className={`section-tab-btn ${tab === t.key ? 'active' : ''}`}
                  onClick={() => setTab(t.key)}>
                  {t.label}
                </button>
              ))}
            </div>

            {displayed.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <i className="bi bi-file-earmark-text display-4 d-block mb-3 opacity-50"></i>
                <h5>Aucun article ici</h5>
                <p style={{ fontSize: '.9rem' }}>Créez votre premier article ou ajoutez des amis.</p>
                <button className="btn btn-primary mt-2" onClick={() => setShowCreate(true)}>
                  <i className="bi bi-plus-lg me-1"></i>Créer un article
                </button>
              </div>
            ) : (
              displayed.map(a => (
                <ArticleCard key={a.id} article={a}
                  isOwner={a.authorId === user.id}
                  onView={setViewArticle}
                  onEdit={setEditArticle}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>

          {/* Sidebar */}
          <div className="col-lg-4">
            <div className="d-flex flex-column gap-3">

              {/* Demandes en attente */}
              {pending.length > 0 && (
                <div className="widget-card p-3" style={{ border: '1px solid #fbbf24' }}>
                  <div className="widget-title" style={{ color: '#92400e' }}>
                    <i className="bi bi-bell-fill me-1"></i>
                    Demandes d'amitié
                    <span className="badge bg-warning text-dark ms-2">{pending.length}</span>
                  </div>
                  {pending.map(r => (
                    <div key={r.id} className="d-flex align-items-center gap-2 mb-2">
                      <Avatar name={r.requester?.fullName} size="sm" />
                      <div className="flex-grow-1">
                        <div className="fw-semibold" style={{ fontSize: '.87rem' }}>{r.requester?.fullName}</div>
                        <div className="text-muted" style={{ fontSize: '.75rem' }}>@{r.requester?.username}</div>
                      </div>
                      <div className="d-flex gap-1">
                        <button className="btn btn-success btn-sm py-0 px-2"
                          onClick={() => handleRespond(r.id, true)}>
                          <i className="bi bi-check-lg"></i>
                        </button>
                        <button className="btn btn-outline-danger btn-sm py-0 px-2"
                          onClick={() => handleRespond(r.id, false)}>
                          <i className="bi bi-x-lg"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Statistiques */}
              <div className="widget-card p-3">
                <div className="widget-title">
                  <i className="bi bi-bar-chart-fill me-1"></i>Mes statistiques
                </div>
                <div className="stat-row"><span>Articles total</span><span className="stat-val text-accent">{stats.totalArticles}</span></div>
                <div className="stat-row"><span>Publics</span><span className="stat-val text-success">{stats.publicArticles}</span></div>
                <div className="stat-row"><span>Privés</span><span className="stat-val text-danger">{stats.privateArticles}</span></div>
                <div className="stat-row"><span>Commentaires reçus</span><span className="stat-val">{stats.totalComments}</span></div>
                <div className="stat-row"><span>Amis</span><span className="stat-val">{stats.totalFriends}</span></div>
              </div>

              {/* Amis */}
              <div className="widget-card p-3">
                <div className="widget-title">
                  <i className="bi bi-people-fill me-1"></i>Mes amis ({friends.length})
                </div>
                {friends.length === 0
                  ? <p className="text-muted mb-0" style={{ fontSize: '.85rem' }}>Aucun ami pour l'instant.</p>
                  : friends.slice(0, 5).map(f => (
                    <div key={f.id} className="d-flex align-items-center gap-2 mb-2">
                      <Avatar name={f.fullName} size="sm" />
                      <div>
                        <div className="fw-semibold" style={{ fontSize: '.87rem' }}>{f.fullName}</div>
                        <div className="text-muted" style={{ fontSize: '.76rem' }}>@{f.username}</div>
                      </div>
                    </div>
                  ))
                }
              </div>

            </div>
          </div>
        </div>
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