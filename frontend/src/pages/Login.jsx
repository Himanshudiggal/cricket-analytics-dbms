import client, { useData } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
export default function Login() {
  const { data, error } = useData('/health');
  const [message, set] = useState(''),
    [busy, wait] = useState(false);
  const navigate = useNavigate();
  async function login(e) {
    e.preventDefault();
    wait(true);
    try {
      const result = await client.post(
        data.demo ? '/auth/demo' : '/auth/login',
        data.demo ? {} : Object.fromEntries(new FormData(e.currentTarget)),
      );
      sessionStorage.token = result.data.token;
      navigate('/', { replace: true });
    } catch (err) {
      set(err.response?.data?.message || 'Could not connect. Try again.');
    } finally {
      wait(false);
    }
  }
  return (
    <form className="card login" onSubmit={login}>
      <small>CRICIFY / MATCH ARCHIVE</small>
      <h1>{data?.demo ? 'Explore the archive' : 'Sign in'}</h1>
      {data?.demo ? (
        <p>
          Browse real matches, find players and compare performances in a
          read-only session.
        </p>
      ) : (
        data && (
          <>
            <label>
              Email
              <input
                type="email"
                required
                name="email"
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                name="password"
                autoComplete="current-password"
              />
            </label>
          </>
        )
      )}
      <button disabled={busy || !data} className="primary">
        {busy ? 'Connecting…' : data?.demo ? 'Open demo →' : 'Sign in'}
      </button>
      <p role="alert">{error || message}</p>
    </form>
  );
}
