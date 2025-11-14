import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Alert from '../components/Alert';
import api from '../api';

function Reservas({ user, onLogout }) {
  const [reservas, setReservas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [selectedReservaItems, setSelectedReservaItems] = useState([]);
  const [alert, setAlert] = useState(null);
  const [recomendaciones, setRecomendaciones] = useState(null);
  const [cargandoRecomendaciones, setCargandoRecomendaciones] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  
  const [formData, setFormData] = useState({
    id_cliente: '',
    fecha_inicio: '',
    fecha_fin: '',
    notas: '',
    items: []
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [resReservas, resClientes, resProductos, resCombos] = await Promise.all([
        api.get('/reservas'),
        api.get('/clientes'),
        api.get('/productos'),
        api.get('/combos')
      ]);
      
      setReservas(resReservas.data);
      setClientes(resClientes.data);
      setProductos(resProductos.data);
      setCombos(resCombos.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.items.length === 0) {
      setAlert({ message: 'Debes agregar al menos un producto o combo', type: 'warning' });
      return;
    }
    
    try {
      // Verificar stock antes de crear la reserva
      const stockCheck = await api.post('/productos/verificar-stock', formData.items);
      
      if (!stockCheck.data.disponible) {
        let mensaje = 'Stock insuficiente:\n\n';
        stockCheck.data.errores.forEach(err => {
          mensaje += `${err.producto}: Disponible ${err.disponible}, Necesario ${err.necesario}\n`;
        });
        setAlert({ message: mensaje, type: 'error' });
        return;
      }
      
      await api.post('/reservas', formData);
      setAlert({ message: 'Alquiler creado exitosamente y stock actualizado', type: 'success' });
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error al crear reserva:', error);
      setAlert({ 
        message: 'Error al crear alquiler: ' + (error.response?.data?.detail || 'Error desconocido'), 
        type: 'error' 
      });
    }
  };

  const resetForm = () => {
    setFormData({
      id_cliente: '',
      fecha_inicio: '',
      fecha_fin: '',
      notas: '',
      items: []
    });
    setRecomendaciones(null);
  };

  const addItem = (tipo, id_item) => {
    const item = { tipo, id_item, cantidad: 1 };
    setFormData({
      ...formData,
      items: [...formData.items, item]
    });
    
    // Cargar recomendaciones si hay cliente seleccionado y se agrega un producto
    if (formData.id_cliente && tipo === 'producto') {
      setTimeout(cargarRecomendaciones, 100); // Delay para que se actualice el estado
    }
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItemCantidad = (index, cantidad) => {
    const newItems = [...formData.items];
    newItems[index].cantidad = parseInt(cantidad);
    setFormData({ ...formData, items: newItems });
    
    // Recargar recomendaciones si hay cliente seleccionado
    if (formData.id_cliente) {
      cargarRecomendaciones();
    }
  };

  const cargarRecomendacionesParaCliente = async (clienteId) => {
    if (!clienteId) {
      setRecomendaciones(null);
      return;
    }

    try {
      setCargandoRecomendaciones(true);
      const response = await api.post('/ia/recomendaciones', {
        cliente_id: clienteId,
        productos: [] // Sin productos previos, que recomiende basado en historial
      });
      setRecomendaciones(response.data);
    } catch (error) {
      console.error('Error al cargar recomendaciones:', error);
      setRecomendaciones(null);
    } finally {
      setCargandoRecomendaciones(false);
    }
  };

  const cargarRecomendaciones = async () => {
    if (!formData.id_cliente) {
      setRecomendaciones(null);
      return;
    }

    try {
      setCargandoRecomendaciones(true);
      const productosSeleccionados = formData.items
        .filter(item => item.tipo === 'producto')
        .map(item => item.id_item);

      const response = await api.post('/ia/recomendaciones', {
        cliente_id: formData.id_cliente,
        productos: productosSeleccionados
      });
      setRecomendaciones(response.data);
    } catch (error) {
      console.error('Error al cargar recomendaciones:', error);
      setRecomendaciones(null);
    } finally {
      setCargandoRecomendaciones(false);
    }
  };

  const agregarItemRecomendado = (item) => {
    const tipo = item.tipo || 'producto';
    const yaAgregado = formData.items.some(formItem => 
      formItem.tipo === tipo && formItem.id_item === (item.id || item.id_item)
    );
    
    if (!yaAgregado) {
      if (tipo === 'producto') {
        const productoExiste = productos.find(p => p.id === (item.id || item.id_item));
        if (productoExiste) {
          addItem('producto', item.id || item.id_item);
        }
      } else if (tipo === 'combo') {
        const comboExiste = combos.find(c => c.id === (item.id || item.id_item));
        if (comboExiste) {
          addItem('combo', item.id || item.id_item);
        }
      }
    }
  };

  const confirmarReserva = async (id) => {
    setConfirmAction({
      type: 'confirmar',
      id: id,
      message: '¿Confirmar que el cliente retiró los productos?',
      action: async () => {
        try {
          await api.put(`/reservas/${id}/confirmar`);
          setAlert({ message: 'Alquiler confirmado exitosamente', type: 'success' });
          loadData();
        } catch (error) {
          console.error('Error:', error);
          setAlert({ message: error.response?.data?.detail || 'Error al confirmar alquiler', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const marcarDevuelto = async (id) => {
    setConfirmAction({
      type: 'devolver',
      id: id,
      message: '¿Marcar este alquiler como devuelto? El stock será restaurado.',
      action: async () => {
        try {
          await api.put(`/reservas/${id}/devolver`);
          setAlert({ message: 'Alquiler marcado como devuelto', type: 'success' });
          loadData();
        } catch (error) {
          console.error('Error:', error);
          setAlert({ message: error.response?.data?.detail || 'Error al marcar como devuelto', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const cancelarReserva = async (id) => {
    setConfirmAction({
      type: 'cancelar',
      id: id,
      message: '¿Cancelar este alquiler? El stock será restaurado.',
      action: async () => {
        try {
          await api.put(`/reservas/${id}/cancelar`);
          setAlert({ message: 'Alquiler cancelado exitosamente', type: 'success' });
          loadData();
        } catch (error) {
          console.error('Error:', error);
          setAlert({ 
            message: 'Error al cancelar alquiler: ' + (error.response?.data?.detail || 'Error desconocido'),
            type: 'error'
          });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const verItems = async (reservaId) => {
    try {
      const response = await api.get(`/reservas/${reservaId}/items`);
      setSelectedReservaItems(response.data);
      setShowItemsModal(true);
    } catch (error) {
      console.error('Error:', error);
      setAlert({ message: 'Error al cargar items', type: 'error' });
    }
  };

  const getItemNombre = (item) => {
    if (item.tipo === 'producto') {
      const prod = productos.find(p => p.id === item.id_item);
      return prod ? prod.nombre : 'Producto eliminado';
    } else {
      const combo = combos.find(c => c.id === item.id_item);
      return combo ? combo.nombre : 'Combo eliminado';
    }
  };

  const getEstadoColor = (estado) => {
    const colors = {
      'pendiente': '#f39c12',
      'confirmada': '#3498db',
      'devuelto': '#27ae60',
      'cancelada': '#e74c3c'
    };
    return colors[estado] || '#95a5a6';
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando alquileres...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      {alert && <Alert message={alert.message} type={alert.type} onClose={() => setAlert(null)} />}
      
      <div className="container">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h2>Alquileres Activos</h2>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                <span style={{ color: '#f39c12', fontWeight: 'bold' }}>● Pendiente</span> = Alquiler creado | 
                <span style={{ color: '#3498db', fontWeight: 'bold', marginLeft: '8px' }}>● Confirmada</span> = Cliente retiró productos | 
                <span style={{ color: '#27ae60', fontWeight: 'bold', marginLeft: '8px' }}>● Devuelto</span> = Finalizado |
                <span style={{ color: '#e74c3c', fontWeight: 'bold', marginLeft: '8px' }}>● Cancelada</span> = Anulado
              </div>
            </div>
            <button className="btn btn-success" onClick={() => setShowModal(true)}>
              + Nuevo Alquiler
            </button>
          </div>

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
                  <th>Empleado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {reservas.map(reserva => (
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
                        {reserva.estado}
                      </span>
                    </td>
                    <td>{reserva.usuario_nombre}</td>
                    <td>
                      <div className="table-actions">
                        <button 
                          className="btn btn-primary" 
                          onClick={() => verItems(reserva.id)}
                          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                        >
                          Ver Items
                        </button>
                        {reserva.estado === 'pendiente' && (
                          <>
                            <button 
                              className="btn" 
                              style={{ background: '#3498db', color: 'white', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                              onClick={() => confirmarReserva(reserva.id)}
                            >
                              Confirmar
                            </button>
                            <button 
                              className="btn btn-danger" 
                              onClick={() => cancelarReserva(reserva.id)}
                              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                        {reserva.estado === 'confirmada' && (
                          <button 
                            className="btn btn-success" 
                            onClick={() => marcarDevuelto(reserva.id)}
                            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                          >
                            Devolver
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Crear Reserva */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3>Nuevo Alquiler</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Cliente *</label>
                <select
                  value={formData.id_cliente}
                  onChange={(e) => {
                    setFormData({ ...formData, id_cliente: e.target.value });
                    setRecomendaciones(null); // Reset recomendaciones al cambiar cliente
                    // Cargar recomendaciones inmediatamente para el nuevo cliente
                    if (e.target.value) {
                      setTimeout(() => {
                        const newFormData = { ...formData, id_cliente: e.target.value };
                        cargarRecomendacionesParaCliente(e.target.value);
                      }, 100);
                    }
                  }}
                  required
                >
                  <option value="">Seleccionar cliente</option>
                  {clientes.map(cliente => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {/* Recomendaciones IA */}
              {formData.id_cliente && (
                <div className="form-group" style={{ 
                  background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)', 
                  padding: '20px', 
                  borderRadius: '10px', 
                  color: 'white',
                  margin: '20px 0'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                    <span style={{ fontSize: '24px' }}>🤖</span>
                    <h4 style={{ margin: 0, color: 'white' }}>Recomendaciones Inteligentes</h4>
                    {cargandoRecomendaciones && <span style={{ fontSize: '12px', opacity: 0.8 }}>🧠 Analizando...</span>}
                  </div>
                  
                  {recomendaciones ? (
                    <div>
                      {recomendaciones.productos_sugeridos && recomendaciones.productos_sugeridos.length > 0 && (
                        <div>
                          <h5 style={{ color: 'white', marginBottom: '10px' }}>🎯 Items Sugeridos:</h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {recomendaciones.productos_sugeridos.slice(0, 4).map((item) => {
                              const tipo = item.tipo || 'producto';
                              const yaAgregado = formData.items.some(formItem => 
                                formItem.tipo === tipo && formItem.id_item === (item.id || item.id_item)
                              );
                              
                              return (
                                <div key={`${tipo}-${item.id || item.id_item}`} style={{ 
                                  display: 'flex', 
                                  justifyContent: 'space-between', 
                                  alignItems: 'center',
                                  background: 'rgba(255, 255, 255, 0.1)',
                                  padding: '10px',
                                  borderRadius: '5px',
                                  border: '1px solid rgba(255, 255, 255, 0.2)'
                                }}>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span>{tipo === 'combo' ? '🎁' : '📱'}</span>
                                      <strong>{item.nombre}</strong>
                                    </div>
                                    <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                                      ${item.precio} • {item.razon || (item.categoria || tipo)}
                                    </div>
                                  </div>
                                  {!yaAgregado ? (
                                    <button
                                      type="button"
                                      onClick={() => agregarItemRecomendado(item)}
                                      style={{
                                        background: 'rgba(255, 255, 255, 0.2)',
                                        border: '1px solid rgba(255, 255, 255, 0.3)',
                                        color: 'white',
                                        padding: '5px 10px',
                                        borderRadius: '5px',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem'
                                      }}
                                    >
                                      + Agregar
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>✓ Agregado</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', opacity: 0.8, fontSize: '0.9rem' }}>
                      💡 Agrega productos para recibir recomendaciones personalizadas
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Fecha Inicio *</label>
                  <input
                    type="date"
                    value={formData.fecha_inicio}
                    onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Fecha Fin *</label>
                  <input
                    type="date"
                    value={formData.fecha_fin}
                    onChange={(e) => setFormData({ ...formData, fecha_fin: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notas</label>
                <textarea
                  value={formData.notas}
                  onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                  rows="2"
                />
              </div>

              <div className="form-group">
                <label>Agregar Items</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <h4 style={{ marginBottom: '0.5rem' }}>Productos</h4>
                    <select 
                      onChange={(e) => e.target.value && addItem('producto', parseInt(e.target.value))}
                      value=""
                    >
                      <option value="">+ Agregar producto</option>
                      {productos.map(prod => (
                        <option 
                          key={prod.id} 
                          value={prod.id}
                          disabled={prod.stock === 0}
                        >
                          {prod.nombre} - ${prod.precio} {prod.stock === 0 ? '(SIN STOCK)' : `(Stock: ${prod.stock})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <h4 style={{ marginBottom: '0.5rem' }}>Combos</h4>
                    <select 
                      onChange={(e) => e.target.value && addItem('combo', parseInt(e.target.value))}
                      value=""
                    >
                      <option value="">+ Agregar combo</option>
                      {combos.map(combo => (
                        <option key={combo.id} value={combo.id}>
                          {combo.nombre} - ${combo.precio}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {formData.items.length > 0 && (
                <div className="form-group">
                  <label>Items seleccionados</label>
                  <table style={{ marginTop: '0.5rem' }}>
                    <thead>
                      <tr>
                        <th>Tipo</th>
                        <th>Nombre</th>
                        <th>Cantidad</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.items.map((item, index) => (
                        <tr key={index}>
                          <td>{item.tipo === 'producto' ? '📦 Producto' : '🎁 Combo'}</td>
                          <td>{getItemNombre(item)}</td>
                          <td>
                            <input 
                              type="number" 
                              min="1" 
                              value={item.cantidad}
                              onChange={(e) => updateItemCantidad(index, e.target.value)}
                              style={{ width: '80px' }}
                            />
                          </td>
                          <td>
                            <button 
                              type="button" 
                              className="btn btn-danger"
                              onClick={() => removeItem(index)}
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-success">
                  Crear Alquiler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

      {/* Modal de confirmación */}
      {showConfirmModal && confirmAction && (
        <div className="modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Confirmar Acción</h3>
              <button className="modal-close" onClick={() => setShowConfirmModal(false)}>×</button>
            </div>
            
            <div style={{ padding: '20px' }}>
              <p style={{ marginBottom: '20px', fontSize: '16px' }}>
                {confirmAction.message}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowConfirmModal(false)}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancelar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={async () => {
                    setShowConfirmModal(false);
                    await confirmAction.action();
                    setConfirmAction(null);
                  }}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Reservas;
