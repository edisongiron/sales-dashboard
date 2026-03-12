import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./Context/AuthContext";
import App from "./App.jsx";
import Sidebar from "./Components/Sidebar.jsx";
import Ventas from "./Pages/Dashboard/Ventas.jsx";
import Usuarios from "./Pages/Dashboard/Usuarios.jsx";
import Productos from "./Pages/Dashboard/Productos.jsx";
import Pedidos from "./Pages/Dashboard/Pedidos.jsx";
import Calculadora from "./Pages/Dashboard/Calculadora.jsx";
import Estadisticas from "./Pages/Dashboard/Estadisticas.jsx";

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="p-5 text-center"><h1>Cargando...</h1></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function Router() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<App />} />
                
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Sidebar />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/dashboard/" replace />} />
                  <Route path="estadisticas" element={<Estadisticas />} />
                  <Route path="ventas" element={<Ventas />} />
                  <Route path="usuarios" element={<Usuarios />} />
                  <Route path="productos" element={<Productos />} />
                  <Route path="pedidos" element={<Pedidos />} />
                  <Route path="calculadora" element={<Calculadora />} />
                </Route>
                
                <Route path="*" element={<div className="p-5 text-center"><h1>Error 404</h1></div>} />
            </Routes>
        </BrowserRouter>
    )
}
