import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../services/auth';
import ProfileModal from './ProfileModal';
import NotificationBell from './NotificationBell';
import InstallBanner from './InstallBanner';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },

  { path: '/products', label: 'Aids', icon: '📦' },
  { path: '/leads', label: 'Clientes Prováveis', icon: '🎯' },
  { path: '/kpi', label: 'Métricas KPI', icon: '📈' },
  { path: '/adaptations', label: 'Adaptações', icon: '🦻' },
  { path: '/devolucoes', label: 'Devoluções', icon: '↩️' },
  { path: '/alertas', label: 'Alertas', icon: '🔔' },
  { path: '/fichas-tecnicas', label: 'Fichas Técnicas', icon: '📋' },
  { path: '/marketing', label: 'Marketing', icon: '📢' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const sidebar = (
    <aside className="w-64 bg-gray-900 text-white flex flex-col h-full">
      <div className="p-4 md:p-6 border-b border-gray-700 flex items-center justify-between">
        <h1 className="text-lg md:text-xl font-bold">CRM Vendas AA</h1>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden text-gray-400 hover:text-white text-xl"
        >
          ✕
        </button>
      </div>

      <div className="p-4 border-b border-gray-700 flex items-center gap-3">
        <button onClick={() => { setShowProfile(true); setSidebarOpen(false); }} className="flex-shrink-0">
          {user?.avatarUrl && !imgError ? (
            <img
              src={user.avatarUrl}
              alt="avatar"
              onError={() => setImgError(true)}
              onLoad={() => setImgError(false)}
              className="w-10 h-10 rounded-full object-cover object-center border-2 border-blue-500"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}
        </button>
        <div className="min-w-0">
          <button
            onClick={() => { setShowProfile(true); setSidebarOpen(false); }}
            className="text-sm font-medium hover:text-blue-400 truncate block text-left w-full"
          >
            {user?.name || 'Utilizador'}
          </button>
          <span className="text-xs text-gray-400 truncate block">{user?.email}</span>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {[...navItems, ...(user?.role === 'admin' ? [{ path: '/utilizadores', label: 'Utilizadores', icon: '👤' }] : [])].map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="w-full text-left text-sm text-red-400 hover:text-red-300"
        >
          Sair
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Desktop sidebar */}
      <div className="hidden md:flex md:flex-col md:flex-shrink-0">
        {sidebar}
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out md:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebar}
      </div>

      {/* Main content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <div className="flex items-center gap-3 bg-white border-b px-4 py-2 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden text-gray-700 hover:text-gray-900 text-2xl"
          >
            ☰
          </button>
          <h1 className="font-bold text-lg truncate flex-1">CRM Vendas AA</h1>
          <NotificationBell />
        </div>

        <div className="flex-1 p-3 md:p-8 overflow-auto">
          <Outlet />
        </div>
      </main>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      <InstallBanner />
    </div>
  );
}
