// =====================================================
//  MODEL — BlogModel.js
//  Contient toutes les données et la logique métier.
//  Plus tard, chaque méthode sera remplacée par un
//  appel fetch() vers l'API REST.
// =====================================================

const uid = () => Math.random().toString(36).slice(2, 9)
const now = () => new Date().toISOString()

// ── Données initiales (seed) ──────────────────────────
const SEED_USERS = [
  { id: 'u1', fullName: 'Aminata Diallo', username: 'aminata', password: 'pass123' },
  { id: 'u2', fullName: 'Moussa Sow',     username: 'moussa',  password: 'pass123' },
  { id: 'u3', fullName: 'Fatou Ndiaye',   username: 'fatou',   password: 'pass123' },
]

const SEED_ARTICLES = [
  {
    id: 'a1', authorId: 'u2',
    title: 'La beauté de Dakar au coucher du soleil',
    content: `Chaque soir, la corniche de Dakar se transforme en tableau vivant. Les pêcheurs rentrent avec leurs pirogues colorées tandis que le soleil plonge dans l'Atlantique.\n\nC'est dans ces moments que l'on comprend pourquoi cette ville est irrésistible.`,
    isPublic: true, allowComments: true,
    createdAt: '2024-11-15T10:00:00Z',
    comments: [
      { id: 'c1', authorId: 'u3', text: 'Magnifique description !', createdAt: '2024-11-16T08:00:00Z' },
    ],
  },
  {
    id: 'a2', authorId: 'u3',
    title: 'Recette du thiéboudienne de ma grand-mère',
    content: `Le thiéboudienne est bien plus qu'un plat, c'est une histoire de famille. Ma grand-mère passait des heures à préparer ce riz au poisson.\n\nLe secret est dans la patience.`,
    isPublic: true, allowComments: true,
    createdAt: '2024-11-10T14:00:00Z',
    comments: [],
  },
  {
    id: 'a3', authorId: 'u1',
    title: 'Notes de voyage : Gorée en hiver',
    content: `L'île de Gorée est différente en saison sèche. Moins de touristes, plus d'authenticité.\n\nJ'ai visité la Maison des Esclaves et je suis ressorti changé.`,
    isPublic: true, allowComments: false,
    createdAt: '2024-11-05T09:00:00Z',
    comments: [],
  },
  {
    id: 'a4', authorId: 'u1',
    title: 'Journal intime — pensées du soir',
    content: `Ceci est un article privé. Visible uniquement par moi.`,
    isPublic: false, allowComments: false,
    createdAt: '2024-11-01T22:00:00Z',
    comments: [],
  },
]

const SEED_FRIENDSHIPS = [
  { id: 'f1', requesterId: 'u1', receiverId: 'u2', status: 'accepted' },
  { id: 'f2', requesterId: 'u3', receiverId: 'u1', status: 'pending'  },
]

// ── Classe BlogModel ──────────────────────────────────
class BlogModel {
  constructor() {
    this._users       = [...SEED_USERS]
    this._articles    = [...SEED_ARTICLES]
    this._friendships = [...SEED_FRIENDSHIPS]
    this._currentUser = null
  }

  get currentUser() { return this._currentUser }

  // ── AUTH ─────────────────────────────────────────
  // API future : POST /api/auth/register
  register({ fullName, username, password }) {
    if (!fullName?.trim() || !username?.trim() || !password)
      return { error: 'Tous les champs sont requis.' }
    if (this._users.find(u => u.username === username))
      return { error: 'Ce nom d\'utilisateur est déjà pris.' }
    const user = { id: uid(), fullName: fullName.trim(), username: username.trim(), password }
    this._users.push(user)
    this._currentUser = user
    return { user }
  }

  // API future : POST /api/auth/login
  login({ username, password }) {
    const user = this._users.find(u => u.username === username && u.password === password)
    if (!user) return { error: 'Nom d\'utilisateur ou mot de passe incorrect.' }
    this._currentUser = user
    return { user }
  }

  logout() { this._currentUser = null }

  // ── ARTICLES ─────────────────────────────────────
  // API future : GET /api/articles/feed
  getArticlesFeed() {
    const me        = this._currentUser
    const friendIds = this._getFriendIds(me.id)
    return this._articles
      .filter(a => {
        if (a.authorId === me.id) return true
        if (!a.isPublic) return false
        if (this._isBlocked(me.id, a.authorId)) return false
        return friendIds.includes(a.authorId)
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  // API future : GET /api/articles/mine
  getMyArticles() {
    return this._articles
      .filter(a => a.authorId === this._currentUser.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  getArticleById(id) {
    return this._articles.find(a => a.id === id) ?? null
  }

  // API future : POST /api/articles
  createArticle({ title, content, isPublic, allowComments }) {
    if (!title?.trim() || !content?.trim())
      return { error: 'Le titre et le contenu sont requis.' }
    const article = {
      id: uid(), authorId: this._currentUser.id,
      title: title.trim(), content: content.trim(),
      isPublic, allowComments,
      createdAt: now(), comments: [],
    }
    this._articles.unshift(article)
    return { article }
  }

  // API future : PUT /api/articles/:id
  updateArticle(id, data) {
    const idx = this._articles.findIndex(
      a => a.id === id && a.authorId === this._currentUser.id
    )
    if (idx < 0) return { error: 'Article introuvable.' }
    this._articles[idx] = { ...this._articles[idx], ...data }
    return { article: this._articles[idx] }
  }

  // API future : DELETE /api/articles/:id
  deleteArticle(id) {
    const exists = this._articles.find(
      a => a.id === id && a.authorId === this._currentUser.id
    )
    if (!exists) return { error: 'Article introuvable.' }
    this._articles = this._articles.filter(a => a.id !== id)
    return { success: true }
  }

  // ── COMMENTAIRES ─────────────────────────────────
  // API future : POST /api/articles/:id/comments
  addComment(articleId, text) {
    if (!text?.trim()) return { error: 'Commentaire vide.' }
    const article = this._articles.find(a => a.id === articleId)
    if (!article) return { error: 'Article introuvable.' }
    if (!article.allowComments) return { error: 'Commentaires désactivés.' }
    const comment = { id: uid(), authorId: this._currentUser.id, text: text.trim(), createdAt: now() }
    article.comments.push(comment)
    return { comment }
  }

  // ── AMIS ─────────────────────────────────────────
  // API future : GET /api/friends
  getFriends() {
    const ids = this._getFriendIds(this._currentUser.id)
    return ids.map(id => this._users.find(u => u.id === id)).filter(Boolean)
  }

  // API future : GET /api/friends/pending-received
  getPendingReceived() {
    return this._friendships
      .filter(f => f.receiverId === this._currentUser.id && f.status === 'pending')
      .map(f => ({ ...f, requester: this._users.find(u => u.id === f.requesterId) }))
  }

  // API future : GET /api/friends/pending-sent
  getPendingSent() {
    return this._friendships
      .filter(f => f.requesterId === this._currentUser.id && f.status === 'pending')
      .map(f => ({ ...f, receiver: this._users.find(u => u.id === f.receiverId) }))
  }

  // API future : POST /api/friends/request
  sendFriendRequest(targetUsername) {
    const target = this._users.find(u => u.username === targetUsername.trim())
    if (!target) return { error: 'Utilisateur introuvable.' }
    if (target.id === this._currentUser.id) return { error: 'Vous ne pouvez pas vous ajouter vous-même.' }
    const existing = this._friendships.find(f =>
      (f.requesterId === this._currentUser.id && f.receiverId === target.id) ||
      (f.requesterId === target.id && f.receiverId === this._currentUser.id)
    )
    if (existing) return { error: 'Une relation existe déjà avec cet utilisateur.' }
    const friendship = { id: uid(), requesterId: this._currentUser.id, receiverId: target.id, status: 'pending' }
    this._friendships.push(friendship)
    return { friendship }
  }

  // API future : PUT /api/friends/:id/respond
  respondToFriendRequest(friendshipId, accept) {
    const f = this._friendships.find(f => f.id === friendshipId)
    if (!f) return { error: 'Demande introuvable.' }
    if (accept) f.status = 'accepted'
    else this._friendships = this._friendships.filter(x => x.id !== friendshipId)
    return { success: true }
  }

  // API future : DELETE /api/friends/:id
  removeFriend(friendId) {
    this._friendships = this._friendships.filter(f =>
      !(
        (f.requesterId === this._currentUser.id && f.receiverId === friendId) ||
        (f.requesterId === friendId && f.receiverId === this._currentUser.id)
      )
    )
    return { success: true }
  }

  // API future : POST /api/friends/:id/block
  blockUser(userId) {
    const status   = `blocked_by_${this._currentUser.id}`
    const existing = this._friendships.find(f =>
      (f.requesterId === this._currentUser.id && f.receiverId === userId) ||
      (f.requesterId === userId && f.receiverId === this._currentUser.id)
    )
    if (existing) existing.status = status
    else this._friendships.push({ id: uid(), requesterId: this._currentUser.id, receiverId: userId, status })
    return { success: true }
  }

  // API future : GET /api/users/search?q=
  searchUsers(query) {
    const q = query.toLowerCase().trim()
    if (!q) return []
    return this._users.filter(u =>
      u.id !== this._currentUser.id &&
      (u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q))
    )
  }

  // ── STATISTIQUES ─────────────────────────────────
  getMyStats() {
    const mine = this.getMyArticles()
    return {
      totalArticles:   mine.length,
      publicArticles:  mine.filter(a => a.isPublic).length,
      privateArticles: mine.filter(a => !a.isPublic).length,
      totalComments:   mine.reduce((s, a) => s + a.comments.length, 0),
      totalFriends:    this.getFriends().length,
    }
  }

  // ── HELPERS PRIVÉS ────────────────────────────────
  _getFriendIds(userId) {
    return this._friendships
      .filter(f => f.status === 'accepted' &&
        (f.requesterId === userId || f.receiverId === userId))
      .map(f => f.requesterId === userId ? f.receiverId : f.requesterId)
  }

  _isBlocked(viewerId, authorId) {
    return this._friendships.some(f =>
      f.status?.startsWith('blocked_by') &&
      ((f.requesterId === viewerId && f.receiverId === authorId) ||
       (f.requesterId === authorId && f.receiverId === viewerId))
    )
  }

  getUserById(id) { return this._users.find(u => u.id === id) }
}

// Singleton — une seule instance partagée dans toute l'app
const blogModel = new BlogModel()
export default blogModel