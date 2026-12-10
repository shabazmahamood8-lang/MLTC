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

export const DEFAULT_LOGO_URL = '/assets/aistudio/a31ae3f8-e7a8-431d-948e-11b4b31a4036_81634cdd.png';

export function BrandMark({ src, className = 'w-10 h-10' }: { src?: string; className?: string }) {
  return (
    <img
      src={src || DEFAULT_LOGO_URL}
      alt="Mission Language Training Center Logo"
      referrerPolicy="no-referrer"
      className={`${className} rounded-full bg-white object-contain ring-1 ring-slate-200 dark:ring-slate-700 shrink-0`}
    />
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
    { label: 'Global Immigration', to: '/global-immigration' },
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
          <Link to="/" className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 rounded">
            <BrandMark src={settings?.logoUrl} className="w-10 h-10" />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {settings?.instituteName || 'Mission Language Training Center'}
            </span>
          </Link>

          {/* Zone 2: clean single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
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

      <footer className="border-t-2 border-amber-500/70 bg-blue-950 text-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <BrandMark src={settings?.logoUrl} className="w-10 h-10" />
              <span className="font-display font-bold text-base text-white">
                {settings?.instituteName || 'Mission Language Training Center'}
              </span>
            </div>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {settings?.footerText ||
                'Mission Language Training Center, Chittagong, Bangladesh. Structured language education, online testing, and transparent student accounts.'}
            </p>
            <p className="text-xs text-slate-300">
              {settings?.address || '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.'} ·{' '}
              <span className="text-amber-300 font-mono">{settings?.phone || '01782-804921'}</span> ·{' '}
              {settings?.email || 'admissions@missionltc.edu.bd'}
            </p>
            {settings?.facebookUrl && (
              <div>
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-medium text-amber-400 hover:text-amber-300 underline underline-offset-4 transition-colors"
                >
                  Official Facebook Page
                </a>
              </div>
            )}
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-amber-400 mb-3">Programs &amp; Directory</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/courses" className="hover:text-white transition-colors">All Courses</Link></li>
              <li><Link to="/global-immigration" className="hover:text-white transition-colors">Global Immigration</Link></li>
              <li><Link to="/mentors" className="hover:text-white transition-colors">Our Mentors</Link></li>
              <li><Link to="/success-stories" className="hover:text-white transition-colors">Success Stories</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Campus</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-amber-400 mb-3">Student &amp; Staff Portal</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Student Registration</Link></li>
              {user && <li><Link to={dashboardPath} className="hover:text-white transition-colors">My Dashboard</Link></li>}
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white pt-1 transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-amber-400" />}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-blue-900 bg-slate-950/40 py-4 px-4 sm:px-6 text-xs text-slate-300">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <span className="text-white">© 2026 Mission Language Training Center. All Rights Reserved.</span>
              <span className="hidden sm:inline text-amber-500/60">•</span>
              <span className="text-slate-300">Chittagong, Bangladesh.</span>
            </div>
            <p className="text-slate-300">
              Designed &amp; Developed by{' '}
              <a
                href="https://www.facebook.com/Shabazmahamood79/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-400 hover:text-amber-300 underline decoration-amber-400/50 underline-offset-4 transition-colors"
              >
                Shabaz Mahamood
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
