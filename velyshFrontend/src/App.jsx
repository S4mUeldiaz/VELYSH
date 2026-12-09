import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage    from "./components/auth/LoginPage.jsx";
import RegisterPage from "./components/auth/RegisterPage.jsx";
import NavbarCliente  from "./components/shared/NavbarCliente.jsx";
import NavbarAdmin    from "./components/shared/NavbarAdmin.jsx";
import Footer          from "./components/shared/Footer.jsx";
import Home           from "./components/cliente/Home.jsx";
import Catalogo from "./components/cliente/Catalogo.jsx";
import Dashboard from "./components/admin/Dashboard.jsx"
import ProductosAdmin from "./components/admin/Productos.jsx"
import Inventario from "./components/admin/Inventario.jsx"
import Pedidos from "./components/admin/Pedidos.jsx"
import Favoritos from "./components/cliente/Favoritos.jsx"
import Historial from "./components/cliente/Historial.jsx"
import DetalleProducto from "./components/cliente/DetalleProducto.jsx"
import Carrito from "./components/cliente/Carrito.jsx"
import Perfil from "./components/cliente/Perfil.jsx"
import Usuarios from './components/admin/Usuarios.jsx'
import RecuperarPassword from './components/auth/RecuperarPassword.jsx'
import RestablecerPassword from './components/auth/RestablecerPassword.jsx'
import Reportes from './components/admin/Reportes.jsx'
import Devoluciones from './components/admin/Devoluciones.jsx'
import Comprobante from './components/cliente/Comprobante.jsx'
import { getUsuarioActual, getSesion } from "./Api/api.js"

// roles: lista opcional de roles permitidos. Sin ella basta con tener sesión.
// Con ella, un usuario con otro rol se redirige a su página de inicio.
function RutaProtegida({ children, roles }) {
  const usuario = getUsuarioActual();
  if (!usuario) return <Navigate to="/login" replace />;

  const esAdmin = usuario.nombre_rol === "admin";

  if (roles && !roles.includes(usuario.nombre_rol)) {
    return <Navigate to="/home" replace />;
  }

  const navbar = esAdmin
    ? <NavbarAdmin usuario={usuario} />
    : <NavbarCliente usuario={usuario} />

  return (
    <>
      {navbar}
      {children}
      {!esAdmin && <Footer />}
    </>
  );
}

function RutaPublica({ children }) {
  const usuario = getUsuarioActual();

  const navbar = usuario?.nombre_rol === "admin"
    ? <NavbarAdmin usuario={usuario} />
    : <NavbarCliente usuario={usuario} />

  return (
    <>
      {navbar}
      {children}
      <Footer />
    </>
  );
}

function App() {
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useEffect(() => {
    getSesion()
      .catch(() => {
        sessionStorage.removeItem('usuario');
      })
      .finally(() => setCargandoSesion(false));
  }, []);

  if (cargandoSesion) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--color-bg)',
        color: 'var(--color-text-muted)',
        fontFamily: 'var(--font-main)'
      }}>
        Cargando...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"         element={<Navigate to="/home" replace />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/recuperar" element={<RecuperarPassword />} />
        <Route path="/restablecer-password" element={<RestablecerPassword />} />

        {/* Rutas cliente PÚBLICAS*/}
        <Route path="/home"         element={<RutaPublica><Home /></RutaPublica>} />
        <Route path="/catalogo"     element={<RutaPublica><Catalogo /></RutaPublica>} />
        <Route path="/producto/:id" element={<RutaPublica><DetalleProducto /></RutaPublica>} />
        <Route path="/carrito"      element={<RutaPublica><Carrito /></RutaPublica>} />

        {/* Rutas cliente PROTEGIDAS: requieren cuenta */}
        <Route path="/favoritos" element={<RutaProtegida><Favoritos /></RutaProtegida>} />
        <Route path="/historial" element={<RutaProtegida><Historial /></RutaProtegida>} />
        <Route path="/perfil"    element={<RutaProtegida><Perfil /></RutaProtegida>} />
        <Route path="/comprobante" element={<RutaProtegida><Comprobante /></RutaProtegida>} />

        {/* Rutas admin: TODAS protegidas*/}
        <Route path="/admin/inventario"   element={<RutaProtegida roles={["admin"]}><Inventario /></RutaProtegida>} />
        <Route path="/admin/pedidos"      element={<RutaProtegida roles={["admin"]}><Pedidos /></RutaProtegida>} />
        <Route path="/admin/dashboard"    element={<RutaProtegida roles={["admin"]}><Dashboard /></RutaProtegida>} />
        <Route path="/admin/productos"    element={<RutaProtegida roles={["admin"]}><ProductosAdmin /></RutaProtegida>} />
        <Route path="/admin/usuarios"     element={<RutaProtegida roles={["admin"]}><Usuarios /></RutaProtegida>} />
        <Route path="/admin/reportes"     element={<RutaProtegida roles={["admin"]}><Reportes /></RutaProtegida>} />
        <Route path="/admin/devoluciones" element={<RutaProtegida roles={["admin"]}><Devoluciones /></RutaProtegida>} />

        <Route path="*" element={<h1>Página no encontrada</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;