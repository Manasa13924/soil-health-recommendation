'use client';

import React from 'react';
import { Sprout, LayoutDashboard, TestTube, History, FileText, Settings, Sun, Moon } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, theme, toggleTheme }) {
  const isDark = theme === 'dark';

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analysis', label: 'Soil Analysis', icon: TestTube },
    { id: 'recommendation', label: 'Crop Recommendation', icon: Sprout },
    { id: 'history', label: 'Analysis History', icon: History },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className={`w-64 flex flex-col justify-between p-6 shrink-0 min-h-screen border-r transition-colors duration-300 ${
      isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-white border-slate-200'
    }`}>
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className={`p-2.5 rounded-2xl border ${
            isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
          }`}>
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className={`font-bold text-base leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              SoilSense AI
            </h1>
            <p className="text-[11px] text-emerald-500 font-semibold tracking-wider uppercase">Smart Agriculture</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                    : isDark
                      ? 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Controls & Theme Switcher */}
      <div className="space-y-4">
        <button
          onClick={toggleTheme}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-medium transition cursor-pointer ${
            isDark
              ? 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {isDark ? <Moon className="w-4 h-4 text-emerald-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            {isDark ? 'Dark Mode' : 'Light Mode'}
          </span>
          <span className="text-[10px] uppercase font-bold text-emerald-500">Toggle</span>
        </button>

        <div className={`p-4 rounded-2xl border ${
          isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <p className="text-[11px] font-semibold text-slate-400 mb-1">System Status</p>
          <p className="text-xs text-emerald-500 flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Ready for Python API
          </p>
        </div>
      </div>
    </aside>
  );
}