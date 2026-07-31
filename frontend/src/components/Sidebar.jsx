import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Home, 
  FileSpreadsheet, 
  LineChart, 
  BarChart2, 
  ShieldAlert, 
  Info, 
  LogOut, 
  LogIn, 
  Sun, 
  Moon,
  HomeIcon
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('theme') === 'dark' || 
    (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/predict', label: 'Predict Price', icon: Home },
    { to: '/batch', label: 'Batch Predict', icon: FileSpreadsheet },
    { to: '/compare', label: 'Model Compare', icon: LineChart },
    { to: '/eda', label: 'EDA Dashboard', icon: BarChart2 },
    { to: '/about', label: 'About Project', icon: Info },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="glass-sidebar fixed bottom-0 top-0 left-0 z-20 flex w-64 flex-col justify-between py-6 px-4 transition-all duration-300">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 pb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-400 text-white shadow-lg glow-teal">
            <HomeIcon size={20} />
          </div>
          <div>
            <h1 className="font-sans text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              Valuation AI
            </h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-500">
              System Dashboard
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive 
                  ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-l-4 border-teal-500 shadow-sm' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-slate-800/40 dark:hover:text-white'
                }
              `}
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}

          {/* Admin panel link */}
          {isAuthenticated && isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive 
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-l-4 border-rose-500 shadow-sm' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-rose-600 dark:text-gray-400 dark:hover:bg-rose-950/20 dark:hover:text-rose-400'
                }
              `}
            >
              <ShieldAlert size={18} />
              Admin Panel
            </NavLink>
          )}
        </nav>
      </div>

      {/* Sidebar Footer User Info & Theme */}
      <div className="space-y-4 border-t border-gray-200 dark:border-slate-800 pt-4">
        {/* Theme Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="flex w-full items-center justify-between rounded-xl px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800/40 transition-colors"
        >
          <span className="font-medium">Theme Mode</span>
          {darkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-800" />}
        </button>

        {/* User Account Controls */}
        {isAuthenticated ? (
          <div className="flex items-center justify-between gap-2 px-2">
            <div className="truncate">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300 truncate">{user.username}</p>
              <span className="text-[10px] uppercase font-semibold text-gray-400">{user.role}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
              title="Logout Account"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <NavLink
            to="/login"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 transition-colors"
          >
            <LogIn size={18} />
            Login / Register
          </NavLink>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
