from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from dotenv import load_dotenv
import uuid
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'secret')

db = SQLAlchemy(app)

# ═══════════════════════════════════════
#  MODÈLES
# ═══════════════════════════════════════

class User(db.Model):
    __tablename__ = 'users'
    id       = db.Column(db.String(16), primary_key=True, default=lambda: uuid.uuid4().hex[:8])
    fullName = db.Column(db.String(120), nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)

    def to_dict(self):
        return { 'id': self.id, 'fullName': self.fullName, 'username': self.username }


class Article(db.Model):
    __tablename__ = 'articles'
    id            = db.Column(db.String(16), primary_key=True, default=lambda: uuid.uuid4().hex[:8])
    authorId      = db.Column(db.String(16), db.ForeignKey('users.id'), nullable=False)
    title         = db.Column(db.String(200), nullable=False)
    content       = db.Column(db.Text, nullable=False)
    isPublic      = db.Column(db.Boolean, default=True)
    allowComments = db.Column(db.Boolean, default=True)
    createdAt     = db.Column(db.DateTime, default=datetime.utcnow)

    comments = db.relationship('Comment', backref='article', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'authorId': self.authorId,
            'title': self.title,
            'content': self.content,
            'isPublic': self.isPublic,
            'allowComments': self.allowComments,
            'createdAt': self.createdAt.isoformat() + 'Z',
            'comments': [c.to_dict() for c in self.comments]
        }


class Comment(db.Model):
    __tablename__ = 'comments'
    id        = db.Column(db.String(16), primary_key=True, default=lambda: uuid.uuid4().hex[:8])
    articleId = db.Column(db.String(16), db.ForeignKey('articles.id'), nullable=False)
    authorId  = db.Column(db.String(16), db.ForeignKey('users.id'), nullable=False)
    text      = db.Column(db.Text, nullable=False)
    createdAt = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'articleId': self.articleId,
            'authorId': self.authorId,
            'text': self.text,
            'createdAt': self.createdAt.isoformat() + 'Z'
        }


class Friendship(db.Model):
    __tablename__ = 'friendships'
    id          = db.Column(db.String(16), primary_key=True, default=lambda: uuid.uuid4().hex[:8])
    requesterId = db.Column(db.String(16), db.ForeignKey('users.id'), nullable=False)
    receiverId  = db.Column(db.String(16), db.ForeignKey('users.id'), nullable=False)
    status      = db.Column(db.String(50), default='pending')

    def to_dict(self):
        return {
            'id': self.id,
            'requesterId': self.requesterId,
            'receiverId': self.receiverId,
            'status': self.status
        }


# Sessions en mémoire (token → user_id)
logged_sessions = {}

# ═══════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════

def uid():
    return uuid.uuid4().hex[:8]

def get_current_user():
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    user_id = logged_sessions.get(token)
    if not user_id:
        return None
    return User.query.get(user_id)

def require_user():
    user = get_current_user()
    if not user:
        return jsonify({"error": "Authentification requise"}), 401
    return user

def get_friend_ids(user_id):
    friendships = Friendship.query.filter(
        Friendship.status == 'accepted',
        db.or_(
            Friendship.requesterId == user_id,
            Friendship.receiverId == user_id
        )
    ).all()
    return [
        f.receiverId if f.requesterId == user_id else f.requesterId
        for f in friendships
    ]

def is_blocked(viewer_id, author_id):
    f = Friendship.query.filter(
        Friendship.status.startswith('blocked_by'),
        db.or_(
            db.and_(Friendship.requesterId == viewer_id, Friendship.receiverId == author_id),
            db.and_(Friendship.requesterId == author_id, Friendship.receiverId == viewer_id)
        )
    ).first()
    return f is not None

# ═══════════════════════════════════════
#  AUTH
# ═══════════════════════════════════════

@app.route('/api/auth/register', methods=['POST'])
def register():
    data     = request.json or {}
    fullName = (data.get('fullName') or '').strip()
    username = (data.get('username') or '').strip()
    password = data.get('password', '')
    if not fullName or not username or not password:
        return jsonify({"error": "Tous les champs sont requis."}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Ce nom d'utilisateur est déjà pris."}), 400
    user = User(fullName=fullName, username=username, password=password)
    db.session.add(user)
    db.session.commit()
    token = uid()
    logged_sessions[token] = user.id
    return jsonify({"user": user.to_dict(), "token": token})

@app.route('/api/auth/login', methods=['POST'])
def login():
    data     = request.json or {}
    username = (data.get('username') or '').strip()
    password = data.get('password', '')
    user     = User.query.filter_by(username=username, password=password).first()
    if not user:
        return jsonify({"error": "Nom d'utilisateur ou mot de passe incorrect."}), 400
    token = uid()
    logged_sessions[token] = user.id
    return jsonify({"user": user.to_dict(), "token": token})

# ═══════════════════════════════════════
#  ARTICLES
# ═══════════════════════════════════════

@app.route('/api/articles', methods=['GET'])
def articles_feed():
    user = require_user()
    if isinstance(user, tuple):
        return user
    friend_ids = get_friend_ids(user.id)
    all_articles = Article.query.order_by(Article.createdAt.desc()).all()
    feed = [
        a for a in all_articles
        if a.authorId == user.id or (
            a.isPublic and
            not is_blocked(user.id, a.authorId) and
            a.authorId in friend_ids
        )
    ]
    return jsonify([a.to_dict() for a in feed])

@app.route('/api/articles/mine', methods=['GET'])
def articles_mine():
    user = require_user()
    if isinstance(user, tuple):
        return user
    articles = Article.query.filter_by(authorId=user.id).order_by(Article.createdAt.desc()).all()
    return jsonify([a.to_dict() for a in articles])

@app.route('/api/articles', methods=['POST'])
def create_article():
    user = require_user()
    if isinstance(user, tuple):
        return user
    data    = request.json or {}
    title   = (data.get('title') or '').strip()
    content = (data.get('content') or '').strip()
    if not title or not content:
        return jsonify({"error": "Le titre et le contenu sont requis."}), 400
    article = Article(
        authorId=user.id, title=title, content=content,
        isPublic=bool(data.get('isPublic', True)),
        allowComments=bool(data.get('allowComments', True))
    )
    db.session.add(article)
    db.session.commit()
    return jsonify(article.to_dict())

@app.route('/api/articles/<article_id>', methods=['PUT'])
def update_article(article_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    article = Article.query.filter_by(id=article_id, authorId=user.id).first()
    if not article:
        return jsonify({"error": "Article introuvable."}), 404
    data = request.json or {}
    if 'title'         in data: article.title         = data['title']
    if 'content'       in data: article.content       = data['content']
    if 'isPublic'      in data: article.isPublic      = data['isPublic']
    if 'allowComments' in data: article.allowComments = data['allowComments']
    db.session.commit()
    return jsonify(article.to_dict())

@app.route('/api/articles/<article_id>', methods=['DELETE'])
def delete_article(article_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    article = Article.query.filter_by(id=article_id, authorId=user.id).first()
    if not article:
        return jsonify({"error": "Article introuvable."}), 404
    db.session.delete(article)
    db.session.commit()
    return jsonify({"success": True})

@app.route('/api/articles/<article_id>/comments', methods=['POST'])
def add_comment(article_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    article = Article.query.get(article_id)
    if not article:
        return jsonify({"error": "Article introuvable."}), 404
    if not article.allowComments:
        return jsonify({"error": "Commentaires désactivés."}), 400
    text = (request.json or {}).get('text', '').strip()
    if not text:
        return jsonify({"error": "Commentaire vide."}), 400
    comment = Comment(articleId=article_id, authorId=user.id, text=text)
    db.session.add(comment)
    db.session.commit()
    return jsonify(comment.to_dict())

# ═══════════════════════════════════════
#  AMIS
# ═══════════════════════════════════════

@app.route('/api/friends', methods=['GET'])
def get_friends():
    user = require_user()
    if isinstance(user, tuple):
        return user
    ids = get_friend_ids(user.id)
    return jsonify([User.query.get(i).to_dict() for i in ids if User.query.get(i)])

@app.route('/api/friends/pending-received', methods=['GET'])
def pending_received():
    user = require_user()
    if isinstance(user, tuple):
        return user
    pending = Friendship.query.filter_by(receiverId=user.id, status='pending').all()
    return jsonify([{"id": f.id, "requester": User.query.get(f.requesterId).to_dict()} for f in pending])

@app.route('/api/friends/pending-sent', methods=['GET'])
def pending_sent():
    user = require_user()
    if isinstance(user, tuple):
        return user
    sent = Friendship.query.filter_by(requesterId=user.id, status='pending').all()
    return jsonify([{"id": f.id, "receiver": User.query.get(f.receiverId).to_dict()} for f in sent])

@app.route('/api/friends/blocked', methods=['GET'])
def get_blocked():
    user = require_user()
    if isinstance(user, tuple):
        return user
    bl = Friendship.query.filter(
        Friendship.status.startswith('blocked_by'),
        db.or_(
            Friendship.requesterId == user.id,
            Friendship.receiverId == user.id
        )
    ).all()
    result = []
    for f in bl:
        other_id = f.receiverId if f.requesterId == user.id else f.requesterId
        other = User.query.get(other_id)
        if other:
            result.append({"id": f.id, "user": other.to_dict()})
    return jsonify(result)

@app.route('/api/friends/request', methods=['POST'])
def send_friend_request():
    user = require_user()
    if isinstance(user, tuple):
        return user
    username = (request.json or {}).get('username', '').strip()
    target   = User.query.filter_by(username=username).first()
    if not target:
        return jsonify({"error": "Utilisateur introuvable."}), 404
    if target.id == user.id:
        return jsonify({"error": "Vous ne pouvez pas vous ajouter vous-même."}), 400
    exists = Friendship.query.filter(
        db.or_(
            db.and_(Friendship.requesterId == user.id, Friendship.receiverId == target.id),
            db.and_(Friendship.requesterId == target.id, Friendship.receiverId == user.id)
        )
    ).first()
    if exists:
        return jsonify({"error": "Une relation existe déjà avec cet utilisateur."}), 400
    f = Friendship(requesterId=user.id, receiverId=target.id, status='pending')
    db.session.add(f)
    db.session.commit()
    return jsonify(f.to_dict())

@app.route('/api/friends/<friendship_id>/respond', methods=['PUT'])
def respond_friend_request(friendship_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    accept = (request.json or {}).get('accept', False)
    f = Friendship.query.filter_by(id=friendship_id, receiverId=user.id).first()
    if not f:
        return jsonify({"error": "Demande introuvable."}), 404
    if accept:
        f.status = 'accepted'
        db.session.commit()
    else:
        db.session.delete(f)
        db.session.commit()
    return jsonify({"success": True})

@app.route('/api/friends/<friend_id>', methods=['DELETE'])
def remove_friend(friend_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    f = Friendship.query.filter(
        Friendship.status == 'accepted',
        db.or_(
            db.and_(Friendship.requesterId == user.id, Friendship.receiverId == friend_id),
            db.and_(Friendship.requesterId == friend_id, Friendship.receiverId == user.id)
        )
    ).first()
    if not f:
        return jsonify({"error": "Ami introuvable."}), 404
    db.session.delete(f)
    db.session.commit()
    return jsonify({"success": True})

@app.route('/api/friends/<user_id>/block', methods=['POST'])
def block_user(user_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    status = f"blocked_by_{user.id}"
    existing = Friendship.query.filter(
        db.or_(
            db.and_(Friendship.requesterId == user.id, Friendship.receiverId == user_id),
            db.and_(Friendship.requesterId == user_id, Friendship.receiverId == user.id)
        )
    ).first()
    if existing:
        existing.status = status
        db.session.commit()
    else:
        f = Friendship(requesterId=user.id, receiverId=user_id, status=status)
        db.session.add(f)
        db.session.commit()
    return jsonify({"success": True})

@app.route('/api/friends/<user_id>/unblock', methods=['POST'])
def unblock_user(user_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    f = Friendship.query.filter(
        Friendship.status.startswith('blocked_by'),
        db.or_(
            db.and_(Friendship.requesterId == user.id, Friendship.receiverId == user_id),
            db.and_(Friendship.requesterId == user_id, Friendship.receiverId == user.id)
        )
    ).first()
    if not f:
        return jsonify({"error": "Utilisateur non bloqué."}), 404
    db.session.delete(f)
    db.session.commit()
    return jsonify({"success": True})

# ═══════════════════════════════════════
#  USERS
# ═══════════════════════════════════════

@app.route('/api/users/search', methods=['GET'])
def search_users():
    user = require_user()
    if isinstance(user, tuple):
        return user
    q = (request.args.get('q') or '').lower().strip()
    if not q:
        return jsonify([])
    results = User.query.filter(
        User.id != user.id,
        db.or_(
            User.username.ilike(f'%{q}%'),
            User.fullName.ilike(f'%{q}%')
        )
    ).all()
    return jsonify([u.to_dict() for u in results])

@app.route('/api/users/<user_id>', methods=['GET'])
def get_user_by_id(user_id):
    user = require_user()
    if isinstance(user, tuple):
        return user
    found = User.query.get(user_id)
    if not found:
        return jsonify({"error": "Utilisateur introuvable."}), 404
    return jsonify(found.to_dict())

# ═══════════════════════════════════════
#  INITIALISATION
# ═══════════════════════════════════════

def seed():
    if User.query.count() == 0:
        # 1. D'abord les users
        users = [
            User(id='u1', fullName='Aminata Diallo', username='aminata', password='pass123'),
            User(id='u2', fullName='Moussa Sow',     username='moussa',  password='pass123'),
            User(id='u3', fullName='Fatou Ndiaye',   username='fatou',   password='pass123'),
        ]
        db.session.add_all(users)
        db.session.commit()  # ← commit users en premier

        # 2. Ensuite les articles
        articles = [
            Article(id='a1', authorId='u2', title='La beauté de Dakar au coucher du soleil',
                content="Chaque soir, la corniche de Dakar se transforme en tableau vivant.",
                isPublic=True, allowComments=True),
            Article(id='a2', authorId='u3', title='Recette du thiéboudienne de ma grand-mère',
                content="Le thiéboudienne est bien plus qu'un plat, c'est une histoire de famille.",
                isPublic=True, allowComments=True),
            Article(id='a3', authorId='u1', title="Notes de voyage : Gorée en hiver",
                content="L'île de Gorée est différente en saison sèche.",
                isPublic=True, allowComments=False),
            Article(id='a4', authorId='u1', title="Journal intime — pensées du soir",
                content="Ceci est un article privé.",
                isPublic=False, allowComments=False),
        ]
        db.session.add_all(articles)
        db.session.commit()  # ← commit articles

        # 3. Ensuite les amitiés
        friendships = [
            Friendship(id='f1', requesterId='u1', receiverId='u2', status='accepted'),
            Friendship(id='f2', requesterId='u3', receiverId='u1', status='pending'),
        ]
        db.session.add_all(friendships)
        db.session.commit()  # ← commit amitiés

        print("✅ Données initiales insérées.")
    else:
        print("✅ Base de données déjà initialisée.")
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        seed()
    app.run(debug=True, port=5000)