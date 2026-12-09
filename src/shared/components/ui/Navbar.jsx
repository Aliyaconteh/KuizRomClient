import { useEffect, useRef, useState } from "react";
import { Home, DoorOpen, Plus, Trophy, Sun, Moon, BookOpen, LogIn, Activity, Users, LayoutDashboard, ClipboardList, Sparkles, LogOut, Radio, History, Menu, X } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../app/contexts/AuthContext";

const hostDesktopLinks = [
  { to: "/",            label: "Home",         icon: Home },
  { to: "/join-room",   label: "Join",         icon: DoorOpen },
  { to: "/quizzes",     label: "Quizzes",      icon: BookOpen },
  { to: "/quizzes/create", label: "Create Quiz", icon: Plus },
  { to: "/leaderboard", label: "Scores",       icon: Trophy },
  { to: "/my-rooms", label: "My Rooms", icon: History },
];

const hostMobileLinks = [
  { to: "/",            label: "Home",       icon: Home },
  { to: "/quizzes",     label: "Quizzes",    icon: BookOpen },
  { to: "/join-room",   label: "Join",       icon: DoorOpen },
  { to: "/leaderboard", label: "Scores",     icon: Trophy },
];

const guestMainLinks = [
  { to: "/",            label: "Home",       icon: Home },
  { to: "/quizzes",     label: "Quizzes",    icon: BookOpen },
  { to: "/join-room",   label: "Join",       icon: DoorOpen },
  { to: "/leaderboard", label: "Scores",     icon: Trophy },
];

const guestAuthLink = { to: "/signin", label: "Sign In", icon: LogIn };
const hostFabLink = { to: "/quizzes/create", label: "Create Quiz" };
const researcherLinks = [
  { to: "/", label: "Home", icon: Home },
  { to: "/sync-analysis", label: "Analysis", icon: Activity },
];
const adminLinks = [
  { to: "/admin", label: "Admin", icon: Activity },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/quizzes", label: "Quizzes", icon: BookOpen },
  { to: "/admin/synchronization", label: "Sync logs", icon: Activity },
];

function MobileNavButton({ to, label, Icon, isActive, large = false }) {
  const [showLabel, setShowLabel] = useState(false);

  return (
    <NavLink
      to={to}
      title={label}
      aria-label={label}
      onPointerDown={() => setShowLabel(true)}
      onPointerUp={() => setShowLabel(false)}
      onPointerLeave={() => setShowLabel(false)}
      onPointerCancel={() => setShowLabel(false)}
      onTouchStart={() => setShowLabel(true)}
      onTouchEnd={() => setShowLabel(false)}
      style={large ? { width: 54, height: 54 } : undefined}
      className={({ isActive: active }) =>
        `group relative inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] shadow-sm transition-all duration-200 ${large ? "h-12 w-12" : "h-11 w-11"} ${
          active || isActive
            ? "border-[var(--brand-primary)] bg-[color:rgba(247,166,43,0.12)] text-[var(--brand-primary)] shadow-[0_0_0_1px_rgba(247,166,43,0.2)]"
            : "hover:border-[var(--brand-primary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
        }`
      }
    >
      <Icon size={large ? 27 : 18} className="shrink-0" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <span
        className={`pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--bg-card)] px-2 py-1 text-[10px] font-medium text-[var(--text-primary)] shadow-lg transition-all duration-150 ${
          showLabel ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
        }`}
      >
        {label}
      </span>
    </NavLink>
  );
}

export default function Navbar() {
  const { isAuthenticated, theme, setTheme, user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAuthPage = pathname === "/signin" || pathname === "/signup" || pathname === "/verify-email";
  const isHost = isAuthenticated && user?.role === "host";
  const isResearcher = isAuthenticated && user?.role === "researcher";
  const isAdmin = isAuthenticated && user?.role === "super_admin";
  const links = isAdmin ? adminLinks : isHost ? hostDesktopLinks : isResearcher ? researcherLinks : guestMainLinks;
  const mobileLinks = isAdmin ? adminLinks : isHost ? hostMobileLinks : isResearcher ? researcherLinks : guestMainLinks;
  const authLink = isAuthenticated ? null : guestAuthLink;
  const handleLogout = async () => {
    logout();
    setMobileMenuOpen(false);
    navigate("/", { replace: true });
  };
  const desktopLinks = isAdmin
    ? [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }, { to: "/admin/rooms", label: "Rooms", icon: Radio }, { to: "/admin/users", label: "User Accounts", icon: Users }, { to: "/admin/quizzes", label: "Quizzes", icon: BookOpen }, { to: "/admin/synchronization", label: "Sync Logs", icon: Activity }, { to: "/sync-analysis", label: "Analysis", icon: ClipboardList }, { to: "/create-room", label: "Create Room", icon: Plus }, { to: "/join-room", label: "Join Room", icon: DoorOpen }, { to: "/ai-practice", label: "AI Tutor", icon: Sparkles }]
      : isResearcher
        ? [...researcherLinks, { to: "/join-room", label: "Join Room", icon: DoorOpen }]
        : [
            { to: "/", label: "Home", icon: Home },
            ...(isAuthenticated && (isHost || isAdmin) ? [{ to: "/create-room", label: "Create Room", icon: Plus }] : []),
            { to: "/join-room", label: "Join Room", icon: DoorOpen },
            ...(isAuthenticated && (isHost || isAdmin) ? [{ to: "/ai-practice", label: "AI Tutor", icon: Sparkles }] : []),
            ...((isHost) ? [{ to: "/my-rooms", label: "My Rooms", icon: History }, { to: "/quizzes", label: "Quizzes", icon: BookOpen }, { to: "/quizzes/create", label: "Create Quiz", icon: Plus }, { to: "/leaderboard", label: "Scores", icon: Trophy }] : guestMainLinks.filter((link) => link.to !== "/" && link.to !== "/join-room")),
          ];

  // --- Hide/show the mobile bottom nav based on scroll direction ---
  const [showMobileNav, setShowMobileNav] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastScrollY = useRef(0);
  const idleTimer = useRef(null);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      if (currentY <= 24) {
        setShowMobileNav(true);
      } else if (delta > 4) {
        setShowMobileNav(false);
      } else if (delta < -4) {
        setShowMobileNav(true);
      }

      lastScrollY.current = currentY;

      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => setShowMobileNav(true), 600);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  return (
    <>
      <header className={`desktop-topbar sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--bg-nav)] backdrop-blur-xl ${isAuthPage ? "auth-topbar" : ""}`}>
        <nav className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex items-center h-15 justify-between gap-2 py-2 lg:py-0">

            <NavLink
              to="/"
              className="flex items-center gap-2 group shrink-0"
              aria-label="KuizRoom Home"
            >
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] group-hover:shadow-md group-hover:shadow-purple-500/25 transition-shadow duration-300">
                <img src="/logo.png" alt="KuizRoom logo" className="h-full w-full object-contain p-0.5" />
              </div>
              <span className="hidden sm:inline text-base font-extrabold tracking-tight text-[var(--app-text)]">
                <span className="text-[var(--brand-primary)]">Kuiz</span>
                <span className="text-[var(--brand-secondary)]">Room</span>
              </span>
            </NavLink>

            {isAuthenticated && !isAuthPage && <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation menu" className="ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"><Menu size={20} /></button>}

            <div className="flex-1 items-center justify-center lg:flex" />

            <div className="desktop-topbar-actions flex items-center gap-3 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="desktop-theme-toggle inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-0 text-sm font-semibold text-[var(--text-secondary)] transition-all duration-200 hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)] sm:h-auto sm:w-auto sm:gap-1.5 sm:px-2.5 sm:py-2"
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
              </button>

              {authLink ? (
                <NavLink
                  to={authLink.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 py-2 text-sm font-semibold transition-all duration-200 hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)] ${
                      isActive ? "text-[var(--brand-primary)]" : "text-[var(--text-secondary)]"
                    }`
                  }
                >
                  <authLink.icon size={16} aria-hidden="true" />
                  <span className="hidden sm:inline">{authLink.label}</span>
                  <span className="sr-only">Sign In</span>
                </NavLink>
              ) : (
                <NavLink to="/profile" aria-label="Open profile" title="Profile" className="desktop-profile-button inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                  <span className="desktop-profile-avatar">{user?.username?.charAt(0).toUpperCase() || "U"}</span>
                </NavLink>
              )}
            </div>
          </div>
        </nav>
      </header>

      {!isAuthPage && isAuthenticated && <aside className="desktop-sidebar">
        <NavLink to="/" className="desktop-sidebar-brand" aria-label="KuizRoom home">
          <img src="/logo.png" alt="" />
          <span><b>Kuiz</b>Room</span>
        </NavLink>
        {isAuthenticated && <p className="desktop-sidebar-caption">{isAdmin ? "ADMINISTRATION" : isResearcher ? "RESEARCH" : isHost ? "HOST MENU" : "MENU"}</p>}
        <nav aria-label="Main navigation" className="desktop-sidebar-links">
          {desktopLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `desktop-sidebar-link ${isActive ? "active" : ""}`}>
            <Icon size={17} aria-hidden="true" /><span>{label}</span>
          </NavLink>)}
        </nav>
        {isAuthenticated && <div className="desktop-sidebar-account">
          <div className="desktop-sidebar-account-label">SIGNED IN AS</div>
          <div className="desktop-sidebar-account-name">{user?.username || "KuizRoom user"}</div>
          <button type="button" onClick={handleLogout} className="desktop-sidebar-link desktop-sidebar-logout"><LogOut size={17} /><span>Logout</span></button>
        </div>}
      </aside>}

      {mobileMenuOpen && isAuthenticated && !isAuthPage && <div className="fixed inset-0 z-[80] lg:hidden">
        <button type="button" aria-label="Close navigation menu" onClick={() => setMobileMenuOpen(false)} className="absolute inset-0 h-full w-full bg-slate-950/70 backdrop-blur-sm" />
        <aside aria-label="Mobile navigation" className="relative flex h-full w-[min(84vw,320px)] flex-col overflow-y-auto border-r border-[var(--border-color)] bg-[var(--bg-card)] p-4 shadow-2xl">
          <header className="mb-5 flex items-center justify-between border-b border-[var(--border-color)] pb-4">
            <div className="flex min-w-0 items-center gap-2"><img src="/logo.png" alt="" className="h-8 w-8 object-contain" /><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{isAdmin ? "Administration" : isHost ? "Host menu" : isResearcher ? "Research" : "Menu"}</p><p className="truncate text-sm font-bold">{user?.username}</p></div></div>
            <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation menu" className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)]"><X size={19} /></button>
          </header>
          <nav className="grid min-h-0 flex-1 content-start gap-1 overflow-y-auto" aria-label="Mobile app navigation">
            {desktopLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${isActive ? "bg-[var(--brand-secondary)] text-white" : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"}`}><Icon size={18} /><span>{label}</span></NavLink>)}
          </nav>
          <button type="button" onClick={handleLogout} className="sticky bottom-0 mt-auto flex min-h-11 shrink-0 items-center gap-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] px-3 pt-2 text-sm font-semibold text-red-500 hover:bg-red-500/10"><LogOut size={18} /><span>Logout</span></button>
        </aside>
      </div>}

      {!isAuthPage && <nav
        className={`lg:hidden fixed inset-x-0 bottom-0 z-50 border-t border-[var(--border-color)] bg-[var(--bg-nav)] backdrop-blur-xl transition-transform duration-300 ease-out ${
          showMobileNav ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center ${isAuthenticated ? "gap-4" : "gap-5"} px-4 py-2.5 sm:gap-5 sm:px-5 ${
            isAuthenticated ? "justify-between" : "justify-center"
          }`}
        >
          {/* First half of links */}
          {mobileLinks.slice(0, Math.ceil(mobileLinks.length / 2)).map(({ to, label, icon: Icon }) => (
            <MobileNavButton key={to} to={to} label={label} Icon={Icon} isActive={false} large={!isAuthenticated} />
          ))}

          {/* Big centered "Host a Quiz" FAB */}
          {(isHost || isAdmin) && (
            <NavLink
              to={hostFabLink.to}
              title={hostFabLink.label}
              aria-label={hostFabLink.label}
              className="group relative -mt-5 inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--brand-secondary)] text-white shadow-lg shadow-[color:rgba(27,95,156,0.25)] ring-4 ring-[var(--bg-nav)] transition-transform duration-200 hover:scale-105 active:scale-95"
            >
              <Plus size={24} strokeWidth={2.5} aria-hidden="true" />
              <span className="sr-only">{hostFabLink.label}</span>
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--bg-card)] px-2 py-1 text-[10px] font-medium text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-active:opacity-100">
                {hostFabLink.label}
              </span>
            </NavLink>
          )}

          {/* Second half of links */}
          {mobileLinks.slice(Math.ceil(mobileLinks.length / 2)).map(({ to, label, icon: Icon }) => (
            <MobileNavButton key={to} to={to} label={label} Icon={Icon} isActive={false} large={!isAuthenticated} />
          ))}
        </div>
      </nav>}
    </>
  );
}
