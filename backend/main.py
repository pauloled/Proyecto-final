from fastapi import FastAPI, HTTPException, Depends, Header, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import mysql.connector
from mysql.connector import Error
import bcrypt
import jwt
from datetime import datetime, timedelta
import os
import shutil
from typing import Optional

app = FastAPI()

# Crear directorio de imágenes si no existe
IMAGENES_DIR = "imagenes"
if not os.path.exists(IMAGENES_DIR):
    os.makedirs(IMAGENES_DIR)

# Servir archivos estáticos
app.mount("/imagenes", StaticFiles(directory=IMAGENES_DIR), name="imagenes")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuración de la base de datos
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Cambiar por tu password de MySQL
    'database': 'alquileres'
}

SECRET_KEY = "tu-clave-secreta-cambiar-en-produccion"

# Modelos Pydantic
class UsuarioLogin(BaseModel):
    email: str
    password: str

class UsuarioRegistro(BaseModel):
    nombre: str
    email: str
    password: str

class ProductoCreate(BaseModel):
    nombre: str
    descripcion: str
    precio: float
    stock: int
    categoria: str

class ComboCreate(BaseModel):
    nombre: str
    descripcion: str
    precio: float

class ComboDetalleItem(BaseModel):
    id_producto: int
    cantidad: int

class ClienteCreate(BaseModel):
    nombre: str
    email: str = None
    telefono: str = None
    direccion: str = None

class ReservaItem(BaseModel):
    tipo: str  # "producto" o "combo"
    id_item: int
    cantidad: int

class ReservaCreate(BaseModel):
    id_cliente: int
    fecha_inicio: str
    fecha_fin: str
    items: list  # [{"tipo": "producto/combo", "id_item": 1, "cantidad": 2}]
    notas: str = None

class UsuarioUpdate(BaseModel):
    nombre: str = None
    email: str = None
    role: str = None
    activo: bool = None

# Funciones auxiliares
def get_db():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Error de conexión: {str(e)}")

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: int, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.utcnow() + timedelta(hours=24)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def verify_token(token: str):
    try:
        print(f"DEBUG verify_token: Decodificando token con SECRET_KEY")
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        print(f"DEBUG verify_token: Token decodificado exitosamente: {payload}")
        return payload
    except jwt.ExpiredSignatureError as e:
        print(f"DEBUG verify_token: Token expirado: {e}")
        return None
    except jwt.InvalidTokenError as e:
        print(f"DEBUG verify_token: Token inválido: {e}")
        return None
    except Exception as e:
        print(f"DEBUG verify_token: Error inesperado: {type(e).__name__}: {e}")
        return None

def require_admin(authorization: str = None):
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="No autenticado")
    
    token = authorization.split(' ')[1]
    payload = verify_token(token)
    
    if not payload or payload.get('role') != 'admin':
        raise HTTPException(status_code=403, detail="Acceso denegado. Solo administradores")
    
    return payload

# Rutas de autenticación
@app.post("/api/auth/register")
def register(usuario: UsuarioRegistro):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Verificar si el email ya existe
    cursor.execute("SELECT id FROM usuarios WHERE email = %s", (usuario.email,))
    if cursor.fetchone():
        cursor.close()
        conn.close()
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    # Crear usuario
    hashed_pw = hash_password(usuario.password)
    cursor.execute(
        "INSERT INTO usuarios (nombre, email, password, role) VALUES (%s, %s, %s, 'empleado')",
        (usuario.nombre, usuario.email, hashed_pw)
    )
    conn.commit()
    user_id = cursor.lastrowid
    cursor.close()
    conn.close()
    
    return {"mensaje": "Usuario registrado exitosamente", "user_id": user_id}

@app.post("/api/auth/login")
def login(usuario: UsuarioLogin):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT * FROM usuarios WHERE email = %s", (usuario.email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()
    
    if not user or not verify_password(usuario.password, user['password']):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    
    token = create_token(user['id'], user['email'], user['role'])
    
    return {
        "token": token,
        "usuario": {
            "id": user['id'],
            "nombre": user['nombre'],
            "email": user['email'],
            "role": user['role']
        }
    }

# Rutas de productos
@app.get("/api/productos")
def get_productos(buscar: Optional[str] = None):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Query base
    query = "SELECT * FROM productos WHERE activo = 1"
    params = []
    
    # Filtrar por búsqueda
    if buscar:
        query += " AND (nombre LIKE %s OR descripcion LIKE %s)"
        search_term = f"%{buscar}%"
        params.extend([search_term, search_term])
    
    query += " ORDER BY nombre"
    
    cursor.execute(query, params)
    productos = cursor.fetchall()
    cursor.close()
    conn.close()
    return productos

@app.post("/api/productos/verificar-stock")
def verificar_stock(items: list[ReservaItem]):
    """Verifica si hay stock suficiente para los items solicitados"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        productos_necesarios = {}  # {id_producto: cantidad_total}
        
        for item in items:
            if item.tipo == 'producto':
                productos_necesarios[item.id_item] = productos_necesarios.get(item.id_item, 0) + item.cantidad
            else:
                # Combo - obtener productos del combo
                cursor.execute("""
                    SELECT id_producto, cantidad 
                    FROM combo_detalle 
                    WHERE id_combo = %s
                """, (item.id_item,))
                combo_productos = cursor.fetchall()
                
                for cp in combo_productos:
                    cantidad_necesaria = cp['cantidad'] * item.cantidad
                    productos_necesarios[cp['id_producto']] = productos_necesarios.get(cp['id_producto'], 0) + cantidad_necesaria
        
        # Verificar stock
        stock_insuficiente = []
        for prod_id, cantidad_necesaria in productos_necesarios.items():
            cursor.execute("SELECT nombre, stock FROM productos WHERE id = %s", (prod_id,))
            producto = cursor.fetchone()
            
            if producto and producto['stock'] < cantidad_necesaria:
                stock_insuficiente.append({
                    'producto': producto['nombre'],
                    'disponible': producto['stock'],
                    'necesario': cantidad_necesaria
                })
        
        if stock_insuficiente:
            return {
                "disponible": False,
                "errores": stock_insuficiente
            }
        
        return {"disponible": True}
        
    finally:
        cursor.close()
        conn.close()

@app.post("/api/productos")
async def create_producto(
    nombre: str = Form(...),
    descripcion: str = Form(...),
    precio: float = Form(...),
    stock: int = Form(...),
    categoria: str = Form(...),
    id_categoria: int = Form(None),
    imagen: UploadFile = File(None)
):
    conn = get_db()
    cursor = conn.cursor()
    
    # Guardar imagen si se proporciona
    imagen_path = None
    if imagen:
        imagen_filename = f"producto_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{imagen.filename}"
        imagen_path = f"imagenes/{imagen_filename}"
        with open(imagen_path, "wb") as buffer:
            shutil.copyfileobj(imagen.file, buffer)
    
    cursor.execute(
        "INSERT INTO productos (nombre, descripcion, precio, stock, categoria, id_categoria, imagen) VALUES (%s, %s, %s, %s, %s, %s, %s)",
        (nombre, descripcion, precio, stock, categoria, id_categoria, imagen_path)
    )
    conn.commit()
    producto_id = cursor.lastrowid
    cursor.close()
    conn.close()
    return {"id": producto_id, "mensaje": "Producto creado"}

@app.put("/api/productos/{producto_id}")
async def update_producto(
    producto_id: int,
    nombre: str = Form(...),
    descripcion: str = Form(...),
    precio: float = Form(...),
    stock: int = Form(...),
    categoria: str = Form(...),
    imagen: UploadFile = File(None)
):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Obtener producto actual
    cursor.execute("SELECT imagen FROM productos WHERE id = %s", (producto_id,))
    producto_actual = cursor.fetchone()
    imagen_path = producto_actual['imagen'] if producto_actual else None
    
    # Actualizar imagen si se proporciona una nueva
    if imagen:
        # Eliminar imagen anterior si existe
        if imagen_path and os.path.exists(imagen_path):
            os.remove(imagen_path)
        
        imagen_filename = f"producto_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{imagen.filename}"
        imagen_path = f"imagenes/{imagen_filename}"
        with open(imagen_path, "wb") as buffer:
            shutil.copyfileobj(imagen.file, buffer)
    
    cursor.execute(
        "UPDATE productos SET nombre=%s, descripcion=%s, precio=%s, stock=%s, categoria=%s, imagen=%s WHERE id=%s",
        (nombre, descripcion, precio, stock, categoria, imagen_path, producto_id)
    )
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Producto actualizado"}

@app.delete("/api/productos/{producto_id}")
def delete_producto(producto_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE productos SET activo = 0 WHERE id = %s", (producto_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Producto eliminado"}

# Rutas de combos
@app.get("/api/combos")
def get_combos():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM combos WHERE activo = 1")
    combos = cursor.fetchall()
    cursor.close()
    conn.close()
    return combos

@app.get("/api/combos/{combo_id}/detalles")
def get_combo_detalles(combo_id: int):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT cd.*, p.nombre as producto_nombre 
        FROM combo_detalle cd
        JOIN productos p ON cd.id_producto = p.id
        WHERE cd.id_combo = %s
    """, (combo_id,))
    detalles = cursor.fetchall()
    cursor.close()
    conn.close()
    return detalles

@app.post("/api/combos")
async def create_combo(
    nombre: str = Form(...),
    descripcion: str = Form(...),
    precio: float = Form(...),
    productos: str = Form(...),  # JSON string con [{id_producto, cantidad}]
    imagen: UploadFile = File(None)
):
    import json
    conn = get_db()
    cursor = conn.cursor()
    
    # Guardar imagen si se proporciona
    imagen_path = None
    if imagen:
        imagen_filename = f"combo_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{imagen.filename}"
        imagen_path = f"imagenes/{imagen_filename}"
        with open(imagen_path, "wb") as buffer:
            shutil.copyfileobj(imagen.file, buffer)
    
    # Crear combo
    cursor.execute(
        "INSERT INTO combos (nombre, descripcion, precio, imagen) VALUES (%s, %s, %s, %s)",
        (nombre, descripcion, precio, imagen_path)
    )
    combo_id = cursor.lastrowid
    
    # Agregar productos al combo
    productos_list = json.loads(productos)
    for prod in productos_list:
        cursor.execute(
            "INSERT INTO combo_detalle (id_combo, id_producto, cantidad) VALUES (%s, %s, %s)",
            (combo_id, prod['id_producto'], prod['cantidad'])
        )
    
    conn.commit()
    cursor.close()
    conn.close()
    return {"id": combo_id, "mensaje": "Combo creado"}

@app.put("/api/combos/{combo_id}")
async def update_combo(
    combo_id: int,
    nombre: str = Form(...),
    descripcion: str = Form(...),
    precio: float = Form(...),
    productos: str = Form(None),
    imagen: UploadFile = File(None)
):
    import json
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Obtener combo actual
    cursor.execute("SELECT imagen FROM combos WHERE id = %s", (combo_id,))
    combo_actual = cursor.fetchone()
    imagen_path = combo_actual['imagen'] if combo_actual else None
    
    # Actualizar imagen si se proporciona una nueva
    if imagen:
        # Eliminar imagen anterior si existe
        if imagen_path and os.path.exists(imagen_path):
            os.remove(imagen_path)
        
        imagen_filename = f"combo_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{imagen.filename}"
        imagen_path = f"imagenes/{imagen_filename}"
        with open(imagen_path, "wb") as buffer:
            shutil.copyfileobj(imagen.file, buffer)
    
    # Actualizar combo
    cursor.execute(
        "UPDATE combos SET nombre=%s, descripcion=%s, precio=%s, imagen=%s WHERE id=%s",
        (nombre, descripcion, precio, imagen_path, combo_id)
    )
    
    # Si se proporcionan productos, actualizar detalles
    if productos:
        # Eliminar detalles anteriores
        cursor.execute("DELETE FROM combo_detalle WHERE id_combo = %s", (combo_id,))
        
        # Agregar nuevos productos
        productos_list = json.loads(productos)
        for prod in productos_list:
            cursor.execute(
                "INSERT INTO combo_detalle (id_combo, id_producto, cantidad) VALUES (%s, %s, %s)",
                (combo_id, prod['id_producto'], prod['cantidad'])
            )
    
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Combo actualizado"}

@app.delete("/api/combos/{combo_id}")
def delete_combo(combo_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE combos SET activo = 0 WHERE id = %s", (combo_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Combo eliminado"}

# Rutas de clientes
@app.get("/api/clientes")
def get_clientes():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM clientes WHERE activo = 1")
    clientes = cursor.fetchall()
    cursor.close()
    conn.close()
    return clientes

@app.post("/api/clientes")
def create_cliente(cliente: ClienteCreate):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO clientes (nombre, email, telefono, direccion) VALUES (%s, %s, %s, %s)",
        (cliente.nombre, cliente.email, cliente.telefono, cliente.direccion)
    )
    conn.commit()
    cliente_id = cursor.lastrowid
    cursor.close()
    conn.close()
    return {"id": cliente_id, "mensaje": "Cliente creado"}

@app.put("/api/clientes/{cliente_id}")
def update_cliente(cliente_id: int, cliente: ClienteCreate):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE clientes SET nombre=%s, email=%s, telefono=%s, direccion=%s WHERE id=%s",
        (cliente.nombre, cliente.email, cliente.telefono, cliente.direccion, cliente_id)
    )
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Cliente actualizado"}

@app.delete("/api/clientes/{cliente_id}")
def delete_cliente(cliente_id: int, authorization: str = Depends(lambda: None)):
    # Solo admin puede eliminar clientes
    from fastapi import Header
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Verificar si el cliente tiene reservas activas o confirmadas
        cursor.execute("""
            SELECT COUNT(*) as count 
            FROM reservas 
            WHERE id_cliente = %s AND estado IN ('pendiente', 'confirmada')
        """, (cliente_id,))
        result = cursor.fetchone()
        
        if result['count'] > 0:
            raise HTTPException(
                status_code=400, 
                detail=f"No se puede eliminar el cliente. Tiene {result['count']} reserva(s) activa(s) o confirmada(s)."
            )
        
        # Si no tiene reservas activas, proceder con soft delete
        cursor.execute("UPDATE clientes SET activo = 0 WHERE id = %s", (cliente_id,))
        conn.commit()
        return {"mensaje": "Cliente eliminado correctamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar cliente: {str(e)}")
    finally:
        cursor.close()
        conn.close()

# Rutas de reservas/alquileres
@app.get("/api/reservas")
def get_reservas(incluir_finalizadas: bool = False):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    if incluir_finalizadas:
        query = """
            SELECT r.*, c.nombre as cliente_nombre, u.nombre as usuario_nombre
            FROM reservas r
            JOIN clientes c ON r.id_cliente = c.id
            JOIN usuarios u ON r.id_usuario = u.id
            ORDER BY r.created_at DESC
        """
    else:
        query = """
            SELECT r.*, c.nombre as cliente_nombre, u.nombre as usuario_nombre
            FROM reservas r
            JOIN clientes c ON r.id_cliente = c.id
            JOIN usuarios u ON r.id_usuario = u.id
            WHERE r.estado NOT IN ('devuelto', 'cancelada')
            ORDER BY r.created_at DESC
        """
    
    cursor.execute(query)
    reservas = cursor.fetchall()
    cursor.close()
    conn.close()
    return reservas

@app.get("/api/reservas/{reserva_id}/items")
def get_reserva_items(reserva_id: int):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT ri.*, 
               CASE 
                   WHEN ri.tipo = 'producto' THEN p.nombre
                   WHEN ri.tipo = 'combo' THEN c.nombre
               END as item_nombre
        FROM reserva_items ri
        LEFT JOIN productos p ON ri.tipo = 'producto' AND ri.id_item = p.id
        LEFT JOIN combos c ON ri.tipo = 'combo' AND ri.id_item = c.id
        WHERE ri.id_reserva = %s
    """, (reserva_id,))
    items = cursor.fetchall()
    cursor.close()
    conn.close()
    return items

@app.post("/api/reservas")
def create_reserva(reserva: ReservaCreate, authorization: str = Header(None)):
    # Obtener user_id del token
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="No autenticado")
    
    token = authorization.split(' ')[1]
    payload = verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido")
    
    user_id = payload['user_id']
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Verificar stock disponible y calcular total
        total = 0
        productos_necesarios = {}  # {id_producto: cantidad_total}
        
        for item in reserva.items:
            if item['tipo'] == 'producto':
                # Producto directo
                cursor.execute("SELECT precio, stock FROM productos WHERE id = %s", (item['id_item'],))
                result = cursor.fetchone()
                if not result:
                    raise HTTPException(status_code=404, detail=f"Producto {item['id_item']} no encontrado")
                
                productos_necesarios[item['id_item']] = productos_necesarios.get(item['id_item'], 0) + item['cantidad']
                total += result['precio'] * item['cantidad']
                
            else:
                # Combo - obtener productos del combo
                cursor.execute("SELECT precio FROM combos WHERE id = %s", (item['id_item'],))
                combo = cursor.fetchone()
                if not combo:
                    raise HTTPException(status_code=404, detail=f"Combo {item['id_item']} no encontrado")
                
                total += combo['precio'] * item['cantidad']
                
                # Obtener productos del combo
                cursor.execute("""
                    SELECT id_producto, cantidad 
                    FROM combo_detalle 
                    WHERE id_combo = %s
                """, (item['id_item'],))
                combo_productos = cursor.fetchall()
                
                for cp in combo_productos:
                    cantidad_necesaria = cp['cantidad'] * item['cantidad']
                    productos_necesarios[cp['id_producto']] = productos_necesarios.get(cp['id_producto'], 0) + cantidad_necesaria
        
        # Verificar que hay stock suficiente
        for prod_id, cantidad_necesaria in productos_necesarios.items():
            cursor.execute("SELECT nombre, stock FROM productos WHERE id = %s", (prod_id,))
            producto = cursor.fetchone()
            if not producto:
                raise HTTPException(status_code=404, detail=f"Producto ID {prod_id} no encontrado")
            
            if producto['stock'] < cantidad_necesaria:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Stock insuficiente para {producto['nombre']}. Disponible: {producto['stock']}, Necesario: {cantidad_necesaria}"
                )
        
        # Crear reserva
        cursor.execute(
            "INSERT INTO reservas (id_cliente, id_usuario, fecha_inicio, fecha_fin, estado, total, notas) VALUES (%s, %s, %s, %s, 'pendiente', %s, %s)",
            (reserva.id_cliente, user_id, reserva.fecha_inicio, reserva.fecha_fin, total, reserva.notas)
        )
        reserva_id = cursor.lastrowid
        
        # Crear items
        for item in reserva.items:
            if item['tipo'] == 'producto':
                cursor.execute("SELECT precio FROM productos WHERE id = %s", (item['id_item'],))
            else:
                cursor.execute("SELECT precio FROM combos WHERE id = %s", (item['id_item'],))
            
            result = cursor.fetchone()
            precio = result['precio'] if result else 0
            subtotal = precio * item['cantidad']
            
            cursor.execute(
                "INSERT INTO reserva_items (id_reserva, tipo, id_item, cantidad, precio_unitario, subtotal) VALUES (%s, %s, %s, %s, %s, %s)",
                (reserva_id, item['tipo'], item['id_item'], item['cantidad'], precio, subtotal)
            )
        
        # Descontar stock
        for prod_id, cantidad in productos_necesarios.items():
            cursor.execute(
                "UPDATE productos SET stock = stock - %s WHERE id = %s",
                (cantidad, prod_id)
            )
        
        conn.commit()
        return {"id": reserva_id, "mensaje": "Reserva creada y stock actualizado", "total": total}
        
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al crear reserva: {str(e)}")
    finally:
        cursor.close()
        conn.close()

@app.put("/api/reservas/{reserva_id}/confirmar")
def confirmar_reserva(reserva_id: int, authorization: str = Header(None)):
    """Cambia el estado de una reserva de 'pendiente' a 'confirmada'"""
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Token de autorización requerido")
    
    token = authorization.split(' ')[1]
    user_data = verify_token(token)
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Verificar que la reserva exista y esté pendiente
        cursor.execute("SELECT estado FROM reservas WHERE id = %s", (reserva_id,))
        reserva = cursor.fetchone()
        
        if not reserva:
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        
        if reserva['estado'] != 'pendiente':
            raise HTTPException(status_code=400, detail=f"Solo se pueden confirmar reservas pendientes. Estado actual: {reserva['estado']}")
        
        # Cambiar estado a confirmada y registrar quién lo hizo
        cursor.execute("""
            UPDATE reservas 
            SET estado = 'confirmada', 
                id_usuario_confirmacion = %s, 
                fecha_confirmacion = NOW() 
            WHERE id = %s
        """, (user_data['user_id'], reserva_id))
        conn.commit()
        
        return {"mensaje": "Reserva confirmada exitosamente"}
        
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al confirmar reserva: {str(e)}")
    finally:
        cursor.close()
        conn.close()

@app.put("/api/reservas/{reserva_id}/devolver")
def marcar_devuelto(reserva_id: int, authorization: str = Header(None)):
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Token de autorización requerido")
    
    token = authorization.split(' ')[1]
    user_data = verify_token(token)
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Verificar que la reserva no esté ya devuelta o cancelada
        cursor.execute("SELECT estado FROM reservas WHERE id = %s", (reserva_id,))
        reserva = cursor.fetchone()
        
        if not reserva:
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        
        if reserva['estado'] in ['devuelto', 'cancelada']:
            raise HTTPException(status_code=400, detail=f"La reserva ya está {reserva['estado']}")
        
        # Obtener items de la reserva
        cursor.execute("""
            SELECT tipo, id_item, cantidad 
            FROM reserva_items 
            WHERE id_reserva = %s
        """, (reserva_id,))
        items = cursor.fetchall()
        
        # Calcular productos a devolver al stock
        productos_devolver = {}  # {id_producto: cantidad}
        
        for item in items:
            if item['tipo'] == 'producto':
                productos_devolver[item['id_item']] = productos_devolver.get(item['id_item'], 0) + item['cantidad']
            else:
                # Combo - obtener productos del combo
                cursor.execute("""
                    SELECT id_producto, cantidad 
                    FROM combo_detalle 
                    WHERE id_combo = %s
                """, (item['id_item'],))
                combo_productos = cursor.fetchall()
                
                for cp in combo_productos:
                    cantidad_devolver = cp['cantidad'] * item['cantidad']
                    productos_devolver[cp['id_producto']] = productos_devolver.get(cp['id_producto'], 0) + cantidad_devolver
        
        # Devolver stock
        for prod_id, cantidad in productos_devolver.items():
            cursor.execute(
                "UPDATE productos SET stock = stock + %s WHERE id = %s",
                (cantidad, prod_id)
            )
        
        # Marcar como devuelto y registrar quién lo hizo
        cursor.execute("""
            UPDATE reservas 
            SET estado = 'devuelto', 
                id_usuario_devolucion = %s, 
                fecha_devolucion = NOW() 
            WHERE id = %s
        """, (user_data['user_id'], reserva_id))
        
        conn.commit()
        return {"mensaje": "Reserva marcada como devuelta y stock restaurado"}
        
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al devolver: {str(e)}")
    finally:
        cursor.close()
        conn.close()

@app.put("/api/reservas/{reserva_id}/cancelar")
def cancelar_reserva(reserva_id: int, authorization: str = Header(None)):
    try:
        print(f"DEBUG: Iniciando cancelación de reserva {reserva_id}")
        print(f"DEBUG: Authorization header: {authorization}")
        
        if not authorization or not authorization.startswith('Bearer '):
            raise HTTPException(status_code=401, detail="Token de autorización requerido")
        
        token = authorization.split(' ')[1]
        user_data = verify_token(token)
        print(f"DEBUG: Resultado de verify_token: {user_data}")
        
        if not user_data:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")
            
        print(f"DEBUG: Token verificado, usuario: {user_data.get('user_id', 'Unknown')}")
        
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        
        try:
            # Verificar que la reserva existe
            print(f"DEBUG: Verificando existencia de reserva {reserva_id}")
            cursor.execute("SELECT estado FROM reservas WHERE id = %s", (reserva_id,))
            reserva = cursor.fetchone()
            
            if not reserva:
                print(f"DEBUG: Reserva {reserva_id} no encontrada")
                raise HTTPException(status_code=404, detail="Reserva no encontrada")
            
            print(f"DEBUG: Reserva encontrada con estado: {reserva['estado']}")
            
            # Solo permitir cancelar reservas pendientes (no enviadas aún)
            if reserva['estado'] != 'pendiente':
                raise HTTPException(status_code=400, detail=f"Solo se pueden cancelar reservas pendientes. La reserva está en estado: {reserva['estado']}")
            
            # Obtener items de la reserva
            print(f"DEBUG: Obteniendo items de la reserva {reserva_id}")
            cursor.execute("""
                SELECT tipo, id_item, cantidad 
                FROM reserva_items 
                WHERE id_reserva = %s
            """, (reserva_id,))
            items = cursor.fetchall()
            print(f"DEBUG: Encontrados {len(items)} items")
            
            # Calcular productos a devolver al stock
            productos_devolver = {}  # {id_producto: cantidad}
            
            for item in items:
                if item['tipo'] == 'producto':
                    productos_devolver[item['id_item']] = productos_devolver.get(item['id_item'], 0) + item['cantidad']
                else:
                    # Combo - obtener productos del combo
                    cursor.execute("""
                        SELECT id_producto, cantidad 
                        FROM combo_detalle 
                        WHERE id_combo = %s
                    """, (item['id_item'],))
                    combo_productos = cursor.fetchall()
                    
                    for cp in combo_productos:
                        cantidad_devolver = cp['cantidad'] * item['cantidad']
                        productos_devolver[cp['id_producto']] = productos_devolver.get(cp['id_producto'], 0) + cantidad_devolver
            
            print(f"DEBUG: Productos a devolver: {productos_devolver}")
            
            # Devolver stock
            for prod_id, cantidad in productos_devolver.items():
                print(f"DEBUG: Devolviendo {cantidad} unidades del producto {prod_id}")
                cursor.execute(
                    "UPDATE productos SET stock = stock + %s WHERE id = %s",
                    (cantidad, prod_id)
                )
            
            # Marcar como cancelada y registrar quién lo hizo
            print(f"DEBUG: Marcando reserva como cancelada por usuario {user_data['user_id']}")
            cursor.execute("""
                UPDATE reservas 
                SET estado = 'cancelada', 
                    id_usuario_cancelacion = %s, 
                    fecha_cancelacion = NOW() 
                WHERE id = %s
            """, (user_data['user_id'], reserva_id))
            
            conn.commit()
            print(f"DEBUG: Cancelación completada exitosamente")
            return {"mensaje": "Reserva cancelada y stock restaurado"}
            
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            print(f"DEBUG: Error en bloque interno: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Error al cancelar: {str(e)}")
        finally:
            cursor.close()
            conn.close()
    except HTTPException:
        raise
    except Exception as e:
        print(f"DEBUG: Error general en cancelar_reserva: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error general: {str(e)}")

@app.delete("/api/reservas/{reserva_id}")
def delete_reserva(reserva_id: int, authorization: str = Header(None)):
    user_data = verify_token(authorization)
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Verificar que la reserva no esté ya devuelta o cancelada
        cursor.execute("SELECT estado FROM reservas WHERE id = %s", (reserva_id,))
        reserva = cursor.fetchone()
        
        if not reserva:
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        
        if reserva['estado'] in ['devuelto', 'cancelada']:
            raise HTTPException(status_code=400, detail=f"La reserva ya está {reserva['estado']}")
        
        # Obtener items de la reserva
        cursor.execute("""
            SELECT tipo, id_item, cantidad 
            FROM reserva_items 
            WHERE id_reserva = %s
        """, (reserva_id,))
        items = cursor.fetchall()
        
        # Calcular productos a devolver al stock
        productos_devolver = {}  # {id_producto: cantidad}
        
        for item in items:
            if item['tipo'] == 'producto':
                productos_devolver[item['id_item']] = productos_devolver.get(item['id_item'], 0) + item['cantidad']
            else:
                # Combo - obtener productos del combo
                cursor.execute("""
                    SELECT id_producto, cantidad 
                    FROM combo_detalle 
                    WHERE id_combo = %s
                """, (item['id_item'],))
                combo_productos = cursor.fetchall()
                
                for cp in combo_productos:
                    cantidad_devolver = cp['cantidad'] * item['cantidad']
                    productos_devolver[cp['id_producto']] = productos_devolver.get(cp['id_producto'], 0) + cantidad_devolver
        
        # Devolver stock
        for prod_id, cantidad in productos_devolver.items():
            cursor.execute(
                "UPDATE productos SET stock = stock + %s WHERE id = %s",
                (cantidad, prod_id)
            )
        
        # Marcar como cancelada y registrar quién lo hizo
        cursor.execute("""
            UPDATE reservas 
            SET estado = 'cancelada', 
                id_usuario_cancelacion = %s, 
                fecha_cancelacion = NOW() 
            WHERE id = %s
        """, (user_data['user_id'], reserva_id))
        
        conn.commit()
        return {"mensaje": "Reserva cancelada y stock restaurado"}
        
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al cancelar: {str(e)}")
    finally:
        cursor.close()
        conn.close()

# Rutas de usuarios (solo admin)
@app.get("/api/usuarios")
def get_usuarios(authorization: str = Header(None)):
    require_admin(authorization)
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id, nombre, email, role, activo, created_at FROM usuarios")
    usuarios = cursor.fetchall()
    cursor.close()
    conn.close()
    return usuarios

@app.put("/api/usuarios/{usuario_id}")
def update_usuario(usuario_id: int, usuario: UsuarioUpdate, authorization: str = Header(None)):
    require_admin(authorization)
    
    conn = get_db()
    cursor = conn.cursor()
    
    updates = []
    values = []
    
    if usuario.nombre:
        updates.append("nombre = %s")
        values.append(usuario.nombre)
    if usuario.email:
        updates.append("email = %s")
        values.append(usuario.email)
    if usuario.role:
        updates.append("role = %s")
        values.append(usuario.role)
    if usuario.activo is not None:
        updates.append("activo = %s")
        values.append(usuario.activo)
    
    if updates:
        values.append(usuario_id)
        query = f"UPDATE usuarios SET {', '.join(updates)} WHERE id = %s"
        cursor.execute(query, values)
        conn.commit()
    
    cursor.close()
    conn.close()
    return {"mensaje": "Usuario actualizado"}

@app.delete("/api/usuarios/{usuario_id}")
def delete_usuario(usuario_id: int, authorization: str = Header(None)):
    require_admin(authorization)
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE usuarios SET activo = 0 WHERE id = %s", (usuario_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return {"mensaje": "Usuario desactivado"}

# Historial (admin y empleados)
@app.get("/api/historial")
def get_historial(authorization: str = Header(None)):
    # Permitir acceso a admin y empleados
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Token de autorización requerido")
    
    token = authorization.split(' ')[1]
    user_data = verify_token(token)
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
    
    # Verificar que el usuario sea admin o empleado
    if user_data.get('role') not in ['admin', 'empleado']:
        raise HTTPException(status_code=403, detail="Acceso denegado. Solo administradores y empleados")
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT r.*, c.nombre as cliente_nombre, u.nombre as usuario_nombre,
               uc.nombre as usuario_confirmacion, ud.nombre as usuario_devolucion,
               ucan.nombre as usuario_cancelacion
        FROM reservas r
        JOIN clientes c ON r.id_cliente = c.id
        JOIN usuarios u ON r.id_usuario = u.id
        LEFT JOIN usuarios uc ON r.id_usuario_confirmacion = uc.id
        LEFT JOIN usuarios ud ON r.id_usuario_devolucion = ud.id
        LEFT JOIN usuarios ucan ON r.id_usuario_cancelacion = ucan.id
        WHERE r.estado IN ('devuelto', 'cancelada')
        ORDER BY r.created_at DESC
    """)
    historial = cursor.fetchall()
    cursor.close()
    conn.close()
    return historial

# Reportes
@app.get("/api/reportes/resumen")
def get_resumen_reportes():
    """Obtiene resumen general de estadísticas"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Contar reservas activas
    cursor.execute("""
        SELECT COUNT(*) as total 
        FROM reservas 
        WHERE estado IN ('pendiente', 'confirmada')
    """)
    reservas_activas = cursor.fetchone()['total']
    
    # Contar reservas finalizadas
    cursor.execute("""
        SELECT COUNT(*) as total 
        FROM reservas 
        WHERE estado IN ('devuelto', 'finalizada')
    """)
    reservas_finalizadas = cursor.fetchone()['total']
    
    # Contar total clientes
    cursor.execute("SELECT COUNT(*) as total FROM clientes WHERE activo = 1")
    total_clientes = cursor.fetchone()['total']
    
    # Contar total productos
    cursor.execute("SELECT COUNT(*) as total FROM productos WHERE activo = 1")
    total_productos = cursor.fetchone()['total']
    
    cursor.close()
    conn.close()
    
    return {
        "reservas_activas": reservas_activas,
        "reservas_finalizadas": reservas_finalizadas,
        "total_clientes": total_clientes,
        "total_productos": total_productos
    }

@app.get("/api/reportes/productos-mas-alquilados")
def get_productos_mas_alquilados():
    """Obtiene los productos más alquilados"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            p.id,
            p.nombre,
            p.categoria,
            SUM(ri.cantidad) as veces_alquilado,
            COUNT(DISTINCT ri.id_reserva) as num_reservas
        FROM reserva_items ri
        JOIN productos p ON ri.id_item = p.id
        WHERE ri.tipo = 'producto'
        GROUP BY p.id, p.nombre, p.categoria
        ORDER BY veces_alquilado DESC
        LIMIT 10
    """)
    productos = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return productos

@app.get("/api/reportes/combos-mas-alquilados")
def get_combos_mas_alquilados():
    """Obtiene los combos más alquilados"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            c.id,
            c.nombre,
            SUM(ri.cantidad) as veces_alquilado,
            COUNT(DISTINCT ri.id_reserva) as num_reservas
        FROM reserva_items ri
        JOIN combos c ON ri.id_item = c.id
        WHERE ri.tipo = 'combo'
        GROUP BY c.id, c.nombre
        ORDER BY veces_alquilado DESC
        LIMIT 10
    """)
    combos = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return combos

@app.get("/api/reportes/clientes-frecuentes")
def get_clientes_frecuentes():
    """Obtiene los clientes más frecuentes"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            c.id,
            c.nombre,
            c.email,
            c.telefono,
            COUNT(r.id) as num_reservas,
            SUM(r.total) as total_gastado
        FROM clientes c
        LEFT JOIN reservas r ON c.id = r.id_cliente
        WHERE c.activo = 1
        GROUP BY c.id, c.nombre, c.email, c.telefono
        HAVING num_reservas > 0
        ORDER BY num_reservas DESC
        LIMIT 10
    """)
    clientes = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return clientes

@app.get("/api/reportes/reservas-por-estado")
def get_reservas_por_estado():
    """Obtiene estadísticas de reservas por estado"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            estado,
            COUNT(*) as cantidad,
            SUM(total) as monto_total
        FROM reservas
        GROUP BY estado
        ORDER BY cantidad DESC
    """)
    estados = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return estados

@app.get("/api/reportes/por-mes")
def get_reportes_por_mes(ano: int = None, mes: int = None):
    """Obtiene reportes filtrados por mes y año"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Si no se especifica año/mes, usar el actual
    if not ano:
        ano = datetime.now().year
    if not mes:
        mes = datetime.now().month
    
    # Alquileres del mes
    cursor.execute("""
        SELECT 
            COUNT(*) as total_alquileres,
            COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as pendientes,
            COUNT(CASE WHEN estado = 'confirmada' THEN 1 END) as confirmadas,
            COUNT(CASE WHEN estado = 'devuelto' THEN 1 END) as devueltos,
            COUNT(CASE WHEN estado = 'cancelada' THEN 1 END) as canceladas,
            COALESCE(SUM(total), 0) as ganancia_total
        FROM reservas 
        WHERE YEAR(fecha_inicio) = %s AND MONTH(fecha_inicio) = %s
    """, (ano, mes))
    estadisticas = cursor.fetchone()
    
    # Top productos del mes
    cursor.execute("""
        SELECT p.nombre, SUM(ri.cantidad) as cantidad_alquilada, SUM(ri.subtotal) as ingresos
        FROM reserva_items ri
        JOIN productos p ON ri.id_item = p.id
        JOIN reservas r ON ri.id_reserva = r.id
        WHERE ri.tipo = 'producto' 
        AND YEAR(r.fecha_inicio) = %s AND MONTH(r.fecha_inicio) = %s
        GROUP BY ri.id_item
        ORDER BY cantidad_alquilada DESC
        LIMIT 5
    """, (ano, mes))
    productos_mes = cursor.fetchall()
    
    # Top clientes del mes
    cursor.execute("""
        SELECT c.nombre, COUNT(*) as reservas, SUM(r.total) as total_gastado
        FROM reservas r
        JOIN clientes c ON r.id_cliente = c.id
        WHERE YEAR(r.fecha_inicio) = %s AND MONTH(r.fecha_inicio) = %s
        GROUP BY r.id_cliente
        ORDER BY total_gastado DESC
        LIMIT 5
    """, (ano, mes))
    clientes_mes = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return {
        "año": ano,
        "mes": mes,
        "estadisticas": estadisticas,
        "productos_top": productos_mes,
        "clientes_top": clientes_mes
    }

# Alertas de stock
@app.get("/api/alertas/stock-bajo")
def get_alertas_stock_bajo():
    """Obtiene productos con stock bajo o sin stock (stock <= 10)"""
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    alertas = {
        "productos": [],
        "total": 0
    }
    
    # Productos con stock bajo o sin stock (≤ 10)
    cursor.execute("""
        SELECT id, nombre, categoria, stock, precio
        FROM productos
        WHERE stock <= 10
        ORDER BY stock ASC
    """)
    productos_bajo_stock = cursor.fetchall()
    
    alertas["productos"] = productos_bajo_stock
    alertas["total"] = len(productos_bajo_stock)
    
    cursor.close()
    conn.close()
    
    return alertas

# ========== FUNCIONALIDADES CON IA ==========

@app.get("/api/ia/resumen-dashboard")
def generar_resumen_dashboard():
    """Genera un resumen inteligente para el dashboard"""
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    
    try:
        # Obtener datos para el análisis
        # Stock total y productos con stock bajo
        cursor.execute("SELECT COUNT(*) as total, SUM(stock) as stock_total FROM productos WHERE activo = 1")
        productos_info = cursor.fetchone()
        
        cursor.execute("SELECT COUNT(*) as bajo_stock FROM productos WHERE stock <= 10 AND activo = 1")
        bajo_stock = cursor.fetchone()
        
        # Reservas del mes actual
        cursor.execute("""
            SELECT COUNT(*) as total_mes, 
                   COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as pendientes,
                   COUNT(CASE WHEN estado = 'confirmada' THEN 1 END) as confirmadas,
                   SUM(CASE WHEN MONTH(created_at) = MONTH(NOW()) THEN total ELSE 0 END) as ingresos_mes
            FROM reservas 
            WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())
        """)
        reservas_mes = cursor.fetchone()
        
        # Producto más alquilado
        cursor.execute("""
            SELECT p.nombre, SUM(ri.cantidad) as total_alquilado
            FROM reserva_items ri
            JOIN productos p ON ri.id_item = p.id
            WHERE ri.tipo = 'producto'
            GROUP BY ri.id_item
            ORDER BY total_alquilado DESC
            LIMIT 1
        """)
        producto_top = cursor.fetchone()
        
        # Cliente más frecuente
        cursor.execute("""
            SELECT c.nombre, COUNT(*) as reservas_total
            FROM reservas r
            JOIN clientes c ON r.id_cliente = c.id
            GROUP BY r.id_cliente
            ORDER BY reservas_total DESC
            LIMIT 1
        """)
        cliente_top = cursor.fetchone()
        
        # Generar resumen inteligente
        resumen = generar_texto_resumen(
            productos_info, bajo_stock, reservas_mes, producto_top, cliente_top
        )
        
        return {"resumen": resumen, "fecha_generacion": datetime.now().strftime("%Y-%m-%d %H:%M")}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando resumen: {str(e)}")
    finally:
        cursor.close()
        conn.close()

def generar_texto_resumen(productos_info, bajo_stock, reservas_mes, producto_top, cliente_top):
    """IA simulada para generar resumen textual"""
    
    # Análisis de stock
    stock_total = productos_info['stock_total'] or 0
    productos_total = productos_info['total'] or 0
    productos_bajo_stock = bajo_stock['bajo_stock'] or 0
    
    # Análisis de reservas
    reservas_total = reservas_mes['total_mes'] or 0
    pendientes = reservas_mes['pendientes'] or 0
    confirmadas = reservas_mes['confirmadas'] or 0
    ingresos = reservas_mes['ingresos_mes'] or 0
    
    # Generar insights automáticos
    insights = []
    
    # Stock analysis
    if productos_bajo_stock > productos_total * 0.3:
        insights.append("⚠️ Alerta crítica: Más del 30% de productos tienen stock bajo. Se recomienda reabastecer urgentemente.")
    elif productos_bajo_stock > 0:
        insights.append(f"📊 Stock: {productos_bajo_stock} productos necesitan reabastecimiento.")
    else:
        insights.append("✅ Stock: Niveles óptimos en todos los productos.")
    
    # Reservas analysis
    if reservas_total > 0:
        tasa_confirmacion = (confirmadas / reservas_total) * 100 if reservas_total > 0 else 0
        if tasa_confirmacion > 80:
            insights.append(f"📈 Excelente: Tasa de confirmación del {tasa_confirmacion:.1f}% este mes.")
        elif tasa_confirmacion > 60:
            insights.append(f"📊 Bueno: Tasa de confirmación del {tasa_confirmacion:.1f}%. Se puede mejorar el seguimiento.")
        else:
            insights.append(f"📉 Atención: Baja tasa de confirmación ({tasa_confirmacion:.1f}%). Revisar proceso de confirmación.")
    
    # Revenue analysis
    if ingresos > 50000:
        insights.append(f"💰 Ingresos destacados: ${ingresos:,.0f} facturados este mes.")
    elif ingresos > 0:
        insights.append(f"💵 Ingresos: ${ingresos:,.0f} generados en el mes actual.")
    
    # Top performers
    if producto_top:
        insights.append(f"🏆 Producto estrella: '{producto_top['nombre']}' lidera con {producto_top['total_alquilado']} alquileres.")
    
    if cliente_top:
        insights.append(f"👑 Cliente frecuente: {cliente_top['nombre']} con {cliente_top['reservas_total']} reservas realizadas.")
    
    # Recomendaciones inteligentes
    recomendaciones = []
    
    if pendientes > confirmadas:
        recomendaciones.append("📞 Contactar clientes con reservas pendientes para confirmar.")
    
    if productos_bajo_stock > 3:
        recomendaciones.append("📦 Programar pedido de restock para mantener disponibilidad.")
    
    if reservas_total < 5:
        recomendaciones.append("📢 Considerar campaña promocional para incrementar reservas.")
    
    # Construir resumen final
    resumen_partes = [
        f"📋 Resumen Ejecutivo - {datetime.now().strftime('%B %Y')}",
        "",
        "🔍 Análisis Automático:"
    ] + insights
    
    if recomendaciones:
        resumen_partes.extend([
            "",
            "💡 Recomendaciones IA:"
        ] + recomendaciones)
    
    return "\n".join(resumen_partes)

@app.post("/api/ia/recomendaciones")
def generar_recomendaciones(data: dict):
    """Genera recomendaciones inteligentes de productos para una reserva"""
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    
    try:
        cliente_id = data.get('cliente_id')
        productos_seleccionados = data.get('productos', [])
        
        recomendaciones_finales = []
        
        # 1. Combo más alquilado del mes actual
        cursor.execute("""
            SELECT c.id, c.nombre, c.precio, COUNT(*) as veces_alquilado
            FROM combos c
            JOIN reserva_items ri ON c.id = ri.id_item AND ri.tipo = 'combo'
            JOIN reservas r ON ri.id_reserva = r.id
            WHERE MONTH(r.fecha_inicio) = MONTH(CURDATE()) 
            AND YEAR(r.fecha_inicio) = YEAR(CURDATE())
            GROUP BY c.id
            ORDER BY veces_alquilado DESC
            LIMIT 1
        """)
        combo_mes = cursor.fetchone()
        
        if combo_mes:
            recomendaciones_finales.append({
                'id': combo_mes['id'],
                'nombre': combo_mes['nombre'],
                'precio': combo_mes['precio'],
                'tipo': 'combo',
                'razon': f"🏆 Combo más popular este mes ({combo_mes['veces_alquilado']} alquileres)"
            })
        
        # 2. Combo más alquilado por este cliente específico
        if cliente_id:
            cursor.execute("""
                SELECT c.id, c.nombre, c.precio, COUNT(*) as veces_cliente
                FROM combos c
                JOIN reserva_items ri ON c.id = ri.id_item AND ri.tipo = 'combo'
                JOIN reservas r ON ri.id_reserva = r.id
                WHERE r.id_cliente = %s
                GROUP BY c.id
                ORDER BY veces_cliente DESC
                LIMIT 1
            """, (cliente_id,))
            combo_cliente = cursor.fetchone()
            
            if combo_cliente and (not combo_mes or combo_cliente['id'] != combo_mes['id']):
                recomendaciones_finales.append({
                    'id': combo_cliente['id'],
                    'nombre': combo_cliente['nombre'],
                    'precio': combo_cliente['precio'],
                    'tipo': 'combo',
                    'razon': f"👤 Tu combo favorito ({combo_cliente['veces_cliente']} veces alquilado)"
                })
        
        # 3. Productos con más stock (disponibilidad alta)
        cursor.execute("""
            SELECT id, nombre, precio, stock, categoria
            FROM productos
            WHERE activo = 1 AND stock > 0
            ORDER BY stock DESC
            LIMIT 3
        """)
        productos_stock = cursor.fetchall()
        
        for producto in productos_stock:
            # Evitar duplicados con productos ya seleccionados
            if producto['id'] not in productos_seleccionados:
                recomendaciones_finales.append({
                    'id': producto['id'],
                    'nombre': producto['nombre'],
                    'precio': producto['precio'],
                    'tipo': 'producto',
                    'stock': producto['stock'],
                    'categoria': producto['categoria'],
                    'razon': f"📦 Alta disponibilidad ({producto['stock']} unidades)"
                })
        
        # Generar texto de recomendaciones
        texto_recomendaciones = generar_texto_recomendaciones_mejorado(recomendaciones_finales)
        
        return {
            "recomendaciones": texto_recomendaciones,
            "productos_sugeridos": recomendaciones_finales[:5]  # Máximo 5 recomendaciones
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando recomendaciones: {str(e)}")
    finally:
        cursor.close()
        conn.close()

def generar_texto_recomendaciones_mejorado(recomendaciones):
    """Genera texto conciso para las recomendaciones"""
    
    if not recomendaciones:
        return "No hay recomendaciones disponibles."
    
    texto = "🤖 Recomendaciones inteligentes:\n"
    
    # Agrupar por tipo
    combos = [r for r in recomendaciones if r.get('tipo') == 'combo']
    productos = [r for r in recomendaciones if r.get('tipo') == 'producto']
    
    if combos:
        texto += "\n🎁 Combos sugeridos:\n"
        for combo in combos[:2]:  # Máximo 2 combos
            texto += f"• {combo['nombre']} - ${combo['precio']}\n"
    
    if productos:
        texto += "\n📦 Productos disponibles:\n"
        for producto in productos[:2]:  # Máximo 2 productos
            texto += f"• {producto['nombre']} - ${producto['precio']}\n"
    
    return texto

def generar_texto_recomendaciones(historial, productos_sugeridos, productos_actuales):
    """IA simulada para generar recomendaciones personalizadas"""
    
    if not productos_sugeridos:
        return "No hay recomendaciones disponibles en este momento."
    
    # Analizar patrones del cliente
    categorias_preferidas = {}
    for item in historial:
        if item['categoria']:
            categorias_preferidas[item['categoria']] = categorias_preferidas.get(item['categoria'], 0) + 1
    
    categoria_favorita = max(categorias_preferidas.keys(), key=categorias_preferidas.get) if categorias_preferidas else None
    
    # Generar texto inteligente
    intro = "🤖 **Recomendaciones IA basadas en tu historial:**\n\n"
    
    recomendaciones_texto = []
    
    for i, producto in enumerate(productos_sugeridos[:3], 1):
        razon = generar_razon_recomendacion(producto, categoria_favorita, historial, productos_actuales)
        recomendaciones_texto.append(f"{i}. **{producto['nombre']}** - ${producto['precio']}\n   {razon}")
    
    if categoria_favorita:
        intro += f"Hemos detectado tu preferencia por productos de **{categoria_favorita}**.\n\n"
    
    return intro + "\n\n".join(recomendaciones_texto)

def generar_razon_recomendacion(producto, categoria_favorita, historial, productos_actuales):
    """Genera la razón inteligente para la recomendación"""
    
    razones = [
        f"💡 Frecuentemente alquilado junto con tus productos actuales",
        f"⭐ Producto popular entre clientes con gustos similares",
        f"🎯 Complementa perfectamente tu selección actual",
        f"💰 Excelente relación calidad-precio para eventos",
        f"🔝 Uno de los productos más solicitados este mes"
    ]
    
    # Lógica inteligente para seleccionar razón
    if categoria_favorita and producto['categoria'] == categoria_favorita:
        return f"✨ Coincide con tu categoría favorita: **{categoria_favorita}**"
    elif producto.get('frecuencia', 0) > 3:
        return razones[0]
    elif producto['precio'] < 1000:
        return razones[3]
    else:
        return razones[1]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
