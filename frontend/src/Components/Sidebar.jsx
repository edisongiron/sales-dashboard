import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import './sidebar.css';
import { useAuth } from '../Context/AuthContext';
import logo from "../assets/logo.png"

export default function Sidebar() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const { logout, isAuthenticated, user } = useAuth();

  // Redirigir al login cuando el usuario ya no esté autenticado
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleLogout = async () => {
    await logout();
  };

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  const closeSidebar = () => {
    if (window.innerWidth < 992) {
      setIsOpen(false);
    }
  };

  const getRoleName = () => {
    if (!user?.role_id) {
      return null;
    }
    const rol = user?.role_id || user?.role_id;
    if (typeof rol === 'string') {
      return rol;
    }
    // Si es un número, mapear a nombre
    const roleMap = {
      1: 'Admin',
      2: 'Tienda',
      4: 'Proveedor'
    };
    return roleMap[rol];
  };

  // Filtrar menú según el rol del usuario
  const getMenuItems = () => {
    const roleName = getRoleName();
    const allItems = [
      {
        path: '/dashboard/estadisticas',
        icon: 'bi-bar-chart-line',
        label: 'Estadísticas',
        roles: ['Admin', 'Tienda']
      },
      {
        path: '/dashboard/ventas',
        icon: 'bi-graph-up',
        label: 'Ventas',
        roles: ['Admin', 'Tienda']
      },
      {
        path: '/dashboard/usuarios',
        icon: 'bi-people',
        label: 'Usuarios',
        roles: ['Admin']
      },
      {
        path: '/dashboard/productos',
        icon: 'bi-box-seam',
        label: 'Stock',
        roles: ['Admin', 'Proveedor', 'Tienda']
      },
      {
        path: '/dashboard/pedidos',
        icon: 'bi-bag-check',
        label: 'Pedidos',
        roles: ['Admin', 'Tienda']
      },
      {
        path: '/dashboard/calculadora',
        icon: 'bi-calculator-fill',
        label: 'Calculadora',
        roles: ['Admin', 'Tienda']
      }
    ];

    // Filtrar según rol del usuario
    return allItems.filter(item => {
      if (!roleName) return false;
      return item.roles.includes(roleName);
    });
  };

  const menuItems = getMenuItems();

  return (
    <div className="dashboard-container">
      {/* Mobile Header */}
      <div className="mobile-header">
        <button 
          className="btn btn-link text-dark mobile-toggle"
          onClick={toggleSidebar}
          aria-label="Toggle menu"
        >
          <i className="bi bi-list fs-3"></i>
        </button>
        <div className="d-flex align-items-center">
          <div 
            className="bg-light rounded-3 d-flex align-items-center justify-content-center me-2"
            style={{ width: '36px', height: '36px' }}
          >
            <img src={logo} alt="logo" />
          </div>
          <h5 className="mb-0 fw-bold">X</h5>
        </div>
      </div>

      {/* Overlay para cerrar sidebar en mobile */}
      {isOpen && <div className="sidebar-overlay" onClick={closeSidebar}></div>}

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Logo Section */}
        <div className="sidebar-header">
          <div className="d-flex align-items-center">
            <div 
              className="bg-light rounded-3 d-flex align-items-center justify-content-center me-3"
              style={{ width: '48px', height: '48px' }}
            >
              <img src={logo} alt="logo"  />
            </div>
            <div>
              <h4 className="text-white fw-bold mb-0">X</h4>
              <small className="text-white-50">Sales Dashboard</small>
            </div>
          </div>
          <button 
            className="btn btn-link text-white d-lg-none p-0"
            onClick={toggleSidebar}
            aria-label="Close menu"
          >
            <i className="bi bi-x-lg fs-4"></i>
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          <div className="mb-2">
            <small className="nav-section-title">
              MENÚ PRINCIPAL
            </small>
          </div>
          <ul className="list-unstyled">
            {menuItems.length > 0 ? (
              menuItems.map((item) => (
                <li key={item.path} className="mb-2">
                  <NavLink
                    to={item.path}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? 'active' : ''}`
                    }
                  >
                    <i className={`bi ${item.icon} fs-5 me-3`}></i>
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))
            ) : (
              <li className="text-muted-light px-2">
                <small>Sin acceso a menús. Rol: {getRoleName() || 'desconocido'}</small>
              </li>
            )}
          </ul>
        </nav>

        {/* User Section */}
        <div className="sidebar-footer">
          <div className="d-flex align-items-center mb-3 px-2">
            <div 
              className="bg-secondary rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0"
              style={{ width: '40px', height: '40px' }}
            >
              <i className="bi bi-person-fill text-white"></i>
            </div>
            <div className="flex-grow-1 min-w-0">
              <div className="text-white fw-semibold small text-truncate">{user.username}</div>
              <small className='text-muted-light'>{getRoleName(user.role_id)}</small>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="btn btn-outline-light btn-sm w-100 d-flex align-items-center justify-content-center"
          >
            <i className="bi bi-box-arrow-right me-2"></i>
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
