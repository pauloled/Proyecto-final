@echo off
echo ================================
echo Sistema de Alquileres - Instalacion
echo ================================
echo.

echo Verificando Python...
python --version
if %errorlevel% neq 0 (
    echo ERROR: Python no encontrado. Instala Python 3.8+ desde https://python.org
    pause
    exit /b 1
)

echo Verificando Node.js...
node --version
if %errorlevel% neq 0 (
    echo ERROR: Node.js no encontrado. Instala Node.js desde https://nodejs.org
    pause
    exit /b 1
)

echo.
echo Configurando backend...
cd backend

echo Instalando dependencias Python...
pip install fastapi uvicorn mysql-connector-python python-multipart python-jose[cryptography] passlib[bcrypt] PyJWT

if %errorlevel% neq 0 (
    echo ERROR: No se pudieron instalar las dependencias de Python
    pause
    exit /b 1
)

echo.
echo Configurando frontend...
cd ..\frontend

echo Instalando dependencias Node.js...
npm install

if %errorlevel% neq 0 (
    echo ERROR: No se pudieron instalar las dependencias de Node.js
    pause
    exit /b 1
)

echo.
echo ================================
echo INSTALACION COMPLETA
echo ================================
echo.
echo IMPORTANTE: Configura MySQL antes de continuar
echo 1. Ejecuta el archivo backend/database.sql en MySQL
echo 2. Edita backend/main.py con tus credenciales MySQL
echo.
echo Para iniciar el sistema:
echo - Opcion 1: Ejecuta iniciar.bat
echo - Opcion 2: Manual:
echo   Backend: cd backend ^&^& python main.py
echo   Frontend: cd frontend ^&^& npm run dev
echo.
echo Usuario por defecto: admin@alquileres.com / admin123
echo.
pause