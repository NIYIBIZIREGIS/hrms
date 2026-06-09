import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Shield,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/positions', label: 'Positions', icon: Briefcase },
  { to: '/employees', label: 'Employees', icon: Users },
];

const adminItems = [
  { to: '/users', label: 'Users', icon: Shield },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout, canManageUsers } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const allItems = canManageUsers ? [...navItems, ...adminItems] : [...navItems, ...adminItems.filter(i => i.to === '/reports')];

  return (
    <div className="flex h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className={`bg-white border-r border-slate-200 flex-col transition-all duration-300 hidden md:flex ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        <div className="h-16 flex items-center px-4 border-b border-slate-200">
          {collapsed ? (
            <span className="text-xl font-bold text-green-600 mx-auto">H</span>
          ) : (
            <span className="text-xl font-bold text-slate-900">
              <span className="text-green-600">HRMS</span>
            </span>
          )}
          <button onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-slate-400 hover:text-slate-600"
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {allItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                  isActive ? 'bg-green-50 text-green-600' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              <item.icon size={20} className="text-green-600 flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col relative min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xl font-bold text-slate-900 md:hidden">
              <span className="text-green-600">HRMS</span>
            </span>
            <h2 className="text-base md:text-lg font-semibold text-slate-900 truncate">
              Welcome, {user?.UserName || user?.name || 'User'}
            </h2>
          </div>
          <div className="flex items-center gap-1 md:gap-3 flex-shrink-0">
            <NavLink to="/profile"
              className="flex items-center gap-1 md:gap-2 text-slate-600 hover:text-green-600 font-medium text-xs md:text-sm px-2 md:px-3 py-2 rounded-xl hover:bg-green-50 transition-colors"
            >
              <User size={16} className="md:size-[18]" />
              <span className="hidden sm:inline">My Profile</span>
            </NavLink>
            <button onClick={handleLogout}
              className="flex items-center gap-1 md:gap-2 text-red-600 hover:text-red-700 font-medium text-xs md:text-sm px-2 md:px-3 py-2 rounded-xl hover:bg-red-50 transition-colors"
            >
              <LogOut size={16} className="md:size-[18]" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-20 bg-slate-100 overflow-y-auto">
          <div className="fade-in max-w-full">
            <Outlet />
          </div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="fixed bottom-0 md:bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-center justify-around px-1 z-20 md:hidden h-14 pb-6">
          {allItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-colors min-w-0 ${
                  isActive ? 'text-green-600' : 'text-slate-500 hover:text-slate-700'
                }`
              }
            >
              <item.icon size={20} />
              <span className="text-[10px] font-medium leading-tight">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <footer className="fixed bottom-0 left-0 right-0 h-6 bg-white border-t border-slate-200 flex items-center justify-center text-[10px] text-slate-500 z-30 px-2 text-center md:absolute md:bottom-0 md:h-10 md:text-xs">
          &copy; {new Date().getFullYear()} HRMS. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default MainLayout;