import { useState, useEffect } from 'react'
import * as api from '../../controller/ApiClient.js'
import Avatar from '../components/Avatar.jsx'

export default function FriendsPage({ token, notify, onRefresh }) {
  const [search, setSearch]   = useState('')
  const [results, setResults] = useState([])
  const [friends, setFriends] = useState([])
  const [pending, setPending] = useState([])
  const [sent, setSent]       = useState([])
  const [blocked, setBlocked] = useState([])
  const [tab, setTab]         = useState('friends')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [fr, pend, st, bl] = await Promise.all([
        api.getFriends(token),
        api.getPendingReceived(token),
        api.getPendingSent(token),
        api.getBlocked(token),
      ])
      setFriends(fr)
      setPending(pend)
      setSent(st)
      setBlocked(bl)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleSearch = async () => {
    if (!search.trim()) return
    try {
      const data = await api.searchUsers(token, search)
      setResults(data)
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleSendRequest = async (username) => {
    try {
      await api.sendFriendRequest(token, username)
      notify('Demande envoyée !', 'success')
      setResults([]); setSearch('')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleRespond = async (id, accept) => {
    try {
      await api.respondFriendRequest(token, id, accept)
      notify(accept ? 'Ami ajouté !' : 'Demande refusée.', accept ? 'success' : 'error')
      load(); onRefresh()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleRemove = async (friendId, name) => {
    if (!window.confirm(`Supprimer ${name} de vos amis ?`)) return
    try {
      await api.removeFriend(token, friendId)
      notify('Ami supprimé.', 'success')
      load(); onRefresh()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleBlock = async (userId, name) => {
    if (!window.confirm(`Bloquer ${name} ?`)) return
    try {
      await api.blockUser(token, userId)
      notify(`${name} a été bloqué.`, 'success')
      load(); onRefresh()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleUnblock = async (userId, name) => {
    if (!window.confirm(`Débloquer ${name} ?`)) return
    try {
      await api.unblockUser(token, userId)
      notify(`${name} a été débloqué.`, 'success')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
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
            <h2 className="fw-bold mb-1">Gestion des Amis</h2>
            <p className="text-muted mb-0">
              <i className="bi bi-people me-1"></i>
              {friends.length} ami{friends.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Recherche */}
        <div className="card mb-4">
          <div className="card-body p-4">
            <h6 className="fw-bold mb-3">
              <i className="bi bi-search me-2 text-accent"></i>Rechercher un utilisateur
            </h6>
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-person-search"></i></span>
              <input className="form-control"
                placeholder="Rechercher par nom d'utilisateur ou nom complet…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
              />
              <button className="btn btn-primary" onClick={handleSearch}>
                Rechercher
              </button>
            </div>

            {results.length > 0 && (
              <div className="mt-3 border rounded p-3">
                {results.map(u => (
                  <div key={u.id} className="d-flex align-items-center gap-3 py-2 border-bottom">
                    <Avatar name={u.fullName} size="md" />
                    <div className="flex-grow-1">
                      <div className="fw-semibold">{u.fullName}</div>
                      <div className="text-muted small">@{u.username}</div>
                    </div>
                    <button className="btn btn-outline-primary btn-sm"
                      onClick={() => handleSendRequest(u.username)}>
                      <i className="bi bi-person-plus me-1"></i>Ajouter
                    </button>
                  </div>
                ))}
              </div>
            )}
            {search && results.length === 0 && (
              <p className="mt-2 text-muted small">
                <i className="bi bi-info-circle me-1"></i>Aucun résultat pour "{search}"
              </p>
            )}
          </div>
        </div>

        {/* Onglets */}
        <div className="section-tabs">
          {[
            { key: 'friends', label: `Amis (${friends.length})`,   icon: 'bi-people' },
            { key: 'pending', label: `Reçues (${pending.length})`,  icon: 'bi-inbox' },
            { key: 'sent',    label: `Envoyées (${sent.length})`,   icon: 'bi-send' },
            { key: 'blocked', label: `Bloqués (${blocked.length})`, icon: 'bi-slash-circle' },
          ].map(t => (
            <button key={t.key}
              className={`section-tab-btn ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}>
              <i className={`bi ${t.icon} me-1`}></i>{t.label}
            </button>
          ))}
        </div>

        {/* Amis */}
        {tab === 'friends' && (
          friends.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-people display-4 d-block mb-3 opacity-50"></i>
              <h5>Aucun ami pour l'instant</h5>
              <p style={{ fontSize: '.9rem' }}>Utilisez la recherche pour trouver des utilisateurs.</p>
            </div>
          ) : (
            <div className="row g-3">
              {friends.map(f => (
                <div className="col-md-6" key={f.id}>
                  <div className="card h-100">
                    <div className="card-body d-flex align-items-center gap-3 p-3">
                      <Avatar name={f.fullName} size="lg" />
                      <div className="flex-grow-1">
                        <div className="fw-bold">{f.fullName}</div>
                        <div className="text-muted small">@{f.username}</div>
                      </div>
                      <div className="d-flex flex-column gap-1">
                        <button className="btn btn-outline-danger btn-sm"
                          onClick={() => handleRemove(f.id, f.fullName)}>
                          <i className="bi bi-person-dash me-1"></i>Retirer
                        </button>
                        <button className="btn btn-outline-secondary btn-sm"
                          onClick={() => handleBlock(f.id, f.fullName)}>
                          <i className="bi bi-slash-circle me-1"></i>Bloquer
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Demandes reçues */}
        {tab === 'pending' && (
          pending.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-inbox display-4 d-block mb-3 opacity-50"></i>
              <h5>Aucune demande reçue</h5>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {pending.map(r => (
                <div className="card" key={r.id}>
                  <div className="card-body d-flex align-items-center gap-3 p-3">
                    <Avatar name={r.requester?.fullName} size="lg" />
                    <div className="flex-grow-1">
                      <div className="fw-bold">{r.requester?.fullName}</div>
                      <div className="text-muted small">@{r.requester?.username}</div>
                    </div>
                    <div className="d-flex gap-2">
                      <button className="btn btn-success btn-sm"
                        onClick={() => handleRespond(r.id, true)}>
                        <i className="bi bi-check-lg me-1"></i>Accepter
                      </button>
                      <button className="btn btn-outline-danger btn-sm"
                        onClick={() => handleRespond(r.id, false)}>
                        <i className="bi bi-x-lg me-1"></i>Refuser
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Demandes envoyées */}
        {tab === 'sent' && (
          sent.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-send display-4 d-block mb-3 opacity-50"></i>
              <h5>Aucune demande envoyée</h5>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {sent.map(r => (
                <div className="card" key={r.id}>
                  <div className="card-body d-flex align-items-center gap-3 p-3">
                    <Avatar name={r.receiver?.fullName} size="lg" />
                    <div className="flex-grow-1">
                      <div className="fw-bold">{r.receiver?.fullName}</div>
                      <div className="text-muted small">@{r.receiver?.username}</div>
                    </div>
                    <span className="badge bg-warning text-dark">
                      <i className="bi bi-clock me-1"></i>En attente
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Bloqués */}
        {tab === 'blocked' && (
          blocked.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-slash-circle display-4 d-block mb-3 opacity-50"></i>
              <h5>Aucun utilisateur bloqué</h5>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {blocked.map(b => (
                <div className="card" key={b.id}>
                  <div className="card-body d-flex align-items-center gap-3 p-3">
                    <Avatar name={b.user?.fullName} size="lg" />
                    <div className="flex-grow-1">
                      <div className="fw-bold">{b.user?.fullName}</div>
                      <div className="text-muted small">@{b.user?.username}</div>
                    </div>
                    <button className="btn btn-outline-success btn-sm"
                      onClick={() => handleUnblock(b.user.id, b.user.fullName)}>
                      <i className="bi bi-check-circle me-1"></i>Débloquer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

      </div>
    </div>
  )
}