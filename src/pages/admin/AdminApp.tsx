import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { Icon, CrownMark, type IconName } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { AuthProvider, useAuth } from '../../context/AuthContext'
import { useSettings } from '../../context/SettingsContext'
import { userMessage } from '../../lib/errors'
import { useSeo } from '../../lib/seo'

const Dashboard = lazy(() => import('./DashboardPage'))
const Products = lazy(() => import('./ProductsPage'))
const ProductForm = lazy(() => import('./ProductFormPage'))
const Categories = lazy(() => import('./CategoriesPage'))
const Attributes = lazy(() => import('./AttributesPage'))
const Inventory = lazy(() => import('./InventoryPage'))
const Orders = lazy(() => import('./OrdersPage'))
const OrderDetail = lazy(() => import('./OrderDetailPage'))
const Settings = lazy(() => import('./SettingsPage'))
const DataRequests = lazy(() => import('./DataRequestsPage'))
const Team = lazy(() => import('./TeamPage'))

export default function AdminApp() {
  return (
    <AuthProvider>
      <AdminRoutes />
    </AuthProvider>
  )
}

function AdminRoutes() {
  const { session, loading, isStaff, isAdmin } = useAuth()
  const { storeName } = useSettings()
  useSeo({ title: 'Panel administrativo', noindex: true }, storeName)

  if (loading) return <PageLoader label="Verificando sesión…" />
  if (!session) return <LoginPage />
  if (!isStaff) return <NoAccess />

  return (
    <AdminShell>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<Products />} />
          <Route path="productos/nuevo" element={<ProductForm />} />
          <Route path="productos/:id" element={<ProductForm />} />
          <Route path="categorias" element={<Categories />} />
          <Route path="tallas-y-colores" element={<Attributes />} />
          <Route path="inventario" element={<Inventory />} />
          <Route path="pedidos" element={<Orders />} />
          <Route path="pedidos/:id" element={<OrderDetail />} />
          {isAdmin && <Route path="configuracion" element={<Settings />} />}
          {isAdmin && <Route path="datos-personales" element={<DataRequests />} />}
          {isAdmin && <Route path="equipo" element={<Team />} />}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    </AdminShell>
  )
}

const NAV: { to: string; label: string; icon: IconName; admin?: boolean }[] = [
  { to: '/admin', label: 'Resumen', icon: 'home' },
  { to: '/admin/pedidos', label: 'Pedidos', icon: 'receipt' },
  { to: '/admin/productos', label: 'Productos', icon: 'tag' },
  { to: '/admin/inventario', label: 'Inventario', icon: 'box' },
  { to: '/admin/categorias', label: 'Categorías', icon: 'layers' },
  { to: '/admin/tallas-y-colores', label: 'Tallas y colores', icon: 'grid' },
  { to: '/admin/configuracion', label: 'Configuración', icon: 'settings', admin: true },
  { to: '/admin/datos-personales', label: 'Datos personales', icon: 'shield', admin: true },
  { to: '/admin/equipo', label: 'Equipo', icon: 'user', admin: true },
]

function AdminShell({ children }: { children: React.ReactNode }) {
  const { session, role, isAdmin, signOut } = useAuth()
  const { storeName } = useSettings()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="Panel">
      {NAV.filter((n) => !n.admin || isAdmin).map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/admin'}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <Icon name={n.icon} size={18} /> {n.label}
        </NavLink>
      ))}
    </nav>
  )

  const sidebar = (
    <div className="flex h-full flex-col bg-ink py-5 text-white">
      <div className="mb-6 flex items-center gap-2 px-6">
        <CrownMark size={20} className="text-royal" />
        <span className="font-bold">{storeName}</span>
      </div>
      {nav}
      <div className="mt-6 space-y-1 border-t border-white/10 px-3 pt-4">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/65 hover:text-white">
          <Icon name="external" size={18} /> Ver tienda
        </a>
        <p className="truncate px-3 pt-2 text-xs text-white/45" title={session?.user.email}>
          {session?.user.email} · {role === 'admin' ? 'Administrador' : 'Personal'}
        </p>
        <button type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/65 hover:text-white">
          <Icon name="logout" size={18} /> Cerrar sesión
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[#f6f6f4] lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">{sidebar}</aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="-ml-1 rounded-md p-2 hover:bg-ink/5" aria-label="Abrir menú del panel">
          <Icon name="menu" />
        </button>
        <span className="font-bold">{storeName} · Panel</span>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade" role="dialog" aria-modal="true" aria-label="Menú del panel">
            {sidebar}
          </div>
        </div>
      )}
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  )
}

function LoginPage() {
  const { signIn } = useAuth()
  const { storeName } = useSettings()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email.trim() || !password) {
      setError('Escribe tu correo y contraseña.')
      return
    }
    setSending(true)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setError(userMessage(err, 'No fue posible iniciar sesión.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-2xl" noValidate>
        <CrownMark size={28} className="text-royal" />
        <h1 className="mt-4 text-2xl font-bold">Panel de {storeName}</h1>
        <p className="mt-1 text-sm text-graphite">Acceso solo para personal autorizado.</p>
        {error && (
          <p className="mt-5 rounded-md bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 space-y-4">
          <TextField label="Correo" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField label="Contraseña" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" loading={sending} className="mt-6 w-full" size="lg">
          Ingresar
        </Button>
      </form>
    </main>
  )
}

function NoAccess() {
  const { signOut, session } = useAuth()
  const navigate = useNavigate()
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">Sin permisos de acceso</h1>
        <p className="mt-2 text-graphite">
          La cuenta {session?.user.email} no tiene permisos para el panel. Pide a un administrador que te asigne un rol.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate('/')}>Ir a la tienda</Button>
          <Button onClick={signOut}>Cerrar sesión</Button>
        </div>
      </div>
    </main>
  )
}
