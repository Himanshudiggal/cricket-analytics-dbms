import axios from 'axios';
import { useEffect, useState } from 'react';
import { readArchive } from './archive';
const client = axios.create({ baseURL: '/api', timeout: 15000 });
client.interceptors.request.use((config) => {
  if (sessionStorage.token)
    config.headers.Authorization = 'Bearer ' + sessionStorage.token;
  return config;
});
client.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && sessionStorage.token) {
      sessionStorage.removeItem('token');
      location.replace('/login');
    }
    return Promise.reject(err);
  },
);
export default client;
export function useData(path, delay = 0) {
  const [state, set] = useState({});
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        (import.meta.env.MODE === 'pages'
          ? readArchive(path).then((data) => ({ data }))
          : client.get(path, { signal: controller.signal })
        )
          .then(({ data }) => !controller.signal.aborted && set({ data, path }))
          .catch((e) => {
            if (!controller.signal.aborted)
              set({
                path,
                error:
                  import.meta.env.MODE === 'pages'
                    ? e.message
                    : e.response?.data?.message || 'Unable to reach Cricify.',
              });
          }),
      delay,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, delay]);
  return state.path === path ? state : {};
}
export const fmt = (n) =>
  n == null
    ? '—'
    : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
