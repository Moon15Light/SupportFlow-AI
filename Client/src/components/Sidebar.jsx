import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Ticket, Inbox, Flame, CheckCircle2, Users, Settings,
  X, Sparkles, Plus,
} from 'lucide-react';
import cn from '../utils/cn.js';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/tickets', label: 'All Tickets', icon: Ticket, match: (p) => p === '/tickets' },
      { to: '/tickets?assignedTo=me', label: 'My Tickets', icon: Inbox, match: (p, s) => p === '/tickets' && s.get('assignedTo') === 'me' },
      { to: '/tickets?priority=High&status=active', label: 'High Priority', icon: Flame, match: (p, s) => p === '/tickets' && s.get('priority') === 'High' },
      { to: '/tickets?status=Resolved', label: 'Resolved', icon: CheckCircle2, match: (p, s) => p === '/tickets' && s.get('status') === 'Resolved' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/agents', label: 'Agents', icon: Users, adminOnly: true },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-sm shadow-brand-600/25">
        <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
      </span>
      <div className="leading-tight">
        <p className="text-[15px] font-semibold tracking-[-0.02em] text-ink">SupportFlow</p>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-faint">AI Support Desk</p>
      </div>
    </div>
  );
}

function NavItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all duration-150',
        active
          ? 'bg-ink text-white shadow-sm shadow-slate-900/10'
          : 'text-ink-soft hover:bg-slate-100/80 hover:text-ink',
      )}
    >
      <Icon className={cn('h-[17px] w-[17px] shrink-0', active ? 'text-white' : 'text-ink-faint group-hover:text-ink-soft')} strokeWidth={2.1} />
      <span className="truncate">{item.label}</span>
    </NavLink>
  );
}

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const search = new URLSearchParams(location.search);

  const isActive = (item) => {
    if (item.match) return item.match(location.pathname, search);
    if (item.end) return location.pathname === item.to;
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-white/95 backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:translate-x-0 lg:bg-white',
          open ? 'translate-x-0 shadow-pop' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-4 pb-3 pt-5">
          <Brand />
          <button type="button" onClick={onClose} className="btn-icon lg:hidden" aria-label="Close navigation">
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="px-4 pb-3">
          <NavLink
            to="/tickets/new"
            onClick={onClose}
            className="btn-brand w-full justify-center shadow-sm shadow-brand-600/20"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            New Ticket
          </NavLink>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 pb-4 pt-2">
          {NAV_SECTIONS.map((section) => {
            const items = section.items.filter((item) => !item.adminOnly || isAdmin);
            if (!items.length) return null;
            return (
              <div key={section.label}>
                <p className="section-label mb-2 px-3">{section.label}</p>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <NavItem key={item.to} item={item} active={isActive(item)} onNavigate={onClose} />
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-line p-4">
          <div className="rounded-2xl bg-gradient-to-br from-brand-50 via-violet-50 to-white p-3.5 ring-1 ring-inset ring-brand-100">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-600" strokeWidth={2.3} />
              <p className="text-[12.5px] font-semibold text-brand-900">AI assists, humans decide</p>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-brand-700/80">
              Every AI reply is a suggestion. Nothing is sent until an agent reviews and approves it.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
