import Avatar from '../components/Avatar.jsx'

export default function Navbar({ user, currentPage, onNavigate, onLogout, pendingCount }) {
  const links = [
    { key: 'dashboard', label: 'Accueil',      icon: 'bi-house-fill' },
    { key: 'articles',  label: 'Mes Articles', icon: 'bi-file-earmark-text' },
    { key: 'friends',   label: 'Amis',         icon: 'bi-people-fill' },
  ]

  return (
    <nav className="navbar navbar-expand-lg navbar-monblog sticky-top shadow-sm">
      <div className="container-fluid px-4">

        <span className="navbar-brand mb-0 h1" style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('dashboard')}>
          Mon<span>Blog</span>
        </span>

        <button className="navbar-toggler border-0"
          data-bs-toggle="collapse" data-bs-target="#navbarMain"
          style={{ color: 'rgba(255,255,255,.7)' }}>
          <i className="bi bi-list fs-4"></i>
        </button>

        <div className="collapse navbar-collapse" id="navbarMain">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-3">
            {links.map(link => (
              <li className="nav-item" key={link.key}>
                <button
                  className={`nav-link btn btn-link text-decoration-none d-flex align-items-center gap-1 ${currentPage === link.key ? 'active fw-semibold' : ''}`}
                  onClick={() => onNavigate(link.key)}
                >
                  <i className={`bi ${link.icon}`}></i>
                  {link.label}
                  {link.key === 'friends' && pendingCount > 0 && (
                    <span className="badge rounded-pill bg-danger ms-1" style={{ fontSize: '.65rem' }}>
                      {pendingCount}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>

          <div className="d-flex align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <Avatar name={user.fullName} size="sm" />
              <span className="text-white" style={{ fontSize: '.87rem' }}>{user.fullName}</span>
            </div>
            <button className="btn btn-outline-light btn-sm" onClick={onLogout}>
              <i className="bi bi-box-arrow-right me-1"></i>Déconnexion
            </button>
          </div>
        </div>

      </div>
    </nav>
  )
}