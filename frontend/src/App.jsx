import {
  NavLink,
  Outlet,
  useLocation,
  Navigate,
  useNavigate,
} from 'react-router-dom';
import { Moon, Sun, LogOut } from 'lucide-react';
import { useState } from 'react';
export default function App() {
  const [dark, toggle] = useState(localStorage.theme === 'dark');
  const navigate = useNavigate(),
    login = useLocation().pathname === '/login';
  const pages = import.meta.env.MODE === 'pages';
  if (!pages && !sessionStorage.token && !login)
    return <Navigate replace to="/login" />;
  return (
    <div className={dark ? 'shell dark' : 'shell'}>
      <header>
        <div className="wrap row">
          <strong className="brand">
            <i />
            Cricify
          </strong>
          {!login && (
            <nav>
              {[
                ['/', 'Overview'],
                ['/players', 'Players'],
                ['/top-scorers', 'Rankings'],
                ['/compare', 'Compare'],
              ].map(([path, title]) => (
                <NavLink key={path} to={path}>
                  {title}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="actions">
            <button
              aria-label="Toggle theme"
              onClick={() => {
                localStorage.theme = dark ? 'light' : 'dark';
                toggle(!dark);
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {!pages && !login && (
              <button
                aria-label="Sign out"
                onClick={() => {
                  sessionStorage.removeItem('token');
                  navigate('/login');
                }}
              >
                <LogOut />
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <Outlet />
      </main>
      <footer className="wrap">
        Match data from <a href="https://cricsheet.org/">Cricsheet</a> ·
        Calendar years · Super overs excluded
      </footer>
    </div>
  );
}
