import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from './auth';
import { Icon, Page } from './ui';

export const Logo = ({ to = '/' }) => (
  <Link to={to} className="logo">
    <motion.span className="logo-mark" whileHover={{ rotate: -8, scale: 1.08 }} whileTap={{ scale: 0.92 }}>
      <Icon name="box" size={18} />
    </motion.span>
    StockPilot
  </Link>
);

/* ---------------- Public site layout ---------------- */
export function PublicLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();

  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.querySelector(loc.hash)?.scrollIntoView({ behavior: 'smooth' }), 120);
    else window.scrollTo({ top: 0 });
  }, [loc.pathname, loc.hash]);

  const links = [
    { to: '/', label: 'Home', active: loc.pathname === '/' && !loc.hash },
    { to: '/#features', label: 'Features', active: loc.hash === '#features' },
    { to: '/#how', label: 'How it works', active: loc.hash === '#how' },
  ];

  const Links = () =>
    links.map((l) => (
      <Link key={l.label} to={l.to} className={`nav-link ${l.active ? 'active' : ''}`}>
        {l.active && <motion.span layoutId="pub-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
        {l.label}
      </Link>
    ));

  return (
    <>
      <header className="public-nav">
        <div className="inner">
          <Logo />
          <nav className="nav-links desktop" aria-label="Main">
            <Links />
          </nav>
          <div className="row" style={{ gap: 8 }}>
            {user ? (
              <>
                <Link to="/app" className="btn btn-primary btn-sm">Open dashboard</Link>
                <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/'); }}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
              </>
            )}
            <button className="icon-btn burger" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
              <Icon name={open ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div className="mobile-menu" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.28 }}>
              <div className="links"><Links /></div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <Page key={loc.pathname}>
        <Outlet />
      </Page>
      <footer className="footer">© {new Date().getFullYear()} StockPilot · Inventory &amp; Sales Management · Built for the TECH4YOUTH Capstone</footer>
    </>
  );
}

/* ---------------- App (dashboard) layout ---------------- */
const MENU = [
  { to: '/app', label: 'Dashboard', icon: 'home', end: true },
  { to: '/app/products', label: 'Products', icon: 'box' },
  { to: '/app/categories', label: 'Categories', icon: 'tag' },
  { to: '/app/sell', label: 'New sale', icon: 'cart' },
  { to: '/app/sales', label: 'Sales history', icon: 'receipt' },
  { to: '/app/reports', label: 'Reports', icon: 'chart' },
  { to: '/app/users', label: 'Team', icon: 'users', roles: ['admin'] },
];

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <aside className="sidebar">
      <div className="logo"><Logo to="/app" /></div>
      {MENU.filter((m) => !m.roles || m.roles.includes(user.role)).map((m) => (
        <NavLink key={m.to} to={m.to} end={m.end} onClick={onNavigate} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="side-pill" className="side-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <Icon name={m.icon} /> {m.label}
            </>
          )}
        </NavLink>
      ))}
      <Link to="/" className="side-link" onClick={onNavigate}><Icon name="eye" /> Public site</Link>
      <div className="side-foot">
        <div className="who">{user.name}</div>
        <div className="role">{user.role}</div>
        <button className="btn btn-sm btn-block" style={{ marginTop: 10, background: 'rgba(255,255,255,.1)', color: '#fff' }} onClick={() => { logout(); nav('/login'); }}>
          <Icon name="logout" size={15} /> Log out
        </button>
      </div>
    </aside>
  );
}

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  return (
    <div className="shell">
      <Sidebar />
      <div className="main">
        <div className="topbar">
          <Logo to="/app" />
          <button className="icon-btn" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.25)' }} onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <>
              <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
              <motion.div className="drawer" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', stiffness: 360, damping: 36 }}>
                <Sidebar onNavigate={() => setOpen(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>
        <main className="content">
          <Page key={loc.pathname}>
            <Outlet />
          </Page>
        </main>
      </div>
    </div>
  );
}
