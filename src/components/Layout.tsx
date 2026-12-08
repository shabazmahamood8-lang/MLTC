import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface SiteSettingsSummary {
  instituteName?: string;
  logoUrl?: string;
  phone?: string;
  email?: string;
  address?: string;
  facebookUrl?: string;
  footerText?: string;
}

export function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0 text-blue-900 dark:text-blue-400" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="8" stroke="currentColor" strokeWidth="2" />
      <path d="M9 24V12l9 5 9-5v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 17v9" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PublicLayout({
  children,
  settings,
}: {
  children: React.ReactNode;
  settings?: SiteSettingsSummary | null;
}) {
  const { user, bootstrapStatus, theme, toggleTheme } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const dashboardPath =
    user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'accountant'
      ? '/admin'
      : user?.role === 'mentor'
        ? '/mentor'
        : '/student';

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Courses', to: '/courses' },
    { label: 'Mentors', to: '/mentors' },
    { label: 'Success Stories', to: '/success-stories' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!bootstrapStatus.hasAdmin && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 text-sm text-amber-900 dark:text-amber-200">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <span>Initial setup required: claim the Super Admin account to manage courses, batches, and website content.</span>
            <Link
              to="/admin-setup"
              className="px-3 py-1 bg-amber-900 text-white dark:bg-amber-600 rounded-md text-xs font-medium whitespace-nowrap shrink-0 hover:opacity-90"
            >
              Complete Admin Setup
            </Link>
          </div>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 rounded">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Institute Logo" referrerPolicy="no-referrer" className="w-8 h-8 rounded object-cover" />
            ) : (
              <BrandMark />
            )}
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {settings?.instituteName || 'Mission Language Training Center'}
            </span>
          </Link>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-blue-900 text-blue-900 dark:border-blue-400 dark:text-blue-400'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? dashboardPath : '/login'}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-blue-900 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Dashboard' : 'Portal Login'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <Link
                to={user ? dashboardPath : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-900 text-white dark:bg-blue-600"
              >
                {user ? 'Open Dashboard' : 'Login / Register'}
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                aria-label="Toggle dark mode"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                {settings?.instituteName || 'Mission Language Training Center'}
              </span>
            </div>
            <p className="text-sm max-w-md leading-relaxed">
              {settings?.footerText ||
                'Mission Language Training Center, Chittagong, Bangladesh. Structured language education, online testing, and transparent student accounts.'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings?.address || 'Chittagong, Bangladesh'} · {settings?.phone || '+880 1800-000000'} ·{' '}
              {settings?.email || 'admissions@missionltc.edu.bd'}
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-3">Programs & Directory</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/courses" className="hover:text-slate-900 dark:hover:text-white">All Courses</Link></li>
              <li><Link to="/mentors" className="hover:text-slate-900 dark:hover:text-white">Our Mentors</Link></li>
              <li><Link to="/success-stories" className="hover:text-slate-900 dark:hover:text-white">Success Stories</Link></li>
              <li><Link to="/contact" className="hover:text-slate-900 dark:hover:text-white">Contact Campus</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-3">Student & Staff Portal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-slate-900 dark:hover:text-white">Student Registration</Link></li>
              {user && <li><Link to={dashboardPath} className="hover:text-slate-900 dark:hover:text-white">My Dashboard</Link></li>}
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white pt-1"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200 dark:border-slate-800 py-4 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>© {new Date().getFullYear()} {settings?.instituteName || 'Mission Language Training Center'}. Chittagong, Bangladesh.</span>
            {settings?.facebookUrl && (
              <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="hover:underline">
                Official Facebook Page
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
