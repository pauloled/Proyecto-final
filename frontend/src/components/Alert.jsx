import { useEffect } from 'react';

function Alert({ message, type = 'info', onClose }) {
  useEffect(() => {
    // Auto cerrar después de 5 segundos
    const timer = setTimeout(() => {
      onClose();
    }, 5000);

    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: {
      bg: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)',
      border: '#4caf50'
    },
    error: {
      bg: 'linear-gradient(135deg, #f44336 0%, #e53935 100%)',
      border: '#f44336'
    },
    warning: {
      bg: 'linear-gradient(135deg, #ff9800 0%, #fb8c00 100%)',
      border: '#ff9800'
    },
    info: {
      bg: 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%)',
      border: '#2196f3'
    }
  };

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      zIndex: 9999,
      maxWidth: '400px',
      minWidth: '300px',
      background: colors[type].bg,
      color: 'white',
      padding: '15px 20px',
      borderRadius: '8px',
      border: `2px solid ${colors[type].border}`,
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      animation: 'slideIn 0.3s ease-out'
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <span style={{ 
          fontSize: '24px', 
          fontWeight: 'bold',
          flexShrink: 0 
        }}>
          {icons[type]}
        </span>
        <div style={{ flex: 1, whiteSpace: 'pre-line' }}>
          {message}
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'rgba(255, 255, 255, 0.3)',
            border: 'none',
            color: 'white',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            cursor: 'pointer',
            fontSize: '16px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ×
        </button>
      </div>
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

export default Alert;
