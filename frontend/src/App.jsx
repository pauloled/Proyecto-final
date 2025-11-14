import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Productos from './pages/Productos';
import Combos from './pages/Combos';
import Clientes from './pages/Clientes';
import Reservas from './pages/Reservas';
import Usuarios from './pages/Usuarios';
import Historial from './pages/Historial';
import Reportes from './pages/Reportes';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated ? 
            <Navigate to="/dashboard" /> : 
            <Login onLogin={handleLogin} />
          } 
        />
        <Route 
          path="/register" 
          element={
            isAuthenticated ? 
            <Navigate to="/dashboard" /> : 
            <Register />
          } 
        />
        <Route
          path="/dashboard"
          element={
            isAuthenticated ? 
            <Dashboard user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/productos"
          element={
            isAuthenticated ? 
            <Productos user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/combos"
          element={
            isAuthenticated ? 
            <Combos user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/clientes"
          element={
            isAuthenticated ? 
            <Clientes user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/reservas"
          element={
            isAuthenticated ? 
            <Reservas user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/usuarios"
          element={
            isAuthenticated ? 
            <Usuarios user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/historial"
          element={
            isAuthenticated ? 
            <Historial user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route
          path="/reportes"
          element={
            isAuthenticated ? 
            <Reportes user={user} onLogout={handleLogout} /> : 
            <Navigate to="/login" />
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
