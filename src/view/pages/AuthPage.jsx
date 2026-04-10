import { useState } from 'react'
import * as api from '../../controller/ApiClient.js'

export default function AuthPage({ onLogin }) {
  const [mode, setMode]       = useState('login')
  const [form, setForm]       = useState({ fullName: '', username: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      let data
      if (mode === 'login') {
        data = await api.login(form.username, form.password)
      } else {
        if (!form.fullName.trim() || !form.username.trim() || !form.password) {
          setError('Tous les champs sont requis.')
          setLoading(false)
          return
        }
        data = await api.register(form.fullName, form.username, form.password)
      }
      onLogin(data.user, data.token)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKey = e => e.key === 'Enter' && handleSubmit()

  return (
    <div className="container-fluid p-0" style={{ minHeight: '100vh' }}>
      <div className="row g-0" style={{ minHeight: '100vh' }}>

        {/* Hero */}
        <div className="col-lg-5 d-none d-lg-flex auth-hero">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="auth-hero-logo mb-3">Mon<span>Blog</span></div>
            <p className="auth-hero-tagline fs-5">
              Votre espace d'expression personnelle. Partagez vos histoires avec vos amis.
            </p>
            <div className="mt-5 d-flex flex-column gap-3">
              {[
                { icon: 'bi-pencil-square', text: 'Rédigez et publiez des articles' },
                { icon: 'bi-people',        text: 'Connectez-vous avec vos amis' },
                { icon: 'bi-shield-lock',   text: 'Contrôlez la visibilité de vos posts' },
              ].map(f => (
                <div className="d-flex align-items-center gap-3" key={f.text}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: 40, height: 40, background: 'rgba(192,57,43,.2)', color: '#e74c3c', flexShrink: 0 }}>
                    <i className={`bi ${f.icon}`}></i>
                  </div>
                  <span style={{ color: 'rgba(255,255,255,.75)', fontSize: '.95rem' }}>{f.text}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="auth-hero-deco">B</div>
        </div>

        {/* Formulaire */}
        <div className="col-lg-7 d-flex align-items-center justify-content-center bg-paper">
          <div className="w-100 px-4" style={{ maxWidth: 460 }}>

            <div className="d-lg-none text-center mb-4">
              <span style={{ fontSize: '2rem', fontWeight: 800 }}>
                Mon<span style={{ color: 'var(--mb-primary)' }}>Blog</span>
              </span>
            </div>

            <h2 className="fw-bold mb-1">
              {mode === 'login' ? 'Bon retour 👋' : 'Créer un compte'}
            </h2>
            <p className="text-muted mb-4" style={{ fontSize: '.9rem' }}>
              {mode === 'login' ? 'Connectez-vous à votre espace personnel' : 'Rejoignez la communauté MonBlog'}
            </p>

            {mode === 'register' && (
              <div className="mb-3">
                <label className="form-label fw-semibold small text-uppercase text-muted">Nom complet</label>
                <input className="form-control" placeholder="Ex : Aminata Diallo"
                  value={form.fullName} onChange={e => set('fullName', e.target.value)} onKeyDown={handleKey} />
              </div>
            )}

            <div className="mb-3">
              <label className="form-label fw-semibold small text-uppercase text-muted">Nom d'utilisateur</label>
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-person"></i></span>
                <input className="form-control" placeholder="Ex : aminata123"
                  value={form.username} onChange={e => set('username', e.target.value)} onKeyDown={handleKey} />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold small text-uppercase text-muted">Mot de passe</label>
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-lock"></i></span>
                <input className="form-control" type="password" placeholder="••••••••"
                  value={form.password} onChange={e => set('password', e.target.value)} onKeyDown={handleKey} />
              </div>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-center gap-2 py-2">
                <i className="bi bi-exclamation-triangle-fill"></i>{error}
              </div>
            )}

            <button className="btn btn-primary w-100 py-2 mt-1" onClick={handleSubmit} disabled={loading}>
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2"></span>Chargement…</>
                : mode === 'login' ? 'Se connecter' : "S'inscrire"
              }
            </button>

            {mode === 'login' && (
              <div className="alert alert-light border mt-3 py-2 text-center" style={{ fontSize: '.8rem' }}>
                <i className="bi bi-info-circle me-1"></i>
                Compte démo : <strong>aminata</strong> / <strong>pass123</strong>
              </div>
            )}

            <p className="text-center mt-4 text-muted" style={{ fontSize: '.88rem' }}>
              {mode === 'login'
                ? <>Pas encore de compte ?{' '}
                    <button className="btn btn-link p-0 fw-semibold text-accent" style={{ fontSize: '.88rem' }}
                      onClick={() => { setMode('register'); setError('') }}>S'inscrire</button>
                  </>
                : <>Déjà membre ?{' '}
                    <button className="btn btn-link p-0 fw-semibold text-accent" style={{ fontSize: '.88rem' }}
                      onClick={() => { setMode('login'); setError('') }}>Se connecter</button>
                  </>
              }
            </p>

          </div>
        </div>

      </div>
    </div>
  )
}