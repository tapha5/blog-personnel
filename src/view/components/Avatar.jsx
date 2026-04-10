// Affiche les initiales d'un utilisateur dans un cercle coloré
const getInitials = (name = '') =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

export default function Avatar({ name = '', size = 'md' }) {
  return (
    <div className={`avatar-circle avatar-${size}`}>
      {getInitials(name)}
    </div>
  )
}