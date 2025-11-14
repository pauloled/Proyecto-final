import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Alert from '../components/Alert';
import api from '../api';

function Combos({ user, onLogout }) {
  const [combos, setCombos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [alert, setAlert] = useState(null);
  const [showDetallesModal, setShowDetallesModal] = useState(false);
  const [editingCombo, setEditingCombo] = useState(null);
  const [detalles, setDetalles] = useState([]);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: ''
  });
  const [imagenFile, setImagenFile] = useState(null);
  const [productosSeleccionados, setProductosSeleccionados] = useState([]);

  useEffect(() => {
    loadCombos();
    loadProductos();
  }, []);

  const loadCombos = async () => {
    try {
      const response = await api.get('/combos');
      setCombos(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar combos:', error);
      setLoading(false);
    }
  };

  const loadProductos = async () => {
    try {
      const response = await api.get('/productos');
      setProductos(response.data);
    } catch (error) {
      console.error('Error al cargar productos:', error);
    }
  };

  const loadDetalles = async (comboId) => {
    try {
      const response = await api.get(`/combos/${comboId}/detalles`);
      setDetalles(response.data);
      setShowDetallesModal(true);
    } catch (error) {
      console.error('Error al cargar detalles:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (productosSeleccionados.length === 0) {
      setAlert({ message: 'Debes agregar al menos un producto al combo', type: 'warning' });
      return;
    }
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('nombre', formData.nombre);
      formDataToSend.append('descripcion', formData.descripcion);
      formDataToSend.append('precio', formData.precio);
      formDataToSend.append('productos', JSON.stringify(productosSeleccionados));
      
      if (imagenFile) {
        formDataToSend.append('imagen', imagenFile);
      }
      
      if (editingCombo) {
        await api.put(`/combos/${editingCombo.id}`, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await api.post('/combos', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      
      setShowModal(false);
      setEditingCombo(null);
      setFormData({ nombre: '', descripcion: '', precio: '' });
      setImagenFile(null);
      setProductosSeleccionados([]);
      loadCombos();
      setAlert({ message: editingCombo ? 'Combo actualizado exitosamente' : 'Combo creado exitosamente', type: 'success' });
    } catch (error) {
      console.error('Error al guardar combo:', error);
      setAlert({ message: 'Error al guardar combo', type: 'error' });
    }
  };

  const handleEdit = async (combo) => {
    setEditingCombo(combo);
    setFormData({
      nombre: combo.nombre,
      descripcion: combo.descripcion || '',
      precio: combo.precio
    });
    
    // Cargar productos del combo
    try {
      const response = await api.get(`/combos/${combo.id}/detalles`);
      const prods = response.data.map(d => ({
        id_producto: d.id_producto,
        cantidad: d.cantidad
      }));
      setProductosSeleccionados(prods);
    } catch (error) {
      console.error('Error al cargar detalles:', error);
    }
    
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    setConfirmAction({
      type: 'eliminar',
      id: id,
      message: `¿Estás seguro de eliminar el combo "${nombre}"? Esta acción no se puede deshacer.`,
      action: async () => {
        try {
          await api.delete(`/combos/${id}`);
          loadCombos();
          setAlert({ message: 'Combo eliminado exitosamente', type: 'success' });
        } catch (error) {
          console.error('Error al eliminar combo:', error);
          setAlert({ message: 'Error al eliminar combo', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const openCreateModal = () => {
    setEditingCombo(null);
    setFormData({ nombre: '', descripcion: '', precio: '' });
    setImagenFile(null);
    setProductosSeleccionados([]);
    setShowModal(true);
  };

  const agregarProducto = () => {
    setProductosSeleccionados([...productosSeleccionados, { id_producto: '', cantidad: 1 }]);
  };

  const removerProducto = (index) => {
    setProductosSeleccionados(productosSeleccionados.filter((_, i) => i !== index));
  };

  const actualizarProducto = (index, field, value) => {
    const nuevos = [...productosSeleccionados];
    nuevos[index][field] = field === 'cantidad' ? parseInt(value) : parseInt(value);
    setProductosSeleccionados(nuevos);
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando combos...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2>Combos y Promociones</h2>
            {user?.role === 'admin' && (
              <button className="btn btn-success" onClick={openCreateModal}>
                + Nuevo Combo
              </button>
            )}
          </div>

          <div className="grid">
            {combos.map(combo => (
              <div key={combo.id} className="producto-card" style={{ padding: '0' }}>
                <div style={{ padding: '2rem' }}>
                  {combo.imagen && (
                    <img 
                      src={`http://localhost:8000/${combo.imagen}`} 
                      alt={combo.nombre}
                      style={{ 
                        width: 'calc(100% + 4rem)', 
                        height: '200px', 
                        objectFit: 'cover', 
                        borderRadius: '0',
                        marginBottom: '1.5rem', 
                        marginLeft: '-2rem', 
                        marginRight: '-2rem', 
                        marginTop: '-2rem'
                      }}
                    />
                  )}
                  <h3>{combo.nombre}</h3>
                  <p style={{ fontSize: '14px', color: '#666', marginBottom: '1.5rem' }}>{combo.descripcion}</p>
                  <div className="precio" style={{ fontSize: '24px', fontWeight: 'bold', color: '#2563eb', marginBottom: '1.5rem' }}>
                    ${combo.precio}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-primary" 
                      style={{ 
                        flex: user?.role === 'admin' ? 1 : 'auto', 
                        width: user?.role === 'admin' ? 'auto' : '100%',
                        padding: '0.5rem 1rem',
                        fontSize: '0.85rem'
                      }}
                      onClick={() => loadDetalles(combo.id)}
                    >
                      Ver detalles
                    </button>
                  {user?.role === 'admin' && (
                    <>
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => handleEdit(combo)}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      >
                        Editar
                      </button>
                      <button 
                        className="btn btn-danger" 
                        onClick={() => handleDelete(combo.id, combo.nombre)}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      >
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de detalles */}
      {showDetallesModal && (
        <div className="modal-overlay" onClick={() => setShowDetallesModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Productos incluidos</h3>
              <button className="modal-close" onClick={() => setShowDetallesModal(false)}>×</button>
            </div>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {detalles.map(detalle => (
                    <tr key={detalle.id}>
                      <td>{detalle.producto_nombre}</td>
                      <td>{detalle.cantidad}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div style={{ marginTop: '1.5rem', padding: '1.5rem', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #3b82f6' }}>
              <h4 style={{ margin: '0 0 1rem 0', color: '#1e40af', fontSize: '16px' }}>✨ Incluye además:</h4>
              <ul style={{ margin: '0', paddingLeft: '1.5rem', color: '#1e3a8a' }}>
                <li>Manteles para todas las mesas</li>
                <li>Decoración para las sillas de plástico</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Modal de creación/edición */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>{editingCombo ? 'Editar Combo' : 'Nuevo Combo'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Precio</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.precio}
                  onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Imagen</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImagenFile(e.target.files[0])}
                />
                {editingCombo && editingCombo.imagen && !imagenFile && (
                  <div style={{ marginTop: '10px' }}>
                    <img 
                      src={`http://localhost:8000/${editingCombo.imagen}`} 
                      alt="Preview"
                      style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'contain' }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ margin: 0 }}>Productos del Combo</label>
                  <button type="button" className="btn btn-success" onClick={agregarProducto}>
                    + Agregar Producto
                  </button>
                </div>
                
                {productosSeleccionados.map((prod, index) => (
                  <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                    <select
                      value={prod.id_producto}
                      onChange={(e) => actualizarProducto(index, 'id_producto', e.target.value)}
                      required
                      style={{ flex: 2 }}
                    >
                      <option value="">Seleccionar producto...</option>
                      {productos.map(p => (
                        <option key={p.id} value={p.id}>{p.nombre}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={prod.cantidad}
                      onChange={(e) => actualizarProducto(index, 'cantidad', e.target.value)}
                      placeholder="Cant."
                      required
                      style={{ width: '80px' }}
                    />
                    <button 
                      type="button" 
                      className="btn btn-danger"
                      onClick={() => removerProducto(index)}
                    >
                      ×
                    </button>
                  </div>
                ))}
                
                {productosSeleccionados.length === 0 && (
                  <p style={{ color: '#999', fontSize: '14px', margin: '0.5rem 0' }}>
                    No hay productos agregados. Haz clic en "Agregar Producto" para empezar.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCombo ? 'Actualizar' : 'Crear'} Combo
                </button>
              </div>
            </form>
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
                  className="btn btn-danger" 
                  onClick={async () => {
                    setShowConfirmModal(false);
                    await confirmAction.action();
                    setConfirmAction(null);
                  }}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Alerta */}
      {alert && <Alert message={alert.message} type={alert.type} onClose={() => setAlert(null)} />}
    </>
  );
}

export default Combos;
