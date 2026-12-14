import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, LogOut, User, Settings, ChevronDown, Plus } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ onMenuClick, title, subtitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onNewTicketPage = location.pathname === '/tickets/new';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenuClick} className="btn-icon lg:hidden" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          {title && <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h1>}
          {subtitle && <p className="truncate text-xs text-ink-muted">{subtitle}</p>}
        </div>

        {!onNewTicketPage && (
          <Link to="/tickets/new" className="btn-secondary btn-sm hidden sm:inline-flex">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            New Ticket
          </Link>
        )}

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl p-1 pr-1.5 transition-colors hover:bg-slate-100"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <Avatar name={user?.name || ''} size="sm" />
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-[130px] truncate text-[13px] font-semibold leading-tight text-ink">
                {user?.name}
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-wide text-ink-faint">
                {user?.role === 'ADMIN' ? 'Administrator' : 'Support Agent'}
              </span>
            </span>
            <ChevronDown className={`hidden h-4 w-4 text-ink-faint transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 origin-top-right animate-scale-in overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-pop"
            >
              <div className="border-b border-line px-3 pb-2.5 pt-1.5">
                <p className="truncate text-[13px] font-semibold text-ink">{user?.name}</p>
                <p className="truncate text-xs text-ink-muted">{user?.email}</p>
              </div>
              <div className="pt-1.5">
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink"
                >
                  <User className="h-4 w-4 text-ink-faint" /> Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink"
                >
                  <Settings className="h-4 w-4 text-ink-faint" /> Settings
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] font-medium text-danger-600 transition-colors hover:bg-danger-50"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
