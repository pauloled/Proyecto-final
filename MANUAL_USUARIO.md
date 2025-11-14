# 📚 Manual de Usuario - Sistema de Alquileres

## 🏢 Introducción

Sistema web para gestionar alquileres de productos con control de inventarios, clientes, reservas y análisis del negocio.

**Funcionalidades:**
- Gestión de productos y stock
- Control de clientes y alquileres
- Roles diferenciados (Admin/Empleado)
- Análisis inteligente y reportes
- Alertas automáticas

---

## 🔐 Acceso al Sistema

**URL:** `http://localhost:5173`

### Login
1. Ingresar email y contraseña
2. Hacer clic en "Ingresar"

**Credenciales por defecto del Administrador:**
- Email: `admin@alquileres.com`
- Contraseña: `admin123`

**Empleados:** Deben usar las credenciales proporcionadas por el administrador.

### Registro
1. Hacer clic en "Regístrate"
2. Completar: Nombre, Email, Contraseña
3. Hacer clic en "Registrar"

### 📸 **Capturas:** Pantalla login, formulario registro

---

## 🔴 Administrador - Acceso Completo

### Dashboard
El dashboard muestra:
- **Información del usuario** (nombre, role, email)
- **Panel de Análisis IA** - Resumen automático del negocio con insights y recomendaciones
- **Alertas de Stock** - Productos con stock bajo/sin stock
- **Panel de Gestión** - Acceso a todos los módulos

### Gestión de Productos
- **Ver productos:** Lista con imagen, nombre, descripción, precio, stock
- **Agregar:** Formulario para crear nuevo producto
- **Editar:** Modificar información del producto
- **Eliminar:** Soft delete (marca como eliminado)

Estados de stock: 🟢 Normal (+5), 🟡 Bajo (1-5), 🔴 Sin stock (0)

### Gestión de Clientes
- **Ver clientes:** Lista con datos completos y historial
- **Agregar:** Crear nuevo cliente (nombre, email, teléfono, dirección)
- **Editar:** Modificar información
- **Buscar:** Por nombre, email o teléfono
- **Ver historial:** Alquileres anteriores del cliente

### Gestión de Alquileres
**Estados:** Reserva → Confirmado → Devuelto/Cancelado

**Crear reserva:**
1. Seleccionar cliente
2. Elegir productos y cantidades
3. Configurar fechas
4. Confirmar reserva

**Gestionar alquileres:**
- **Confirmar:** Entregar productos (reduce stock)
- **Devolver:** Recibir productos (restaura stock)
- **Cancelar:** Cancelar reserva

### Historial
- Ver **todos** los alquileres completados (devueltos/cancelados)
- Filtros por estado, fechas y cliente
- Ver detalles completos con timeline

### Reportes
- **Productos más alquilados** con gráficos
- **Análisis de ingresos** por período
- **Análisis de clientes** (frecuentes, nuevos, valor promedio)
- **Reporte de inventario** y demanda
- **Exportar** en PDF, Excel, CSV

### Gestión de Usuarios
- **Ver usuarios:** Lista con roles y estados
- **Crear usuario:** Nuevo admin/empleado
- **Editar:** Cambiar información y roles
- **Activar/Desactivar:** Controlar acceso

### Análisis Inteligente
- **IA automática** que analiza el negocio
- **Insights** sobre rendimiento y tendencias
- **Recomendaciones** de gestión
- **Actualización** manual o automática (24h)

### 📸 **Capturas Clave:**
- Dashboard admin completo
- Panel de análisis IA
- Formulario nueva reserva
- Lista de productos con alertas
- Página de reportes
- Gestión de usuarios

---

## 🟡 Empleado - Acceso Operacional

### Dashboard Empleado
- **Información del usuario** (sin análisis IA)
- **Alertas de stock** operacionales
- **Panel de gestión** limitado (sin reportes, sin usuarios)

### Funciones Disponibles
- ✅ **Ver productos** (solo lectura)
- ✅ **Gestión básica de clientes** (crear, editar)
- ✅ **Gestión completa de alquileres** (crear, confirmar, devolver, cancelar)
- ✅ **Ver historial** de sus operaciones

### Restricciones
- ❌ No puede editar/eliminar productos
- ❌ No accede a reportes
- ❌ No gestiona usuarios
- ❌ No ve análisis IA

### 📸 **Capturas Clave:**
- Dashboard empleado (comparar con admin)
- Navegación limitada sin reportes

---

## 🚨 Alertas y Problemas Comunes

### Alertas del Sistema
- **Stock bajo/sin stock** en productos
- **Reservas pendientes** de confirmación
- **Alquileres vencidos**

### Problemas Frecuentes
- **No puedo login:** Verificar credenciales y estado del usuario
- **No veo funciones:** Verificar rol de usuario
- **Error en reserva:** Verificar stock disponible y datos del cliente
- **Stock no actualiza:** Completar proceso de confirmación/devolución

---

*Manual v2.0 - Noviembre 2025*