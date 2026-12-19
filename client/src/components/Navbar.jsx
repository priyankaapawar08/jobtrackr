import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <strong>📌 JobTrackr</strong>
      {user && (
        <div className="nav-right">
          <span className="muted">Hi, {user.name}</span>
          <button className="btn btn-ghost" onClick={logout}>Log out</button>
        </div>
      )}
    </header>
  );
}
