import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api';

function Historial({ user, onLogout }) {
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [selectedReservaItems, setSelectedReservaItems] = useState([]);

  useEffect(() => {
    if (user?.role !== 'admin' && user?.role !== 'empleado') {
      alert('Acceso denegado. Solo administradores y empleados pueden ver el historial.');
      window.location.href = '/dashboard';
      return;
    }
    loadHistorial();
  }, [user]);

  const loadHistorial = async () => {
    try {
      const response = await api.get('/historial');
      setHistorial(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      alert('Error: ' + (error.response?.data?.detail || 'Error desconocido'));
      setLoading(false);
    }
  };

  const verItems = async (reservaId) => {
    try {
      const response = await api.get(`/reservas/${reservaId}/items`);
      setSelectedReservaItems(response.data);
      setShowItemsModal(true);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al cargar items');
    }
  };

  const getEstadoColor = (estado) => {
    const colors = {
      'devuelto': '#27ae60',
      'cancelada': '#e74c3c'
    };
    return colors[estado] || '#95a5a6';
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando historial...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <h2>Historial de Alquileres</h2>
          <p style={{ color: '#7f8c8d', marginBottom: '1.5rem' }}>
            Alquileres devueltos y cancelados
          </p>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Fecha Inicio</th>
                  <th>Fecha Fin</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Creado por</th>
                  <th>Acción realizada por</th>
                  <th>Fecha Registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {historial.map(reserva => (
                  <tr key={reserva.id}>
                    <td>{reserva.id}</td>
                    <td>{reserva.cliente_nombre}</td>
                    <td>{new Date(reserva.fecha_inicio).toLocaleDateString()}</td>
                    <td>{new Date(reserva.fecha_fin).toLocaleDateString()}</td>
                    <td>${reserva.total}</td>
                    <td>
                      <span style={{ 
                        color: getEstadoColor(reserva.estado), 
                        fontWeight: 'bold' 
                      }}>
                        {reserva.estado === 'devuelto' ? '✅ Devuelto' : '❌ Cancelada'}
                      </span>
                    </td>
                    <td>{reserva.usuario_nombre}</td>
                    <td>
                      {reserva.estado === 'devuelto' && reserva.usuario_devolucion && (
                        <span style={{ color: '#27ae60', fontWeight: 'bold' }}>
                          🔄 {reserva.usuario_devolucion}
                        </span>
                      )}
                      {reserva.estado === 'cancelada' && reserva.usuario_cancelacion && (
                        <span style={{ color: '#e74c3c', fontWeight: 'bold' }}>
                          ❌ {reserva.usuario_cancelacion}
                        </span>
                      )}
                      {reserva.estado === 'devuelto' && !reserva.usuario_devolucion && (
                        <span style={{ color: '#95a5a6' }}>Sin registro de devolución</span>
                      )}
                      {reserva.estado === 'cancelada' && !reserva.usuario_cancelacion && (
                        <span style={{ color: '#95a5a6' }}>Sin registro de cancelación</span>
                      )}
                    </td>
                    <td>{new Date(reserva.created_at).toLocaleString()}</td>
                    <td>
                      <button 
                        className="btn btn-primary" 
                        onClick={() => verItems(reserva.id)}
                      >
                        Ver Items
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {historial.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#7f8c8d' }}>
                No hay alquileres en el historial
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Ver Items */}
      {showItemsModal && (
        <div className="modal-overlay" onClick={() => setShowItemsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Items del Alquiler</h3>
              <button className="modal-close" onClick={() => setShowItemsModal(false)}>×</button>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Nombre</th>
                  <th>Cantidad</th>
                  <th>Precio Unit.</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedReservaItems.map(item => (
                  <tr key={item.id}>
                    <td>{item.tipo === 'producto' ? '📦 Producto' : '🎁 Combo'}</td>
                    <td>{item.item_nombre}</td>
                    <td>{item.cantidad}</td>
                    <td>${item.precio_unitario}</td>
                    <td>${item.subtotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

export default Historial;
