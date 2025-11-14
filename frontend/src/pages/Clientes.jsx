import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Alert from '../components/Alert';
import api from '../api';

function Clientes({ user, onLogout }) {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [alert, setAlert] = useState(null);
  const [editingCliente, setEditingCliente] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    direccion: ''
  });

  useEffect(() => {
    loadClientes();
  }, []);

  const loadClientes = async () => {
    try {
      const response = await api.get('/clientes');
      setClientes(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingCliente) {
        await api.put(`/clientes/${editingCliente.id}`, formData);
      } else {
        await api.post('/clientes', formData);
      }
      
      setShowModal(false);
      setEditingCliente(null);
      setFormData({ nombre: '', email: '', telefono: '', direccion: '' });
      loadClientes();
      setAlert({ message: editingCliente ? 'Cliente actualizado exitosamente' : 'Cliente creado exitosamente', type: 'success' });
    } catch (error) {
      console.error('Error al guardar cliente:', error);
      setAlert({ message: 'Error al guardar cliente', type: 'error' });
    }
  };

  const handleEdit = (cliente) => {
    setEditingCliente(cliente);
    setFormData({
      nombre: cliente.nombre,
      email: cliente.email || '',
      telefono: cliente.telefono || '',
      direccion: cliente.direccion || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    if (user?.role !== 'admin') {
      setAlert({ message: 'Solo los administradores pueden eliminar clientes', type: 'warning' });
      return;
    }
    
    setConfirmAction({
      type: 'eliminar',
      id: id,
      message: `¿Estás seguro de eliminar el cliente "${nombre}"? Esta acción no se puede deshacer.`,
      action: async () => {
        try {
          await api.delete(`/clientes/${id}`);
          loadClientes();
          setAlert({ message: 'Cliente eliminado exitosamente', type: 'success' });
        } catch (error) {
          console.error('Error al eliminar cliente:', error);
          setAlert({ message: 'Error al eliminar cliente', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  const openCreateModal = () => {
    setEditingCliente(null);
    setFormData({ nombre: '', email: '', telefono: '', direccion: '' });
    setShowModal(true);
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando clientes...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2>Clientes</h2>
            <button className="btn btn-success" onClick={openCreateModal}>
              + Nuevo Cliente
            </button>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map(cliente => (
                  <tr key={cliente.id}>
                    <td>{cliente.id}</td>
                    <td>{cliente.nombre}</td>
                    <td>{cliente.email || '-'}</td>
                    <td>{cliente.telefono || '-'}</td>
                    <td>{cliente.direccion || '-'}</td>
                    <td>
                      <div className="table-actions">
                        <button 
                          className="btn btn-primary" 
                          onClick={() => handleEdit(cliente)}
                        >
                          Editar
                        </button>
                        {user?.role === 'admin' && (
                          <button 
                            className="btn btn-danger" 
                            onClick={() => handleDelete(cliente.id, cliente.nombre)}
                          >
                            Eliminar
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

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre *</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Teléfono</label>
                <input
                  type="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Dirección</label>
                <textarea
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  rows="3"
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

export default Clientes;
