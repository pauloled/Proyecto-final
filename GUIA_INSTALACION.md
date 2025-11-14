# 📖 Guía de Instalación y Ejecución - Sistema de Alquileres

## 📋 Tabla de Contenido

1. [Requisitos Previos](#-requisitos-previos)
2. [Método 1: Instalación Automática](#-método-1-instalación-automática-recomendado)
3. [Método 2: Instalación Manual](#-método-2-instalación-manual)
4. [Configuración de Base de Datos](#-configuración-de-base-de-datos)
5. [Ejecución del Sistema](#-ejecución-del-sistema)
6. [Capturas de Pantalla](#-capturas-de-pantalla)
7. [Solución de Problemas](#-solución-de-problemas)

---

## 🔧 Requisitos Previos

Antes de instalar el sistema, asegúrate de tener instalado:

1. **Python 3.8 o superior** - [Descargar aquí](https://python.org/downloads)
2. **Node.js 16 o superior** - [Descargar aquí](https://nodejs.org/downloads)
3. **MySQL 8.0 o superior** - [Descargar aquí](https://dev.mysql.com/downloads/mysql)
4. **MySQL Workbench** (opcional pero recomendado)

### 📸 Capturas Necesarias:
- [ ] **Instalación de Python** - Proceso de descarga e instalación
- [ ] **Instalación de Node.js** - Proceso de descarga e instalación  
- [ ] **Instalación de MySQL** - Proceso de descarga e instalación
- [ ] **Verificación en terminal**: `python --version` y `node --version`

---

## 🚀 Método 1: Instalación Automática (Recomendado)

### Paso 1: Descargar el Proyecto
```bash
git clone https://github.com/pauloled/Proyecto-Final.git
cd Proyecto-Final
```

### Paso 2: Ejecutar Instalador Automático
1. **Doble clic** en el archivo `instalar.bat`
2. **Esperar** a que termine la instalación
3. **Seguir las instrucciones** en pantalla

### 📸 Capturas del Proceso Automático:
- [ ] **Vista de archivos** mostrando `instalar.bat` e `iniciar.bat`
- [ ] **Ejecución de instalar.bat** - Ventana de comando mostrando:
  - Verificación de Python ✅
  - Verificación de Node.js ✅
  - Instalación de dependencias backend
  - Instalación de dependencias frontend
  - Mensaje "INSTALACIÓN COMPLETA"
- [ ] **Mensaje final** con instrucciones de configuración MySQL

### Paso 3: Configurar Base de Datos
Ver sección [Configuración de Base de Datos](#-configuración-de-base-de-datos)

### Paso 4: Ejecutar Sistema Automáticamente
1. **Doble clic** en el archivo `iniciar.bat`
2. **Esperar** a que se abra el navegador automáticamente
3. **Ingresar** con las credenciales por defecto

### 📸 Capturas de Ejecución Automática:
- [ ] **Ejecución de iniciar.bat** - Ventana mostrando:
  - "Verificando que MySQL esté corriendo..."
  - "Iniciando backend..."
  - "Iniciando frontend..."
  - "SISTEMA INICIADO"
- [ ] **Navegador abriéndose** automáticamente en `http://localhost:5173`
- [ ] **Pantalla de login** del sistema

---

## ⚙️ Método 2: Instalación Manual

### Paso 1: Clonar Repositorio
```bash
git clone https://github.com/pauloled/Proyecto-Final.git
cd Proyecto-Final
```

### Paso 2: Configurar Backend
```bash
cd backend

# Instalar dependencias
pip install fastapi uvicorn mysql-connector-python python-multipart python-jose[cryptography] passlib[bcrypt] PyJWT
```

### Paso 3: Configurar Frontend
```bash
cd ../frontend

# Instalar dependencias
npm install
```

### 📸 Capturas de Instalación Manual:
- [ ] **Terminal con git clone** - Descarga del repositorio
- [ ] **Terminal backend** - Instalación con pip install
- [ ] **Terminal frontend** - Instalación con npm install
- [ ] **VS Code** mostrando la estructura del proyecto

---

## 🗄️ Configuración de Base de Datos

### Paso 1: Crear Base de Datos
1. Abrir **MySQL Workbench**
2. Conectar a tu servidor MySQL
3. Ejecutar el archivo `backend/database.sql`

```sql
-- O desde terminal:
mysql -u root -p < backend/database.sql
```

### Paso 2: Configurar Credenciales
Editar el archivo `backend/main.py` líneas 22-27:

```python
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'TU_PASSWORD_MYSQL',  # ⚠️ CAMBIAR AQUÍ
    'database': 'alquileres'
}
```

### 📸 Capturas de Base de Datos:
- [ ] **MySQL Workbench** abierto y conectado
- [ ] **Archivo database.sql** abierto en Workbench
- [ ] **Ejecución exitosa** del script SQL
- [ ] **Base de datos "alquileres"** creada con tablas
- [ ] **VS Code** mostrando la edición de credenciales en main.py

---

## ▶️ Ejecución del Sistema

### Método Automático (Recomendado):
1. **Doble clic** en `iniciar.bat`
2. **Esperar** apertura automática del navegador

### Método Manual:

#### Terminal 1 - Backend:
```bash
cd backend
python main.py
```

#### Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

### 📸 Capturas de Ejecución:
- [ ] **Dos terminales** ejecutando backend y frontend
- [ ] **Backend corriendo** en puerto 8000 - mensaje FastAPI
- [ ] **Frontend corriendo** en puerto 5173/5174 - mensaje Vite
- [ ] **Navegador abierto** en la aplicación

---

## 🖥️ Capturas de Pantalla

### 1. Pantalla de Login
- [ ] **Página de login** completa
- [ ] **Campos de email y password** visible
- [ ] **Botón "Ingresar"** y **link "Regístrate"**

### 2. Dashboard Administrador
- [ ] **Header** con información del usuario (role: admin)
- [ ] **Panel de Análisis IA** visible
- [ ] **Alertas de stock bajo** (si hay productos con stock bajo)
- [ ] **Panel de gestión** con todos los módulos

### 3. Dashboard Empleado
- [ ] **Header** con información del usuario (role: empleado)
- [ ] **SIN Panel de Análisis IA** 
- [ ] **Panel de gestión** sin módulo de reportes

### 4. Módulos Principales

#### Productos:
- [ ] **Lista de productos** con información completa
- [ ] **Formulario agregar producto**
- [ ] **Formulario editar producto**

#### Clientes:
- [ ] **Lista de clientes**
- [ ] **Formulario agregar cliente**

#### Reservas:
- [ ] **Crear nueva reserva** - selector de cliente y productos
- [ ] **Lista de reservas activas**
- [ ] **Confirmar alquiler**
- [ ] **Devolver productos**
- [ ] **Cancelar reserva**

#### Historial:
- [ ] **Lista de historial** con filtros
- [ ] **Detalles de un alquiler finalizado**

#### Reportes (Solo Admin):
- [ ] **Página de reportes** con estadísticas

#### Usuarios (Solo Admin):
- [ ] **Lista de usuarios del sistema**
- [ ] **Editar rol de usuario**

### 5. Navegación
- [ ] **Navbar completo** (admin) - con enlace a Reportes
- [ ] **Navbar limitado** (empleado) - sin enlace a Reportes
- [ ] **Menu responsive** en móvil

### 6. Alertas y Notificaciones
- [ ] **Alert personalizado** (no browser alert)
- [ ] **Mensaje de éxito** tras una acción
- [ ] **Mensaje de error** 

---

## 🚨 Solución de Problemas

### Error: "Puerto 8000 en uso"
```bash
# Encontrar proceso:
netstat -ano | findstr :8000

# Matar proceso:
taskkill /pid NUMERO_PID /f
```

### Error: "Error de conexión MySQL"
1. Verificar que MySQL esté corriendo
2. Revisar credenciales en `main.py`
3. Confirmar que `database.sql` se ejecutó correctamente

### Error: "CORS"
- Backend debe estar en puerto 8000
- Frontend debe estar en puerto 5173/5174

### 📸 Capturas de Solución de Problemas:
- [ ] **Terminal mostrando error** de puerto ocupado
- [ ] **Comando netstat** encontrando el proceso
- [ ] **Comando taskkill** matando el proceso
- [ ] **MySQL Workbench** mostrando conexión exitosa

---

## 👤 Usuarios por Defecto

**Administrador:**
- Email: `admin@alquileres.com`
- Password: `admin123`

**Crear Empleado:**
1. Login como admin
2. Ir a "Usuarios"
3. Crear nuevo usuario con rol "empleado"

### 📸 Capturas de Usuarios:
- [ ] **Login exitoso** con admin
- [ ] **Crear nuevo empleado** desde panel de usuarios
- [ ] **Comparación lado a lado** dashboard admin vs empleado

---

## 📁 Estructura Final del Proyecto

```
proyecto-final/
├── instalar.bat          # Instalador automático
├── iniciar.bat          # Iniciador automático  
├── README.md            # Documentación principal
├── GUIA_INSTALACION.md  # Esta guía
├── backend/
│   ├── main.py         # API FastAPI
│   ├── database.sql    # Script de base de datos
│   └── ...
└── frontend/
    ├── src/
    └── package.json
```

## ✅ Checklist de Instalación Completa

- [ ] Requisitos previos instalados
- [ ] Proyecto descargado
- [ ] Dependencias instaladas (automático o manual)
- [ ] Base de datos configurada
- [ ] Credenciales MySQL actualizadas
- [ ] Sistema ejecutándose correctamente
- [ ] Login exitoso en la aplicación
- [ ] Todas las funcionalidades probadas

---

## 📞 Soporte

Si tienes problemas:

1. **Verificar requisitos** previos instalados
2. **Revisar logs** en las terminales del backend/frontend
3. **Confirmar MySQL** esté corriendo y configurado
4. **Revisar puertos** 8000 (backend) y 5173/5174 (frontend)

**Para más ayuda:** Revisar la consola del navegador (F12) para errores JavaScript.