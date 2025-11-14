import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api';

function Dashboard({ user, onLogout }) {
  const [alertas, setAlertas] = useState({ productos: [], total: 0 });
  const [mostrarAlertas, setMostrarAlertas] = useState(true);
  const [resumenIA, setResumenIA] = useState(null);
  const [cargandoResumen, setCargandoResumen] = useState(true);

  useEffect(() => {
    cargarAlertas();
    // Solo cargar resumen IA para administradores
    if (user?.role === 'admin') {
      cargarResumenIA();
    }
  }, [user]);

  const cargarAlertas = async () => {
    try {
      const response = await api.get('/alertas/stock-bajo');
      console.log('Alertas recibidas:', response.data);
      setAlertas(response.data);
    } catch (error) {
      console.error('Error al cargar alertas:', error);
      console.error('Detalles del error:', error.response?.data);
    }
  };

  const cargarResumenIA = async () => {
    try {
      setCargandoResumen(true);
      console.log('Cargando resumen IA...');
      const response = await api.get('/ia/resumen-dashboard');
      console.log('Respuesta del resumen IA:', response.data);
      setResumenIA(response.data);
    } catch (error) {
      console.error('Error al cargar resumen IA:', error);
      console.error('Detalles del error:', error.response?.data);
      console.error('Status:', error.response?.status);
    } finally {
      setCargandoResumen(false);
    }
  };

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <h2>Bienvenido, {user?.nombre}!</h2>
          <p>Role: <strong>{user?.role}</strong></p>
          <p>Email: <strong>{user?.email}</strong></p>
        </div>

        {/* Resumen IA (solo admin) */}
        {user?.role === 'admin' && (
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
          color: '#1e293b',
          border: '1px solid rgba(139, 92, 246, 0.2)',
          boxShadow: '0 10px 30px rgba(139, 92, 246, 0.15)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
            <div style={{ 
              background: 'linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%)', 
              padding: '10px', 
              borderRadius: '50%',
              fontSize: '24px',
              color: 'white'
            }}>
              🤖
            </div>
            <div>
              <h2 style={{ 
                margin: 0, 
                color: '#1e293b', 
                fontWeight: '800',
                textShadow: 'none',
                letterSpacing: '0.5px',
                fontSize: '1.8rem'
              }}>
                🤖 Análisis Inteligente
              </h2>
              <p style={{ margin: '5px 0', opacity: 0.7, fontSize: '0.9rem', color: '#64748b' }}>
                {resumenIA?.fecha_generacion && `Actualizado: ${resumenIA.fecha_generacion}`}
                <button 
                  onClick={cargarResumenIA}
                  style={{
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                    border: 'none',
                    color: 'white',
                    padding: '5px 10px',
                    borderRadius: '5px',
                    marginLeft: '15px',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  🔄 Actualizar
                </button>
              </p>
            </div>
          </div>
          
          {cargandoResumen ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '18px', marginBottom: '10px', color: '#1e293b' }}>🧠 Analizando datos...</div>
              <div style={{ opacity: 0.7, color: '#64748b' }}>Generando insights inteligentes</div>
            </div>
          ) : resumenIA ? (
            <div style={{
              background: 'rgba(139, 92, 246, 0.1)',
              padding: '20px',
              borderRadius: '10px',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(139, 92, 246, 0.2)'
            }}>
              <pre style={{ 
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                margin: 0,
                lineHeight: '1.6',
                fontSize: '0.95rem'
              }}>
                {resumenIA.resumen.replace(
                  /(Análisis Automático|Resumen Ejecutivo|Producto estrella|Cliente frecuente|Stock|Ingresos|Ventas|Productos|Reservas|Clientes|Análisis|Recomendaciones?|Atención)([:\s-])/g, 
                  '**$1**$2'
                ).split('**').map((part, index) => {
                  if (index % 2 === 1) {
                    return <strong key={index}>{part}</strong>;
                  }
                  return part;
                })}
              </pre>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px', opacity: 0.8 }}>
              ⚠️ Error al generar resumen automático
            </div>
          )}
        </div>
        )}

        {/* Alertas de Stock Bajo */}
        {alertas && alertas.total > 0 && mostrarAlertas && (
          <div className="card" style={{ 
            background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
            color: 'white',
            border: '2px solid #ff5252',
            position: 'relative'
          }}>
            <button 
              onClick={() => setMostrarAlertas(false)}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                background: 'rgba(255, 255, 255, 0.3)',
                border: 'none',
                color: 'white',
                borderRadius: '50%',
                width: '30px',
                height: '30px',
                cursor: 'pointer',
                fontSize: '18px'
              }}
            >
              ×
            </button>
            <h2>⚠️ Alertas de Stock ({alertas.total})</h2>
            
            {alertas.productos.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <h3>📦 Productos con Stock Bajo o Agotado</h3>
                <div style={{ display: 'grid', gap: '10px' }}>
                  {alertas.productos.map(producto => {
                    // Determinar color: Rojo si stock = 0, Naranja si stock <= 10
                    const isOutOfStock = producto.stock === 0;
                    const backgroundColor = isOutOfStock ? '#d32f2f' : '#ff9800';
                    const borderColor = isOutOfStock ? '#b71c1c' : '#f57c00';
                    
                    return (
                      <div 
                        key={producto.id}
                        style={{
                          background: 'rgba(255, 255, 255, 0.2)',
                          padding: '12px',
                          borderRadius: '8px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          border: `2px solid ${borderColor}`
                        }}
                      >
                        <div>
                          <strong>{producto.nombre}</strong>
                          <span style={{ marginLeft: '10px', opacity: 0.9 }}>
                            ({producto.categoria})
                          </span>
                        </div>
                        <div style={{
                          background: backgroundColor,
                          padding: '8px 20px',
                          borderRadius: '20px',
                          fontWeight: 'bold',
                          fontSize: '14px',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                        }}>
                          {isOutOfStock ? '🔴 SIN STOCK' : `⚠️ Stock: ${producto.stock}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="card">
          <h2>Gestión del Sistema</h2>
          <div className="grid">
            <Link to="/productos" style={{ textDecoration: 'none' }}>
              <div className="producto-card">
                <h3>📦 Productos</h3>
                <p>{user?.role === 'admin' ? 'Gestionar inventario de productos' : 'Ver productos disponibles'}</p>
              </div>
            </Link>

            <Link to="/combos" style={{ textDecoration: 'none' }}>
              <div className="producto-card">
                <h3>🎁 Combos</h3>
                <p>{user?.role === 'admin' ? 'Gestionar combos y promociones' : 'Ver combos disponibles'}</p>
              </div>
            </Link>

            <Link to="/clientes" style={{ textDecoration: 'none' }}>
              <div className="producto-card">
                <h3>👥 Clientes</h3>
                <p>{user?.role === 'admin' ? 'Gestionar clientes' : 'Ver clientes'}</p>
              </div>
            </Link>

            <Link to="/reservas" style={{ textDecoration: 'none' }}>
              <div className="producto-card">
                <h3>📅 Alquileres</h3>
                <p>Gestionar alquileres y devoluciones</p>
              </div>
            </Link>

            {user?.role === 'admin' && (
            <Link to="/reportes" style={{ textDecoration: 'none' }}>
              <div className="producto-card">
                <h3>📊 Reportes</h3>
                <p>Estadísticas y análisis del sistema</p>
              </div>
            </Link>
            )}

            {user?.role === 'admin' && (
              <Link to="/usuarios" style={{ textDecoration: 'none' }}>
                <div className="producto-card">
                  <h3>👤 Usuarios</h3>
                  <p>Gestionar usuarios del sistema</p>
                </div>
              </Link>
            )}

            {(user?.role === 'admin' || user?.role === 'empleado') && (
              <Link to="/historial" style={{ textDecoration: 'none' }}>
                <div className="producto-card">
                  <h3>📋 Historial</h3>
                  <p>Registro de alquileres finalizados</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
