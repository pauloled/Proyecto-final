import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Alert from '../components/Alert';
import api from '../api';

function Productos({ user, onLogout }) {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [alert, setAlert] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    stock: '',
    categoria: ''
  });
  const [imagenFile, setImagenFile] = useState(null);

  useEffect(() => {
    loadProductos();
  }, []);

  useEffect(() => {
    loadProductos();
  }, [busqueda]);

  const loadProductos = async () => {
    try {
      const params = new URLSearchParams();
      if (busqueda) params.append('buscar', busqueda);
      
      const response = await api.get(`/productos${params.toString() ? `?${params.toString()}` : ''}`);
      setProductos(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('nombre', formData.nombre);
      formDataToSend.append('descripcion', formData.descripcion);
      formDataToSend.append('precio', formData.precio);
      formDataToSend.append('stock', formData.stock);
      formDataToSend.append('categoria', formData.categoria);
      
      if (imagenFile) {
        formDataToSend.append('imagen', imagenFile);
      }
      
      if (editingProduct) {
        await api.put(`/productos/${editingProduct.id}`, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await api.post('/productos', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      
      setShowModal(false);
      setEditingProduct(null);
      setFormData({ nombre: '', descripcion: '', precio: '', stock: '', categoria: '' });
      setImagenFile(null);
      loadProductos();
      setAlert({ message: editingProduct ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente', type: 'success' });
    } catch (error) {
      console.error('Error al guardar producto:', error);
      setAlert({ message: 'Error al guardar producto', type: 'error' });
    }
  };

  const handleEdit = (producto) => {
    setEditingProduct(producto);
    setFormData({
      nombre: producto.nombre,
      descripcion: producto.descripcion || '',
      precio: producto.precio,
      stock: producto.stock,
      categoria: producto.categoria || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    setConfirmAction({
      type: 'eliminar',
      id: id,
      message: `¿Estás seguro de eliminar el producto "${nombre}"? Esta acción no se puede deshacer.`,
      action: async () => {
        try {
          await api.delete(`/productos/${id}`);
          loadProductos();
          setAlert({ message: 'Producto eliminado exitosamente', type: 'success' });
        } catch (error) {
          console.error('Error al eliminar producto:', error);
          setAlert({ message: 'Error al eliminar producto', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData({ nombre: '', descripcion: '', precio: '', stock: '', categoria: '' });
    setImagenFile(null);
    setShowModal(true);
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando productos...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2>Productos</h2>
            {user?.role === 'admin' && (
              <button className="btn btn-success" onClick={openCreateModal}>
                + Nuevo Producto
              </button>
            )}
          </div>

          {/* Barra de búsqueda */}
          <div style={{ marginBottom: '1.5rem' }}>
            <input
              type="text"
              placeholder="Buscar productos por nombre o descripción..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '14px'
              }}
            />
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Imagen</th>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Categoría</th>
                  {user?.role === 'admin' && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {productos.map(producto => (
                  <tr key={producto.id}>
                    <td>
                      {producto.imagen ? (
                        <img 
                          src={`http://localhost:8000/${producto.imagen}`} 
                          alt={producto.nombre}
                          style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px' }}
                        />
                      ) : (
                        <div style={{ width: '60px', height: '60px', background: '#eee', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#999' }}>
                          Sin img
                        </div>
                      )}
                    </td>
                    <td>{producto.id}</td>
                    <td>{producto.nombre}</td>
                    <td>{producto.descripcion}</td>
                    <td>${producto.precio}</td>
                    <td>{producto.stock}</td>
                    <td>{producto.categoria}</td>
                    {user?.role === 'admin' && (
                      <td>
                        <div className="table-actions">
                          <button 
                            className="btn btn-primary" 
                            onClick={() => handleEdit(producto)}
                          >
                            Editar
                          </button>
                          <button 
                            className="btn btn-danger" 
                            onClick={() => handleDelete(producto.id, producto.nombre)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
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
                {editingProduct && editingProduct.imagen && !imagenFile && (
                  <div style={{ marginTop: '10px' }}>
                    <img 
                      src={`http://localhost:8000/${editingProduct.imagen}`} 
                      alt="Preview"
                      style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'contain' }}
                    />
                  </div>
                )}
                {imagenFile && (
                  <div style={{ marginTop: '10px', color: '#666' }}>
                    Archivo seleccionado: {imagenFile.name}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Stock</label>
                <input
                  type="number"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Categoría</label>
                <input
                  type="text"
                  value={formData.categoria}
                  onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-success">
                  Guardar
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

export default Productos;
