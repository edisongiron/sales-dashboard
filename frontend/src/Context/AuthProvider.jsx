import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Valida la sesión actual del usuario
   * Se ejecuta solo UNA VEZ al montar el componente
   */
  useEffect(() => {
    const validateSession = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}users/me`, {
          withCredentials: true
        });
        setUser(response.data);
        setIsAuthenticated(true);
      } catch (error) {
        console.log(error);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    validateSession();
  }, []); // Se ejecuta solo cuando monta el componente

  /**
   * Función para re-validar la sesión manualmente si es necesario
   */
  const validateSessionManual = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}users/me`, {
        withCredentials: true
      });
      setUser(response.data);
      setIsAuthenticated(true);
    } catch (error) {
      console.log(error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Cierra la sesión del usuario
   */
  const logout = useCallback(async () => {
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}users/logout`, {}, {
        withCredentials: true
      });
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      localStorage.clear();
      sessionStorage.clear();
    }
  }, []);

  const value = {
    user,
    isAuthenticated,
    isLoading,
    logout,
    validateSession: validateSessionManual
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
