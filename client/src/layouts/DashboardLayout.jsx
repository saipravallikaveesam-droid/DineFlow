import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-slate-100">
      {/* Top Navigation */}
      <Navbar onToggleSidebar={toggleSidebar} />

      <div className="flex flex-1 relative">
        {/* Left Drawer / Navigation */}
        <Sidebar isOpen={sidebarOpen} />

        {/* Backdrop for mobile sidebar */}
        {sidebarOpen && (
          <div
            onClick={toggleSidebar}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-20 md:hidden"
          ></div>
        )}

        {/* Content Pane */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
