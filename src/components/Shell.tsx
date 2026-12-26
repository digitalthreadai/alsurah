import { useEffect } from 'react';
import { Link, NavLink, Outlet, Navigate, useLocation } from 'react-router-dom';
import { BookOpen, CalendarCheck, Gamepad2, Settings } from 'lucide-react';
import { PlaceIcon } from './worlds/icons';
import { useProfile } from '@/store/app';
import { player } from '@/lib/audio';
import { Logo, StarTile } from './Mosaic';

const NAV = [
  { to: '/today', label: 'Today', icon: CalendarCheck }, { to: '/surahs', label: 'Surahs', icon: BookOpen },
  { to: '/practice', label: 'Practice', icon: Gamepad2 }, { to: '/wall', label: 'Progress', icon: PlaceIcon },
];
export function Shell() {
  const profile = useProfile(), { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); return () => player.stop(); }, [pathname]);
  // Lessons, revision and games fill the screen, with one clear way out.
  const focus = /^\/(learn|revise|practice\/\w+)(\/|$)/.test(pathname);
  if (!profile) return <Navigate to="/start" replace />;
  return (
    <div className={focus ? 'min-h-dvh pb-8' : 'min-h-dvh pb-24 md:pb-0 md:pl-60'}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-slab focus:p-3" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      {!focus && <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-slab p-4 md:flex">
        <Link to="/" className="mb-8 flex items-center gap-2.5 px-2 pt-2 text-2xl font-semibold"><Logo />Al Surah</Link>
        <nav aria-label="Main" className="grid gap-1.5">
          {NAV.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-2xl px-4 font-semibold ${isActive ? 'bg-accent-wash text-accent' : 'text-soft hover:bg-plaster'}`}><Icon size={22} />{label}</NavLink>)}
        </nav>
        <Link to="/settings" className="mt-auto flex items-center gap-3 rounded-2xl p-2.5 hover:bg-plaster"><StarTile glaze={profile.glaze} size={42}>{[...profile.name][0]}</StarTile><span className="min-w-0 flex-1"><b className="block truncate font-semibold">{profile.name}</b><span className="text-sm text-soft">Settings</span></span></Link>
      </aside>}
      {!focus && <header className="no-print flex items-center justify-between px-4 pt-3 md:hidden">
        <Link to="/" className="flex items-center gap-2 text-xl font-semibold"><Logo size={30} />Al Surah</Link>
        <Link to="/settings" aria-label={`Settings for ${profile.name}`} className="flex items-center gap-1 text-soft"><Settings size={20} /><StarTile glaze={profile.glaze} size={42}>{[...profile.name][0]}</StarTile></Link>
      </header>}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-5 outline-none has-[.world-stage]:max-w-none has-[.world-stage]:p-0 sm:px-6 md:py-9 md:has-[.world-stage]:p-5"><Outlet /></main>
      {!focus && <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-slab pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[.8rem] font-semibold ${isActive ? 'text-accent' : 'text-soft'}`}>{({ isActive }) => <><span className={`grid h-7 w-14 place-items-center rounded-full ${isActive ? 'bg-accent-wash' : ''}`}><Icon size={22} /></span>{label}</>}</NavLink>)}
      </nav>}
    </div>
  );
}
