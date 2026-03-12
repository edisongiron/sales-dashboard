import { createContext, useContext } from 'react';

/**
 * AuthContext - Contexto para manejar la autenticación y sesión del usuario
 * 
 * Valores disponibles:
 * - user: objeto con datos del usuario autenticado
 * - isAuthenticated: booleano indicando si hay sesión activa
 * - isLoading: booleano indicando si se está validando la sesión
 * - logout: función para cerrar sesión
 */
export const AuthContext = createContext();

/**
 * Hook personalizado para acceder al contexto de autenticación
 * Uso: const { user, isAuthenticated, logout } = useAuth();
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};
