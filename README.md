# 🏢 Sistema Simple de Alquileres

Sistema simplificado para gestión de alquileres con React + FastAPI + MySQL

## 📁 Estructura del Proyecto

```
Proyecto-Final/
├── simple-backend/        # Backend FastAPI
│   ├── main.py           # API principal
│   ├── database.sql      # Script SQL para MySQL
│   └── requirements.txt  # Dependencias Python
│
└── simple-frontend/       # Frontend React
    ├── src/
    │   ├── pages/        # Páginas (Login, Dashboard, etc.)
    │   ├── components/   # Componentes (Navbar)
    │   └── api.js        # Cliente Axios
    └── package.json
```

## 📋 Funcionalidades Implementadas

### ✅ Autenticación
- Login con JWT
- Registro de usuarios
- Roles (admin/empleado)

### ✅ Productos (Solo Admin)
- Listar productos
- Crear nuevo producto
- Editar producto
- Eliminar producto (soft delete)

### ✅ Combos (Solo Admin)
- Listar combos
- Ver detalles de combo (productos incluidos)

### ✅ Clientes
- **Empleado**: Ver y crear clientes
- **Admin**: CRUD completo de clientes

### ✅ Alquileres/Reservas
- **Empleado**: 
  - Crear nuevo alquiler (con productos/combos)
  - Marcar como devuelto
  - Cancelar alquiler
- **Admin**: Todas las anteriores + ver historial completo

### ✅ Usuarios (Solo Admin)
- Ver todos los usuarios
- Editar roles (admin/empleado)
- Activar/desactivar usuarios
- No se pueden eliminar a sí mismos

### ✅ Historial (Solo Admin)
- Ver todos los alquileres devueltos
- Ver todos los alquileres cancelados
- Ver detalles de items por alquiler

## 🛠️ Tecnologías

**Backend:**
- FastAPI (Python)
- MySQL
- JWT para autenticación
- Bcrypt para passwords

**Frontend:**
- React 18
- Vite
- React Router
- Axios
- CSS puro (sin frameworks)


## 🐛 Solución de Problemas

### Error de conexión MySQL
- Verifica que MySQL esté corriendo
- Revisa usuario/password en `main.py`
- Asegúrate de haber ejecutado `database.sql`

### CORS Error
- Verifica que el backend esté en puerto 8000
- Verifica que el frontend esté en puerto 5173

### Error al instalar dependencias Python
```powershell
pip install --upgrade pip
pip install -r requirements.txt
```

## 📞 Soporte

Para dudas o problemas, revisa:
1. Que MySQL esté corriendo
2. Que las credenciales en `main.py` sean correctas
3. Que ambos servidores estén corriendo (backend:8000, frontend:5173)
