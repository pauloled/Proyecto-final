@echo off
echo ================================
echo Sistema de Alquileres - INICIO
echo ================================
echo.

echo Verificando que MySQL este corriendo...
tasklist /fi "imagename eq mysqld.exe" 2>nul | find /i "mysqld.exe" >nul
if %errorlevel% neq 0 (
    echo ATENCION: MySQL no detectado. Asegurate de que este corriendo.
    echo.
)

echo Iniciando backend...
start /b cmd /c "cd backend && python main.py"

echo Esperando que el backend inicie...
timeout /t 5 /nobreak > nul

echo Iniciando frontend...
start /b cmd /c "cd frontend && npm run dev"

echo.
echo ================================
echo SISTEMA INICIADO
echo ================================
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173 (o 5174 si 5173 esta ocupado)
echo.
echo USUARIOS DEL SISTEMA:
echo - Administradores: Acceso completo
echo - Empleados: Funciones operativas
echo.
echo Usuario admin por defecto:
echo Email: admin@alquileres.com / Password: admin123
echo.
echo Presiona cualquier tecla para abrir login...
pause > nul

echo Abriendo navegador en pagina de login...
start http://localhost:5173

echo.
echo Para cerrar el sistema:
echo 1. Cierra esta ventana
echo 2. O presiona Ctrl+C en las ventanas del backend/frontend
echo.
echo Presiona cualquier tecla para salir...
pause > nul