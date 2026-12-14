import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';

const TITLES = [
  { test: /^\/dashboard/, title: 'Dashboard', subtitle: 'Live support performance across your workspace' },
  { test: /^\/tickets\/new/, title: 'Create Ticket', subtitle: 'AI will classify the ticket automatically' },
  { test: /^\/tickets\/[^/]+/, title: 'Ticket Details', subtitle: 'Conversation, AI analysis and activity' },
  { test: /^\/tickets/, title: 'Tickets', subtitle: 'Search, filter and manage support requests' },
  { test: /^\/agents/, title: 'Agent Management', subtitle: 'Team accounts, roles and workload' },
  { test: /^\/settings/, title: 'Settings', subtitle: 'Workspace preferences and AI configuration' },
  { test: /^\/profile/, title: 'Profile', subtitle: 'Your account and security' },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = TITLES.find((t) => t.test.test(location.pathname)) || { title: 'SupportFlow AI', subtitle: '' };

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-[264px]">
        <Navbar onMenuClick={() => setSidebarOpen(true)} title={meta.title} subtitle={meta.subtitle} />
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
