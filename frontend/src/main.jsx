import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  createBrowserRouter,
  createHashRouter,
  RouterProvider,
} from 'react-router-dom';

import App from './App.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Players from './pages/Players.jsx';
import TopScorers from './pages/TopScorers.jsx';
import PlayerCareer from './pages/PlayerCareer.jsx';
import PlayerComparison from './pages/PlayerComparison.jsx';
import Login from './pages/Login.jsx';

import './styles.css'; // Ensure Tailwind CSS is configured properly

const pages = import.meta.env.MODE === 'pages';
const createRouter = pages ? createHashRouter : createBrowserRouter;
const router = createRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'players', element: <Players /> },
      { path: 'top-scorers', element: <TopScorers /> },
      { path: 'player/:id', element: <PlayerCareer /> },
      { path: 'compare', element: <PlayerComparison /> },
      ...(pages ? [] : [{ path: 'login', element: <Login /> }]),
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
