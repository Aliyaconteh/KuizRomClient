import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Clock3, Loader2, Radio, RefreshCw, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../app/contexts/AuthContext";

function formatDate(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function MyRoomsPage() {
  const { authFetch } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadRooms = useCallback(async (initial = false) => {
    initial ? setLoading(true) : setRefreshing(true);
    setError("");
    try {
      const response = await authFetch("/api/rooms/host");
      if (!response.success) throw new Error(response.message || "Unable to load your rooms");
      setRooms(response.data || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load your rooms");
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

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-400"><Radio size={15} /> Room hosting</p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">My Rooms</h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">Return to any room that is still waiting or in progress. Closed and finished rooms are not listed here.</p>
          </div>
          <button type="button" onClick={() => loadRooms()} disabled={refreshing} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold hover:border-indigo-400 disabled:opacity-60 sm:w-auto">{refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Refresh</button>
        </header>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{error}</div>}

        <section className="mt-7 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="border-b border-[var(--border-color)] px-5 py-4">
            <h2 className="font-bold">Open rooms <span className="font-normal text-[var(--text-muted)]">({rooms.length})</span></h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Room list refreshes every 30 seconds.</p>
          </div>
          {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-[var(--text-muted)]"><Loader2 size={18} className="animate-spin" /> Loading your rooms...</div>
            : rooms.length === 0 ? <div className="p-10 text-center"><Radio size={25} className="mx-auto text-[var(--text-muted)]" /><p className="mt-3 font-semibold">No open rooms</p><p className="mt-1 text-sm text-[var(--text-muted)]">Rooms you create will appear here until they are finished or closed.</p></div>
              : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs uppercase tracking-wide text-[var(--text-muted)]"><tr><th scope="col" className="px-5 py-3">Room</th><th scope="col" className="px-5 py-3">Room code</th><th scope="col" className="px-5 py-3">Players</th><th scope="col" className="px-5 py-3">Status</th><th scope="col" className="px-5 py-3">Created</th><th scope="col" className="px-5 py-3">Return</th></tr></thead>
                <tbody className="divide-y divide-[var(--border-color)]">{rooms.map((room) => <tr key={room.id}>
                  <td className="px-5 py-4 font-semibold">{room.room_name || `Room ${room.room_code}`}</td>
                  <td className="px-5 py-4"><code className="rounded-md bg-[var(--bg-secondary)] px-2 py-1 font-bold tracking-wider">{room.room_code}</code></td>
                  <td className="px-5 py-4"><span className="inline-flex items-center gap-1.5"><Users size={15} className="text-[var(--text-muted)]" />{room.player_count ?? 0}</span></td>
                  <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${room.status === "waiting" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>{room.status === "waiting" ? <Clock3 size={13} /> : <Radio size={13} />}{room.status === "waiting" ? "Waiting" : "In progress"}</span></td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-[var(--text-muted)]">{formatDate(room.created_at)}</td>
                  <td className="px-5 py-4"><button type="button" onClick={() => navigate(`/waiting-room/${encodeURIComponent(room.room_code)}`)} className="inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--brand-secondary)] px-3 py-2 text-xs font-semibold text-white hover:brightness-110">{room.status === "waiting" ? "Return to lobby" : "Rejoin game"}<ArrowRight size={14} /></button></td>
                </tr>)}</tbody>
              </table></div>}
        </section>
      </div>
    </main>
  );
}
