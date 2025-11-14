#!/usr/bin/env python3
"""
Script para verificar y agregar columnas de auditoría a la tabla reservas
"""

import mysql.connector
from mysql.connector import Error

def verificar_y_actualizar_tabla():
    try:
        # Usar la misma configuración que main.py
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='',  # Cambiar por tu password de MySQL
            database='alquileres'  # Cambiar por el nombre de tu base de datos
        )
        
        cursor = conn.cursor()
        
        print("🔍 Verificando estructura actual de la tabla reservas...")
        
        # Verificar qué columnas existen
        cursor.execute("DESCRIBE reservas")
        columnas = cursor.fetchall()
        nombres_columnas = [col[0] for col in columnas]
        
        print(f"📋 Columnas existentes: {nombres_columnas}")
        
        # Columnas que necesitamos agregar
        columnas_necesarias = [
            ('id_usuario_confirmacion', 'INT'),
            ('fecha_confirmacion', 'TIMESTAMP NULL'),
            ('id_usuario_devolucion', 'INT'),
            ('fecha_devolucion', 'TIMESTAMP NULL'),
            ('id_usuario_cancelacion', 'INT'),
            ('fecha_cancelacion', 'TIMESTAMP NULL')
        ]
        
        # Agregar columnas faltantes
        for nombre_columna, tipo_columna in columnas_necesarias:
            if nombre_columna not in nombres_columnas:
                print(f"➕ Agregando columna {nombre_columna}...")
                cursor.execute(f"ALTER TABLE reservas ADD COLUMN {nombre_columna} {tipo_columna}")
                print(f"✅ Columna {nombre_columna} agregada exitosamente")
            else:
                print(f"✅ Columna {nombre_columna} ya existe")
        
        # Verificar estructura final
        print("\n🔍 Verificando estructura final...")
        cursor.execute("DESCRIBE reservas")
        columnas_finales = cursor.fetchall()
        
        print("📋 Estructura final de la tabla reservas:")
        for col in columnas_finales:
            print(f"   {col[0]} - {col[1]}")
        
        conn.commit()
        print("\n🎉 ¡Tabla actualizada correctamente!")
        
    except Error as e:
        print(f"❌ Error: {e}")
        print("\n💡 Asegúrate de:")
        print("   1. MySQL está ejecutándose")
        print("   2. Las credenciales en el script son correctas")
        print("   3. La base de datos 'alquileres' existe")
        
    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()

if __name__ == "__main__":
    print("🚀 Iniciando actualización de tabla reservas...\n")
    verificar_y_actualizar_tabla()