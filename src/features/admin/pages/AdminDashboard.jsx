import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { Activity, BookOpen, Clock3, Loader2, Radio, RefreshCw, Users } from "lucide-react";
import { useAuth } from "../../../app/contexts/AuthContext";

const cardClass = "rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]";

const statCards = [
  { key: "users", label: "Registered users", icon: Users },
  { key: "quizzes", label: "Quizzes", icon: BookOpen },
  { key: "activeRooms", label: "Active rooms", icon: Radio },
  { key: "waitingRooms", label: "Waiting rooms", icon: Clock3 },
  { key: "finishedRooms", label: "Finished rooms", icon: Clock3 },
  { key: "synchronizationEvents", label: "Sync events", icon: Activity }
];

export default function AdminDashboard() {
  const { authFetch } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const refreshDashboard = useCallback(async (showInitialLoading = false) => {
    if (showInitialLoading) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const response = await authFetch("/api/admin/overview");
      if (!response.success) throw new Error(response.message || "Unable to load system statistics");
      setOverview(response.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authFetch]);

  useEffect(() => {
    refreshDashboard(true);
    const timer = window.setInterval(() => refreshDashboard(), 30000);
    return () => window.clearInterval(timer);
  }, [refreshDashboard]);

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-3xl font-extrabold sm:text-4xl">Admin dashboard</h1><p className="mt-2 text-sm text-[var(--text-muted)]">System health snapshot and administration workspaces.</p></div>
          <button type="button" onClick={() => refreshDashboard()} disabled={refreshing} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold transition hover:border-indigo-400 disabled:opacity-60 sm:w-auto">{refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Refresh</button>
        </header>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{error}</div>}

        <section className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6" aria-label="System statistics">
          {statCards.map(({ key, label, icon: Icon }) => <div key={key} className={`${cardClass} p-3 sm:p-4`}><div className="flex items-center gap-2 text-[11px] font-semibold leading-4 text-[var(--text-muted)] sm:text-xs"><Icon size={15} className="shrink-0 text-indigo-400" aria-hidden="true" />{label}</div><p className="mt-2 text-xl font-extrabold sm:mt-3 sm:text-2xl">{loading ? <Loader2 size={20} className="animate-spin" aria-label="Loading" /> : overview?.[key] ?? 0}</p></div>)}
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link to="/admin/rooms" className={`${cardClass} group p-5 transition hover:border-indigo-400 sm:p-6`}><Radio size={23} className="text-indigo-400" aria-hidden="true" /><h2 className="mt-3 text-xl font-bold">Rooms</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Review waiting and active rooms, see hosts and player counts, and close or stop rooms.</p></Link>
          <Link to="/admin/users" className={`${cardClass} group p-5 transition hover:border-indigo-400 sm:p-6`}><Users size={23} className="text-indigo-400" aria-hidden="true" /><h2 className="mt-3 text-xl font-bold">Users</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Search accounts, review user details, and manage account access.</p></Link>
          <Link to="/admin/quizzes" className={`${cardClass} group p-5 transition hover:border-indigo-400 sm:p-6`}><BookOpen size={23} className="text-indigo-400" aria-hidden="true" /><h2 className="mt-3 text-xl font-bold">Quizzes</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Browse platform quizzes and identify the Gmail address of each host.</p></Link>
          <Link to="/admin/synchronization" className={`${cardClass} group flex items-start gap-4 p-5 transition hover:border-indigo-400 sm:p-6`}><Activity size={23} className="mt-1 shrink-0 text-indigo-400" aria-hidden="true" /><div><h2 className="text-xl font-bold">Synchronization logs</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Inspect recent synchronization events and open analysis reports.</p></div></Link>
        </section>
      </div>
    </main>
  );
}
