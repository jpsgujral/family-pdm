import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  LayoutDashboard,
  FileText,
  Users,
  Bell,
  Shield,
  Plus,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type NavTab = 'dashboard' | 'documents' | 'family' | 'notifications' | 'access';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  unreadCount: number;
  onAddDocument: () => void;
  onRefresh?: () => Promise<void> | void;
  children: React.ReactNode;
}

export function Layout({ activeTab, onTabChange, unreadCount, onAddDocument, onRefresh, children }: LayoutProps) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isNative = Capacitor.isNativePlatform();

  const handleManualRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 400);
    }
  };

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'family', label: 'Family', icon: Users },
    { id: 'notifications', label: 'Alerts', icon: Bell, badge: unreadCount },
    { id: 'access', label: 'Access', icon: Shield },
  ];

  const handleSelectTab = (tab: NavTab) => {
    onTabChange(tab);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-50/50 flex flex-col">
      {/* Unified Top Bar (Desktop & Mobile) */}
      <header
        className={`sticky top-0 z-30 bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 text-white px-4 sm:px-6 pb-3 flex items-center justify-between shadow-md ${
          isNative ? 'pt-[max(env(safe-area-inset-top),2.25rem)]' : 'pt-[max(env(safe-area-inset-top),0.75rem)]'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="p-2 -ml-2 rounded-xl text-white/90 hover:bg-white/15 active:bg-white/25 transition cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <span className="font-bold text-white text-base block leading-tight">FamilyVault</span>
              <span className="text-[11px] text-blue-100 hidden sm:block leading-tight">
                Personal Document Manager
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onAddDocument}
            className="px-3 sm:px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Document</span>
            <span className="sm:hidden">Add</span>
          </button>

          <button
            type="button"
            onClick={handleManualRefresh}
            title="Sync now"
            aria-label="Sync now"
            className="p-2 rounded-xl text-white/90 hover:bg-white/15 cursor-pointer"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('notifications')}
            aria-label="Notifications"
            className="relative p-2 rounded-xl text-white/90 hover:bg-white/15 cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-indigo-700" />
            )}
          </button>

          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-xl text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Slide-Over Burger Drawer (Desktop & Mobile) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          />

          <aside
            className={`relative z-10 w-72 max-w-[82vw] bg-slate-900 text-white flex flex-col h-full shadow-2xl ${
              isNative ? 'pt-[max(env(safe-area-inset-top),1.75rem)]' : ''
            }`}
          >
            <div className="p-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="font-bold text-base truncate">FamilyVault</h1>
                  <p className="text-xs text-slate-400 truncate">Personal Doc Manager</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAddDocument();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Document
              </button>
            </div>

            <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
                      active ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </span>
                    {item.badge ? (
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-500 text-white">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-700 flex items-center justify-center text-xs font-bold uppercase">
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{user?.name}</p>
                  <p className="text-xs text-slate-400 truncate capitalize">{user?.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Full-Width Main Content */}
      <main className="flex-1 pb-8">
        <div className="max-w-6xl mx-auto p-4 sm:p-6">
          {activeTab !== 'dashboard' && (
            <div className="mb-4">
              <button
                type="button"
                onClick={() => handleSelectTab('dashboard')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60 text-slate-700 hover:text-indigo-700 text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Home
              </button>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
