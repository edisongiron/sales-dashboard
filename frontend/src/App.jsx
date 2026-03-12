import { useEffect } from 'react'
import styles from './login.module.css'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './Context/AuthContext'
import Swal from 'sweetalert2';

function App() {
  
  let navigate = useNavigate();
  const { isAuthenticated, isLoading, validateSession } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}users/login`, {
        username: e.target.emailForm.value,
        password: e.target.passwordForm.value
      }, { withCredentials: true});

      await validateSession();
      navigate('/dashboard')
      return
    }
    catch (error) {
      Swal.fire({
        title: 'Error de autenticación',
        text: error.response?.data?.message || 'No se pudo iniciar sesión. Por favor, verifica tus credenciales.',
        icon: 'error',
        background: '#1B2241',
        confirmButtonColor: '#4A90E2',
        color: '#FFFFFF'
      });
      return;
    }

  }

  // Si ya está autenticado, redirigir al dashboard
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, isLoading, navigate]);

  return (
    <>
      <div className={styles['login-card-container']}>
        <div className={styles['login-card']}>
          <div className={styles['login-card-header']}>
            <h1>X</h1>
            <div>Por favor inicie sesión para continuar.</div>
          </div>
          <form onSubmit={handleSubmit} className={styles['login-card-form']}>
            <div className={styles['form-item']}>
              <span className={`material-symbols-rounded ${styles['form-item-icon']}`}>mail</span>
              <input
                type="text"
                placeholder="Nombre de usuario"
                id="emailForm"
                autoFocus
                required
              />
            </div>
            <div className={styles['form-item']}>
              <span className={`material-symbols-rounded ${styles['form-item-icon']}`}>lock</span>
              <input
                type="password"
                placeholder="Contraseña"
                id="passwordForm"
                required
              />
            </div>

            <button type="submit">Iniciar sesión</button>
          </form>
        </div>
      </div>
    </>
  )
}

export default App
