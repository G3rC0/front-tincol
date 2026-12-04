/**
 * App.jsx — Tienda Colmena
 *
 * Árbol de providers (de afuera hacia adentro):
 *   BrowserRouter → AuthProvider → CartProvider → Layout + Rutas
 *
 * AuthProvider va por fuera de CartProvider porque el carrito
 * podría necesitar saber en el futuro si el usuario está autenticado.
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

import Navbar  from './components/Navbar'
import Footer  from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'

import HomePage          from './pages/HomePage'
import CatalogPage       from './pages/CatalogPage'
import ProductDetailPage from './pages/ProductDetailPage'
import CartPage          from './pages/CartPage'
import AuthPage          from './pages/AuthPage'
import NotFoundPage      from './pages/NotFoundPage'

import AdminLayout          from './pages/admin/AdminLayout'
import AdminDashboardPage   from './pages/admin/AdminDashboardPage'
import AdminProductsPage    from './pages/admin/AdminProductsPage'
import AdminProductFormPage from './pages/admin/AdminProductFormPage'
import AdminCategoriesPage  from './pages/admin/AdminCategoriesPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          {/* Navbar es sticky — siempre visible en todas las rutas */}
          <Navbar />

          {/* Contenido principal de cada ruta */}
          <main>
            <Routes>
              <Route path="/"             element={<HomePage />} />
              <Route path="/catalogo"     element={<CatalogPage />} />
              <Route path="/producto/:id" element={<ProductDetailPage />} />
              <Route path="/carrito"      element={<CartPage />} />
              <Route path="/auth"         element={<AuthPage />} />

              {/* ── Panel de administración (admin y vendedor) ── */}
              <Route element={<ProtectedRoute allow={['admin', 'vendedor']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />

                  {/* Solo admin: todo lo que va aquí dentro queda protegido */}
                  <Route element={<ProtectedRoute allow={['admin']} />}>
                    <Route path="productos"            element={<AdminProductsPage />} />
                    <Route path="productos/nuevo"      element={<AdminProductFormPage />} />
                    <Route path="productos/:id/editar" element={<AdminProductFormPage />} />
                    <Route path="categorias"           element={<AdminCategoriesPage />} />
                  </Route>

                  {/* Los demás módulos se agregan aquí en los siguientes pasos */}
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>

          <Footer />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}