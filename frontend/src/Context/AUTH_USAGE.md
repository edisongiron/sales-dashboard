# Sistema de Autenticación con React Context

## Descripción General

El proyecto ahora usa **React Context API** para manejar la autenticación y sesión de usuarios. Esto reemplaza el anterior sistema de `ProtectedRoute`.

## Arquitectura

### 1. **AuthProvider** (`Context/AuthProvider.jsx`)
- Componente que envuelve toda la aplicación (en `main.jsx`)
- Valida la sesión al cargar la app
- Proporciona datos de usuario y funciones de logout
- Se ejecuta una sola vez al iniciar la app

### 2. **AuthContext** (`Context/AuthContext.jsx`)
- Define el contexto y el hook `useAuth()`
- Proporciona acceso a datos de autenticación en cualquier componente

### 3. **Router** (`Router.jsx`)
- Usa el hook `useAuth()` para proteger las rutas
- El componente `ProtectedRoute` ahora está dentro de Router.jsx
- No necesitas archivo separado de ProtectedRoute

## Cómo Usar

### En componentes que necesitan datos del usuario:

```jsx
import { useAuth } from './Context/AuthContext';

function MiComponente() {
  const { user, isAuthenticated, logout } = useAuth();

  // user contiene los datos del usuario: { id, username, email, rol, ... }
  // isAuthenticated es true si hay sesión activa
  // logout() cierra la sesión

  return (
    <div>
      <p>Bienvenido, {user?.username}</p>
      <button onClick={logout}>Cerrar sesión</button>
    </div>
  );
}
```

### En componentes que solo necesitan saber si el usuario está autenticado:

```jsx
import { useAuth } from './Context/AuthContext';

function MiComponente() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <div>No estás autenticado</div>;
  }

  return <div>Contenido protegido</div>;
}
```

## Valores disponibles en useAuth()

```javascript
const {
  user,              // null o { id, username, email, rol, ... }
  isAuthenticated,   // true/false
  isLoading,         // true mientras se valida la sesión
  logout,            // función para cerrar sesión
  validateSession    // función para re-validar la sesión (si es necesario)
} = useAuth();
```

## Ejemplo completo en un componente

```jsx
import { useAuth } from '../Context/AuthContext';

export default function Header() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  return (
    <header>
      <h1>Sistema X</h1>
      {user && (
        <div>
          <span>Hola, {user.username} ({user.rol})</span>
          <button onClick={logout}>Salir</button>
        </div>
      )}
    </header>
  );
}
```

## Ventajas sobre el anterior sistema

✅ No necesitas ProtectedRoute en cada página
✅ Acceso a datos del usuario en cualquier componente
✅ Validación de sesión centralizada
✅ Reutilizable en toda la app con `useAuth()`
✅ Código más limpio y mantenible

## Rutas protegidas

Las rutas bajo `/dashboard` están protegidas. Si no hay sesión activa, se redirige a `/` (login).

El flujo es:
1. Usuario intenta acceder a `/dashboard`
2. `ProtectedRoute` verifica `isAuthenticated`
3. Si es false, redirige a `/`
4. Si es true, muestra el componente

## Logout

Para cerrar sesión desde cualquier componente:

```jsx
const { logout } = useAuth();

const handleLogout = async () => {
  await logout();
  // El usuario será redirigido automáticamente a login
};
```

## Notas importantes

- El `AuthProvider` debe estar por fuera del `BrowserRouter` (o al menos envolverlo completamente)
- Actualmente está en `main.jsx`, lo que es el lugar correcto
- No necesitas pasar props de usuario manualmente, todo se maneja con el hook
- El contexto se valida en `AuthProvider.jsx` en el `useEffect`, una sola vez al cargar
