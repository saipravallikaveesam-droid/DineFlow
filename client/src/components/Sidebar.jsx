import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, User, Shield, Info, HelpCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();

  const links = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <aside
      className={`fixed md:sticky top-[73px] left-0 h-[calc(100vh-73px)] w-64 glass border-r border-slate-800 transition-transform duration-300 z-30 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
    >
      <div className="p-6 flex flex-col h-full justify-between">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block mb-4">
              Menu
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                        ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                        : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {user && (
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block mb-4">
                User Details
              </span>
              <div className="px-3 space-y-2">

                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-800/80 pt-4 flex flex-col gap-2">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-2 text-xs text-slate-500 hover:text-slate-300 transition-colors px-3"
          >
            <HelpCircle size={14} />
            <span>GitHub Documentation</span>
          </a>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
