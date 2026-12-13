import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { ProductRouteSkeleton } from './components/store/ProductTransition'
import { PageLoader } from './components/ui/Spinner'
import { ConsentProvider } from './context/ConsentContext'
import { CartProvider } from './context/CartContext'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './context/ToastContext'
import { StoreLayout } from './layouts/StoreLayout'
import { isSupabaseConfigured } from './lib/env'
import { HomePage } from './pages/store/HomePage'
import { SetupRequiredPage } from './pages/SetupRequiredPage'
import { RouteError } from './pages/RouteError'

// La tienda pública carga al instante; el resto se divide en fragmentos (code splitting).
const CatalogPage = lazy(() => import('./pages/store/CatalogPage'))
const ProductPage = lazy(() => import('./pages/store/ProductPage'))
const CartPage = lazy(() => import('./pages/store/CartPage'))
const CheckoutPage = lazy(() => import('./pages/store/CheckoutPage'))
const OrderPlacedPage = lazy(() => import('./pages/store/OrderPlacedPage'))
const LegalPage = lazy(() => import('./pages/legal/LegalPage'))
const DataRequestPage = lazy(() => import('./pages/legal/DataRequestPage'))
const NotFoundPage = lazy(() => import('./pages/store/NotFoundPage'))

// Panel administrativo: un bundle independiente que la tienda nunca descarga.
const AdminApp = lazy(() => import('./pages/admin/AdminApp'))

const withSuspense = (node: React.ReactNode) => <Suspense fallback={<PageLoader />}>{node}</Suspense>

const router = createBrowserRouter([
  {
    path: '/',
    element: <StoreLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'tienda', element: withSuspense(<CatalogPage />) },
      { path: 'nuevo', element: withSuspense(<CatalogPage preset="new" />) },
      { path: 'ofertas', element: withSuspense(<CatalogPage preset="sale" />) },
      { path: 'categoria/:category', element: withSuspense(<CatalogPage />) },
      { path: 'categoria/:category/:subcategory', element: withSuspense(<CatalogPage />) },
      { path: 'producto/:slug', element: <Suspense fallback={<ProductRouteSkeleton />}><ProductPage /></Suspense> },
      { path: 'carrito', element: withSuspense(<CartPage />) },
      { path: 'checkout', element: withSuspense(<CheckoutPage />) },
      { path: 'pedido/:orderNumber', element: withSuspense(<OrderPlacedPage />) },
      { path: 'legal/:doc', element: withSuspense(<LegalPage />) },
      { path: 'datos-personales', element: withSuspense(<DataRequestPage />) },
      { path: 'privacidad', element: <Navigate to="/legal/privacidad" replace /> },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  { path: '/admin/*', element: withSuspense(<AdminApp />), errorElement: <RouteError /> },
])

export default function App() {
  if (!isSupabaseConfigured) return <SetupRequiredPage />
  return (
    <ToastProvider>
      <SettingsProvider>
        <ConsentProvider>
          <CartProvider>
            <RouterProvider router={router} />
          </CartProvider>
        </ConsentProvider>
      </SettingsProvider>
    </ToastProvider>
  )
}
