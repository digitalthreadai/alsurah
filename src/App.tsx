import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Landing from './pages/Landing';
import { Shell } from './components/Shell';
import { Loading, Toaster } from './components/ui';
import { useApp, useProfile } from './store/app';
import { player } from './lib/audio';
import { useMedia } from './lib/hooks';

const Start = lazy(() => import('./pages/Start')), Today = lazy(() => import('./pages/Today')), Surahs = lazy(() => import('./pages/Surahs')), Reader = lazy(() => import('./pages/Reader')), Learn = lazy(() => import('./pages/Learn')), Revise = lazy(() => import('./pages/Revise')), Practice = lazy(() => import('./pages/Practice')), Game = lazy(() => import('./pages/Practice').then((m) => ({ default: m.Game }))), Wall = lazy(() => import('./pages/Wall')), Settings = lazy(() => import('./pages/Settings')), About = lazy(() => import('./pages/About')), Certificate = lazy(() => import('./pages/Certificate')), JoinHomework = lazy(() => import('./pages/Join').then((m) => ({ default: m.JoinHomework }))), ViewProgress = lazy(() => import('./pages/Join').then((m) => ({ default: m.ViewProgress }))), Classes = lazy(() => import('./pages/Class').then((m) => ({ default: m.Classes }))), ClassPage = lazy(() => import('./pages/Class').then((m) => ({ default: m.ClassPage }))), StudentPage = lazy(() => import('./pages/Class').then((m) => ({ default: m.StudentPage })));

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div role="alert" className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><h1 className="text-3xl">Something went wrong</h1><p className="text-soft">Your progress is safe on this device.</p><button className="btn btn-main" onClick={() => { location.hash = '#/'; location.reload(); }}>Reload</button></div> : this.props.children; }
}
export default function App() {
  const { theme, reciter, speed } = useApp((s) => s.settings), glaze = useProfile()?.glaze, night = useMedia('(prefers-color-scheme: dark)'), dark = theme === 'dark' || (theme === 'auto' && night);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.documentElement.dataset.glaze = glaze ?? 'cobalt'; }, [dark, glaze]);
  useEffect(() => player.configure({ reciter, speed }), [reciter, speed]);
  return (
    <Guard><MotionConfig reducedMotion="user"><Suspense fallback={<Loading />}><Routes>
      <Route path="/" element={<Landing />} /><Route path="/start" element={<Start />} /><Route path="/about" element={<About />} />
      <Route path="/homework/:code" element={<JoinHomework />} /><Route path="/progress/:code" element={<ViewProgress />} />
      <Route path="/class" element={<Classes />} /><Route path="/class/:id" element={<ClassPage />} /><Route path="/class/:id/student/:sid" element={<StudentPage />} />
      <Route element={<Shell />}><Route path="/today" element={<Today />} /><Route path="/surahs" element={<Surahs />} /><Route path="/surah/:n" element={<Reader />} /><Route path="/learn/:n" element={<Learn />} /><Route path="/revise" element={<Revise />} /><Route path="/practice" element={<Practice />} /><Route path="/practice/:game/:n" element={<Game />} /><Route path="/wall" element={<Wall />} /><Route path="/settings" element={<Settings />} /><Route path="/certificate/:n" element={<Certificate />} /></Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></Suspense><Toaster /></MotionConfig></Guard>
  );
}
