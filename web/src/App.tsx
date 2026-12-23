import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'

import Shell from './components/layout/Shell'
import AuthCallback from './pages/AuthCallback'
import Ajustes from './pages/Ajustes'
import Cartoes from './pages/Cartoes'
import Fixos from './pages/Fixos'
import Home from './pages/Home'
import Login from './pages/Login'
import ResetPassword from './pages/ResetPassword'
import Variaveis from './pages/Variaveis'
import { useAuth } from './state/auth'
import { CelebrationProvider } from './state/celebration'
import { FinanceProvider } from './state/finance'
import { LaunchProvider } from './state/launch'
import { ToastProvider } from './state/toast'

/** So passa quem esta logado; os dados e os efeitos so existem daqui para dentro. */
function Protegida() {
  const { user, carregando, recuperandoSenha } = useAuth()
  const local = useLocation()

  if (carregando) {
    return (
      <div className="splash" role="status" aria-label="Carregando">
        <div className="spinner" />
      </div>
    )
  }

  if (recuperandoSenha) return <Navigate to="/reset-password" replace />
  if (!user) return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />

  return (
    <FinanceProvider>
      <ToastProvider>
        <CelebrationProvider>
          <LaunchProvider>
            <Outlet />
          </LaunchProvider>
        </CelebrationProvider>
      </ToastProvider>
    </FinanceProvider>
  )
}

export default function App() {
  const local = useLocation()

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* O endereco do app antigo: o atalho do iPhone aponta para ele. */}
      <Route path="/home" element={<Navigate to={`/${local.search}`} replace />} />
      <Route element={<Protegida />}>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/cartoes" element={<Cartoes />} />
          <Route path="/fixos" element={<Fixos />} />
          <Route path="/variaveis" element={<Variaveis />} />
          <Route path="/ajustes" element={<Ajustes />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
