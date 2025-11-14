import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Alert from '../components/Alert';
import api from '../api';

function Usuarios({ user, onLogout }) {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [alert, setAlert] = useState(null);
  const [editingUsuario, setEditingUsuario] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    role: 'empleado',
    activo: true
  });

  useEffect(() => {
    if (user?.role !== 'admin') {
      setAlert({ message: 'Acceso denegado', type: 'error' });
      setTimeout(() => window.location.href = '/dashboard', 2000);
      return;
    }
    loadUsuarios();
  }, [user]);

  const loadUsuarios = async () => {
    try {
      const response = await api.get('/usuarios');
      setUsuarios(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      setAlert({ message: 'Error: ' + (error.response?.data?.detail || 'Error desconocido'), type: 'error' });
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await api.put(`/usuarios/${editingUsuario.id}`, formData);
      setShowModal(false);
      setEditingUsuario(null);
      loadUsuarios();
      setAlert({ message: 'Usuario actualizado exitosamente', type: 'success' });
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      setAlert({ message: 'Error al actualizar usuario', type: 'error' });
    }
  };

  const handleEdit = (usuario) => {
    setEditingUsuario(usuario);
    setFormData({
      nombre: usuario.nombre,
      email: usuario.email,
      role: usuario.role,
      activo: usuario.activo
    });
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    if (id === user?.id) {
      setAlert({ message: 'No puedes desactivar tu propio usuario', type: 'warning' });
      return;
    }
    
    setConfirmAction({
      type: 'desactivar',
      id: id,
      message: `¿Desactivar al usuario "${nombre}"? El usuario no podrá acceder al sistema.`,
      action: async () => {
        try {
          await api.delete(`/usuarios/${id}`);
          loadUsuarios();
          setAlert({ message: 'Usuario desactivado exitosamente', type: 'success' });
        } catch (error) {
          console.error('Error al desactivar usuario:', error);
          setAlert({ message: 'Error al desactivar usuario', type: 'error' });
        }
      }
    });
    setShowConfirmModal(true);
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando usuarios...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <h2>Gestión de Usuarios</h2>
          <p style={{ color: '#7f8c8d', marginBottom: '1.5rem' }}>
            Solo administradores pueden gestionar usuarios. Para crear nuevos usuarios, usa el formulario de registro.
          </p>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Fecha Creación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(usuario => (
                  <tr key={usuario.id} style={{ opacity: usuario.activo ? 1 : 0.5 }}>
                    <td>{usuario.id}</td>
                    <td>{usuario.nombre}</td>
                    <td>{usuario.email}</td>
                    <td>
                      <span style={{ 
                        backgroundColor: usuario.role === 'admin' ? '#e74c3c' : '#3498db',
                        color: 'white',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem'
                      }}>
                        {usuario.role}
                      </span>
                    </td>
                    <td>{usuario.activo ? '✅ Activo' : '❌ Inactivo'}</td>
                    <td>{new Date(usuario.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="table-actions">
                        <button 
                          className="btn btn-primary" 
                          onClick={() => handleEdit(usuario)}
                        >
                          Editar
                        </button>
                        {usuario.id !== user?.id && (
                          <button 
                            className="btn btn-danger" 
                            onClick={() => handleDelete(usuario.id, usuario.nombre)}
                          >
                            Desactivar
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
              <h3>Editar Usuario</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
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
                <label>Rol</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <option value="empleado">Empleado</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={formData.activo}
                    onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                  />
                  Usuario activo
                </label>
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
                  className="btn btn-warning" 
                  onClick={async () => {
                    setShowConfirmModal(false);
                    await confirmAction.action();
                    setConfirmAction(null);
                  }}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  Desactivar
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

export default Usuarios;
