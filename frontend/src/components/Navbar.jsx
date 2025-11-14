import { Link } from 'react-router-dom';
import { useState } from 'react';

function Navbar({ user, onLogout }) {
  const [openDropdown, setOpenDropdown] = useState(null);

  const toggleDropdown = (menu) => {
    setOpenDropdown(openDropdown === menu ? null : menu);
  };

  const closeDropdowns = () => {
    setOpenDropdown(null);
  };

  return (
    <nav className="navbar">
      <h1>🏢 Sistema de Alquileres</h1>
      <div className="navbar-menu">
        <Link to="/dashboard" onClick={closeDropdowns}>🏠 Inicio</Link>
        
        {/* Dropdown Inventario */}
        <div className="dropdown">
          <button 
            className="dropdown-toggle" 
            onClick={() => toggleDropdown('inventario')}
          >
            📦 Inventario ▾
          </button>
          {openDropdown === 'inventario' && (
            <div className="dropdown-menu">
              <Link to="/productos" onClick={closeDropdowns}>Productos</Link>
              <Link to="/combos" onClick={closeDropdowns}>Combos</Link>
            </div>
          )}
        </div>

        {/* Dropdown Alquileres */}
        <div className="dropdown">
          <button 
            className="dropdown-toggle" 
            onClick={() => toggleDropdown('alquileres')}
          >
            🏢 Alquileres ▾
          </button>
          {openDropdown === 'alquileres' && (
            <div className="dropdown-menu">
              <Link to="/reservas" onClick={closeDropdowns}>Gestionar Alquileres</Link>
              <Link to="/clientes" onClick={closeDropdowns}>Clientes</Link>
              <Link to="/historial" onClick={closeDropdowns}>Historial</Link>
            </div>
          )}
        </div>

        {/* Reportes (solo admin) */}
        {user?.role === 'admin' && (
          <Link to="/reportes" onClick={closeDropdowns}>📊 Reportes</Link>
        )}

        {/* Dropdown Administración (solo admin) */}
        {user?.role === 'admin' && (
          <div className="dropdown">
            <button 
              className="dropdown-toggle" 
              onClick={() => toggleDropdown('admin')}
            >
              ⚙️ Admin ▾
            </button>
            {openDropdown === 'admin' && (
              <div className="dropdown-menu">
                <Link to="/usuarios" onClick={closeDropdowns}>Usuarios</Link>
              </div>
            )}
          </div>
        )}

        <span style={{ color: '#ecf0f1', marginLeft: 'auto' }}>
          👤 {user?.nombre} ({user?.role})
        </span>
        <button className="btn-logout" onClick={onLogout}>
          Cerrar Sesión
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
