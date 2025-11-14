import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api';

function Reportes({ user, onLogout }) {
  const [resumen, setResumen] = useState(null);
  const [productosTop, setProductosTop] = useState([]);
  const [combosTop, setCombosTop] = useState([]);
  const [clientesFrecuentes, setClientesFrecuentes] = useState([]);
  const [estadosReservas, setEstadosReservas] = useState([]);
  const [reporteMensual, setReporteMensual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtroMes, setFiltroMes] = useState(new Date().getMonth() + 1);
  const [filtroAño, setFiltroAño] = useState(new Date().getFullYear());
  const [mostrarFiltrado, setMostrarFiltrado] = useState(true);

  useEffect(() => {
    loadReportes();
    loadReporteMensual();
  }, []);

  useEffect(() => {
    if (mostrarFiltrado) {
      loadReporteMensual();
    }
  }, [filtroMes, filtroAño, mostrarFiltrado]);

  const loadReportes = async () => {
    try {
      const [resResumen, resProductos, resCombos, resClientes, resEstados] = await Promise.all([
        api.get('/reportes/resumen'),
        api.get('/reportes/productos-mas-alquilados'),
        api.get('/reportes/combos-mas-alquilados'),
        api.get('/reportes/clientes-frecuentes'),
        api.get('/reportes/reservas-por-estado')
      ]);

      setResumen(resResumen.data);
      setProductosTop(resProductos.data);
      setCombosTop(resCombos.data);
      setClientesFrecuentes(resClientes.data);
      setEstadosReservas(resEstados.data);
      setLoading(false);
    } catch (error) {
      console.error('Error al cargar reportes:', error);
      setLoading(false);
    }
  };

  const loadReporteMensual = async () => {
    try {
      const response = await api.get(`/reportes/por-mes?ano=${filtroAño}&mes=${filtroMes}`);
      setReporteMensual(response.data);
    } catch (error) {
      console.error('Error al cargar reporte mensual:', error);
    }
  };

  const getMesNombre = (mes) => {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return meses[mes - 1];
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={onLogout} />
        <div className="loading">Cargando reportes...</div>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="container">
        <div className="card">
          <h2>📊 Reportes y Estadísticas</h2>
        </div>

        {/* Filtro por Mes */}
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #8b5cf6 100%)',
          color: 'white'
        }}>
          <h3 style={{ margin: '0 0 20px 0', color: 'white' }}>📅 Filtrar por Mes</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '1rem', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'white', fontWeight: '600' }}>Mes:</label>
              <select
                value={filtroMes}
                onChange={(e) => setFiltroMes(parseInt(e.target.value))}
                disabled={!mostrarFiltrado}
                style={{
                  padding: '0.5rem',
                  borderRadius: '5px',
                  border: 'none',
                  background: mostrarFiltrado ? 'white' : '#f0f0f0',
                  color: '#333'
                }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {getMesNombre(i + 1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'white', fontWeight: '600' }}>Año:</label>
              <input
                type="number"
                value={filtroAño}
                onChange={(e) => setFiltroAño(parseInt(e.target.value))}
                disabled={!mostrarFiltrado}
                min="2020"
                max="2030"
                style={{
                  padding: '0.5rem',
                  borderRadius: '5px',
                  border: 'none',
                  background: mostrarFiltrado ? 'white' : '#f0f0f0',
                  color: '#333'
                }}
              />
            </div>
            <button
              onClick={loadReporteMensual}
              disabled={!mostrarFiltrado}
              style={{
                padding: '0.6rem 1.5rem',
                background: mostrarFiltrado ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '5px',
                color: 'white',
                cursor: mostrarFiltrado ? 'pointer' : 'not-allowed',
                fontWeight: '600'
              }}
            >
              🔄 Actualizar
            </button>
            <button
              onClick={() => setMostrarFiltrado(!mostrarFiltrado)}
              style={{
                padding: '0.6rem 1.5rem',
                background: mostrarFiltrado ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '5px',
                color: 'white',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {mostrarFiltrado ? '📊 Mostrar Todo' : '📅 Filtrar'}
            </button>
          </div>
        </div>

        {/* Reporte Mensual */}
        {mostrarFiltrado && reporteMensual && (
          <div className="card">
            <h3>📊 Reporte de {getMesNombre(reporteMensual.mes)} {reporteMensual.año}</h3>
            
            {/* Estadísticas del mes */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                color: 'white',
                padding: '1.5rem',
                borderRadius: '10px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏢</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  {reporteMensual.estadisticas?.total_alquileres || 0}
                </div>
                <div>Total Alquileres</div>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: 'white',
                padding: '1.5rem',
                borderRadius: '10px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💰</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  ${(reporteMensual.estadisticas?.ganancia_total || 0).toLocaleString()}
                </div>
                <div>Ganancia Total</div>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                color: 'white',
                padding: '1.5rem',
                borderRadius: '10px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  {reporteMensual.estadisticas?.devueltos || 0}
                </div>
                <div>Completados</div>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                color: 'white',
                padding: '1.5rem',
                borderRadius: '10px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  {(reporteMensual.estadisticas?.pendientes || 0) + (reporteMensual.estadisticas?.confirmadas || 0)}
                </div>
                <div>Activos</div>
              </div>
            </div>

            {/* Top productos del mes */}
            {reporteMensual.productos_top && reporteMensual.productos_top.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h4>🏆 Productos Más Alquilados del Mes</h4>
                <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                  {reporteMensual.productos_top.map((producto, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '0.5rem 0',
                      borderBottom: index < reporteMensual.productos_top.length - 1 ? '1px solid #dee2e6' : 'none'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.5rem' }}>
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅'}
                        </span>
                        <strong>{producto.nombre}</strong>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div>{producto.cantidad_alquilada} alquileres</div>
                        <div style={{ color: '#28a745', fontWeight: 'bold' }}>
                          ${(producto.ingresos || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top clientes del mes */}
            {reporteMensual.clientes_top && reporteMensual.clientes_top.length > 0 && (
              <div>
                <h4>👑 Mejores Clientes del Mes</h4>
                <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                  {reporteMensual.clientes_top.map((cliente, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '0.5rem 0',
                      borderBottom: index < reporteMensual.clientes_top.length - 1 ? '1px solid #dee2e6' : 'none'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.5rem' }}>
                          {index === 0 ? '👑' : index === 1 ? '⭐' : index === 2 ? '🌟' : '💎'}
                        </span>
                        <strong>{cliente.nombre}</strong>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div>{cliente.reservas} reservas</div>
                        <div style={{ color: '#28a745', fontWeight: 'bold' }}>
                          ${(cliente.total_gastado || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Resumen general - Solo cuando NO está filtrado */}
        {!mostrarFiltrado && resumen && (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)', color: 'white' }}>
              <h3 style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>{resumen.reservas_activas}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Reservas Activas</p>
            </div>
            
            <div className="card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', color: 'white' }}>
              <h3 style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>{resumen.reservas_finalizadas}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Reservas Finalizadas</p>
            </div>
            
            <div className="card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', color: 'white' }}>
              <h3 style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>{resumen.total_clientes}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Total Clientes</p>
            </div>
            
            <div className="card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white' }}>
              <h3 style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>{resumen.total_productos}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Total Productos</p>
            </div>
          </div>
        )}

        {/* Reportes generales - Solo cuando NO está filtrado */}
        {!mostrarFiltrado && (
        <>
        {/* Reservas por estado */}
        <div className="card">
          <h3>📈 Reservas por Estado</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Cantidad</th>
                  <th>Monto Total</th>
                </tr>
              </thead>
              <tbody>
                {estadosReservas.map((estado, index) => (
                  <tr key={index}>
                    <td>
                      <span style={{ 
                        padding: '4px 8px', 
                        borderRadius: '4px', 
                        fontSize: '12px',
                        background: estado.estado === 'pendiente' ? '#fef3c7' : 
                                   estado.estado === 'confirmada' ? '#dbeafe' : 
                                   estado.estado === 'devuelto' ? '#d1fae5' : 
                                   estado.estado === 'cancelada' ? '#fee2e2' : '#f3f4f6',
                        color: estado.estado === 'pendiente' ? '#92400e' : 
                               estado.estado === 'confirmada' ? '#1e40af' : 
                               estado.estado === 'devuelto' ? '#065f46' : 
                               estado.estado === 'cancelada' ? '#991b1b' : '#374151'
                      }}>
                        {estado.estado.toUpperCase()}
                      </span>
                    </td>
                    <td>{estado.cantidad}</td>
                    <td>${estado.monto_total?.toFixed(2) || '0.00'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          {/* Productos más alquilados */}
          <div className="card">
            <h3>🏆 Top 10 Productos Más Alquilados</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Veces Alquilado</th>
                    <th>Reservas</th>
                  </tr>
                </thead>
                <tbody>
                  {productosTop.map((producto, index) => (
                    <tr key={producto.id}>
                      <td>
                        <strong style={{ 
                          color: index === 0 ? '#f59e0b' : index === 1 ? '#9ca3af' : index === 2 ? '#cd7f32' : '#6b7280',
                          fontSize: '1.2rem'
                        }}>
                          {index + 1}
                        </strong>
                      </td>
                      <td>{producto.nombre}</td>
                      <td>{producto.categoria}</td>
                      <td><strong>{producto.veces_alquilado}</strong></td>
                      <td>{producto.num_reservas}</td>
                    </tr>
                  ))}
                  {productosTop.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', color: '#999' }}>
                        No hay datos disponibles
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Combos más alquilados */}
          <div className="card">
            <h3>🎁 Top 10 Combos Más Alquilados</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Combo</th>
                    <th>Veces Alquilado</th>
                    <th>Reservas</th>
                  </tr>
                </thead>
                <tbody>
                  {combosTop.map((combo, index) => (
                    <tr key={combo.id}>
                      <td>
                        <strong style={{ 
                          color: index === 0 ? '#f59e0b' : index === 1 ? '#9ca3af' : index === 2 ? '#cd7f32' : '#6b7280',
                          fontSize: '1.2rem'
                        }}>
                          {index + 1}
                        </strong>
                      </td>
                      <td>{combo.nombre}</td>
                      <td><strong>{combo.veces_alquilado}</strong></td>
                      <td>{combo.num_reservas}</td>
                    </tr>
                  ))}
                  {combosTop.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', color: '#999' }}>
                        No hay datos disponibles
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Clientes más frecuentes */}
        <div className="card">
          <h3>⭐ Top 10 Clientes Más Frecuentes</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Cliente</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Reservas</th>
                  <th>Total Gastado</th>
                </tr>
              </thead>
              <tbody>
                {clientesFrecuentes.map((cliente, index) => (
                  <tr key={cliente.id}>
                    <td>
                      <strong style={{ 
                        color: index === 0 ? '#f59e0b' : index === 1 ? '#9ca3af' : index === 2 ? '#cd7f32' : '#6b7280',
                        fontSize: '1.2rem'
                      }}>
                        {index + 1}
                      </strong>
                    </td>
                    <td><strong>{cliente.nombre}</strong></td>
                    <td>{cliente.email}</td>
                    <td>{cliente.telefono}</td>
                    <td><strong>{cliente.num_reservas}</strong></td>
                    <td>${cliente.total_gastado?.toFixed(2) || '0.00'}</td>
                  </tr>
                ))}
                {clientesFrecuentes.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: '#999' }}>
                      No hay datos disponibles
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}
      </div>
    </>
  );
}

export default Reportes;
