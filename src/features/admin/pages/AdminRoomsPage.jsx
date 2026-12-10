import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Clock3, Loader2, Radio, RefreshCw, Search, StopCircle, X } from "lucide-react";
import { useAuth } from "../../../app/contexts/AuthContext";

const cardClass = "rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]";

function formatDate(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function AdminRoomsPage() {
  const { authFetch } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [terminatingCode, setTerminatingCode] = useState("");
  const [roomToStop, setRoomToStop] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRooms = useCallback(async (initial = false) => {
    initial ? setLoading(true) : setRefreshing(true);
    setError("");
    try {
      const response = await authFetch("/api/admin/rooms/open");
      if (!response.success) throw new Error(response.message || "Unable to load rooms");
      setRooms(response.data || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load rooms");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadRooms(true);
    const timer = window.setInterval(() => loadRooms(), 30000);
    return () => window.clearInterval(timer);
  }, [loadRooms]);

  const filteredRooms = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesStatus = statusFilter === "all" || room.status === statusFilter;
      const matchesSearch = !term || [room.room_code, room.room_name, room.host_name, room.host_email].some((value) => String(value || "").toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [rooms, search, statusFilter]);

  const stopRoom = async () => {
    if (!roomToStop) return;
    const room = roomToStop;
    const isWaiting = room.status === "waiting";
    setTerminatingCode(room.room_code);
    setError("");
    setNotice("");
    try {
      const response = await authFetch(`/api/admin/rooms/${encodeURIComponent(room.room_code)}/terminate`, { method: "POST" });
      if (!response.success) throw new Error(response.message || "Unable to stop this room");
      setRoomToStop(null);
      setNotice(isWaiting ? `Room ${room.room_code} was closed.` : `Room ${room.room_code} was stopped. Results were saved.`);
      await loadRooms();
    } catch (requestError) {
      setError(requestError.message || "Unable to stop this room");
    } finally {
      setTerminatingCode("");
    }
  };

  const waitingCount = rooms.filter((room) => room.status === "waiting").length;
  const activeCount = rooms.filter((room) => room.status === "active").length;

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-400"><Radio size={15} /> Room administration</p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Rooms</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">Review waiting and active rooms, their hosts, and joined player counts.</p>
          </div>
          <button type="button" onClick={() => loadRooms()} disabled={refreshing} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold hover:border-indigo-400 disabled:opacity-60 sm:w-auto">
            {refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Refresh
          </button>
        </header>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{error}</div>}
        {notice && <div role="status" className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <section className="mt-7 grid grid-cols-2 gap-3 sm:max-w-lg">
          <div className={`${cardClass} p-4`}><p className="flex items-center gap-2 text-sm text-[var(--text-muted)]"><Clock3 size={16} className="text-amber-500" /> Waiting rooms</p><p className="mt-2 text-2xl font-extrabold" aria-live="polite">{loading ? "—" : waitingCount}</p></div>
          <div className={`${cardClass} p-4`}><p className="flex items-center gap-2 text-sm text-[var(--text-muted)]"><Radio size={16} className="text-emerald-500" /> Active</p><p className="mt-2 text-2xl font-extrabold">{loading ? "—" : activeCount}</p></div>
        </section>

        <section className={`${cardClass} mt-6 overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-[var(--border-color)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-bold">Room listing <span className="font-normal text-[var(--text-muted)]">({filteredRooms.length})</span></h2><p className="mt-1 text-xs text-[var(--text-muted)]">Room information refreshes every 30 seconds.</p></div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <label className="relative block sm:w-72"><span className="sr-only">Search rooms and hosts</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search code, room, or host" className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--app-input-bg)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400" /></label>
              <select aria-label="Filter rooms by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-[var(--border-color)] bg-[var(--app-input-bg)] px-3 py-2.5 text-sm outline-none focus:border-indigo-400"><option value="all">All open rooms</option><option value="waiting">Waiting</option><option value="active">Active</option></select>
            </div>
          </div>
          {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-[var(--text-muted)]"><Loader2 size={18} className="animate-spin" /> Loading rooms...</div>
            : filteredRooms.length === 0 ? <p className="p-8 text-center text-sm text-[var(--text-muted)]">{rooms.length ? "No rooms match these filters." : "There are no waiting or active rooms."}</p>
              : <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs uppercase tracking-wide text-[var(--text-muted)]"><tr><th scope="col" className="px-4 py-3">Room</th><th scope="col" className="px-4 py-3">Room code</th><th scope="col" className="px-4 py-3">Host</th><th scope="col" className="px-4 py-3">Players</th><th scope="col" className="px-4 py-3">Status</th><th scope="col" className="px-4 py-3">Configuration</th><th scope="col" className="px-4 py-3">Created</th><th scope="col" className="px-4 py-3">Admin action</th></tr></thead>
                <tbody className="divide-y divide-[var(--border-color)]">{filteredRooms.map((room) => <tr key={room.id}>
                  <td className="px-4 py-4 font-semibold">{room.room_name || `Room ${room.room_code}`}</td>
                  <td className="px-4 py-4"><code className="rounded-md bg-[var(--bg-secondary)] px-2 py-1 font-bold tracking-wider">{room.room_code}</code></td>
                  <td className="px-4 py-4"><p className="font-medium">{room.host_name}</p><p className="mt-1 text-xs text-[var(--text-muted)]">{room.host_email || "Email unavailable"}</p></td>
                  <td className="px-4 py-4 font-semibold">{room.player_count}</td>
                  <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${room.status === "waiting" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>{room.status === "waiting" ? "Waiting" : "Active"}</span></td>
                  <td className="px-4 py-4 text-xs text-[var(--text-muted)]">{room.sync_mode || "server"} · {Number(room.delay_ms || 0)} ms</td>
                  <td className="whitespace-nowrap px-4 py-4 text-xs text-[var(--text-muted)]">{formatDate(room.created_at)}</td>
                  <td className="px-4 py-4"><button type="button" onClick={() => setRoomToStop(room)} disabled={Boolean(terminatingCode)} className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-50"><StopCircle size={14} />{room.status === "waiting" ? "Close" : "Stop"}</button></td>
                </tr>)}</tbody>
              </table></div>}
        </section>
      </div>

      {roomToStop && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !terminatingCode) setRoomToStop(null); }}>
        <section role="alertdialog" aria-modal="true" aria-labelledby="admin-room-confirm-title" className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-2xl sm:p-6">
          <header className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600"><AlertTriangle size={21} /></div><div className="min-w-0 flex-1"><h2 id="admin-room-confirm-title" className="text-lg font-bold">{roomToStop.status === "waiting" ? "Close waiting room?" : "Stop active room?"}</h2><p className="mt-1 break-words text-sm text-[var(--text-muted)]">{roomToStop.room_name || `Room ${roomToStop.room_code}`} · {roomToStop.room_code}</p></div><button type="button" onClick={() => setRoomToStop(null)} disabled={Boolean(terminatingCode)} aria-label="Close confirmation" className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] disabled:opacity-50"><X size={18} /></button></header>
          <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">{roomToStop.status === "waiting" ? "Players will no longer be able to join this room. It will be marked finished." : "The quiz will end now. Current scores will be saved for the players."}</p>
          <footer className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setRoomToStop(null)} disabled={Boolean(terminatingCode)} className="min-h-10 rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-semibold hover:bg-[var(--bg-secondary)] disabled:opacity-50">Cancel</button><button type="button" onClick={stopRoom} disabled={Boolean(terminatingCode)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{terminatingCode ? <Loader2 size={15} className="animate-spin" /> : <StopCircle size={15} />}{terminatingCode ? "Stopping..." : roomToStop.status === "waiting" ? "Close room" : "Stop room"}</button></footer>
        </section>
      </div>}
    </main>
  );
}
