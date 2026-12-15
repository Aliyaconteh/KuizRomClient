import { useEffect, useState, useCallback } from "react";
import { Server, Zap, Clock, RefreshCw, Activity, Download, BarChart2, CheckCircle, Search } from "lucide-react";
import { useAuth } from "../../../app/contexts/AuthContext";
import { useToast } from "../../../shared/components/ui/ToastContext";

const DELAY_BUCKETS = ["0ms", "50ms", "100ms", "200ms"];

export default function SyncAnalysis() {
  const { authFetch, user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [roomFilter, setRoomFilter] = useState("");
  const [selectedRoomData, setSelectedRoomData] = useState(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { addToast } = useToast();
  const isResearcher = user?.role === "researcher" || user?.role === "super_admin";

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      const overviewJson = await authFetch("/api/sync/overview");
      if (overviewJson.success && overviewJson.data) {
        setOverview(overviewJson.data);
      } else {
        throw new Error(overviewJson.message || "Unable to load synchronization analysis.");
      }
    } catch (err) {
      addToast(err.message || "Failed to load synchronization analysis.", { type: "error" });
    } finally {
      setLoading(false);
    }
  }, [addToast, authFetch]);

  const handleSearchRoom = async (e) => {
    e?.preventDefault();
    if (!roomFilter.trim()) {
      setSelectedRoomData(null);
      return;
    }
    try {
      setRoomLoading(true);
      const json = await authFetch(`/api/sync/${roomFilter.trim().toUpperCase()}/summary`);
      if (json.success && json.data) {
        setSelectedRoomData(json.data);
        addToast(`Loaded empirical metrics for room ${roomFilter.trim().toUpperCase()}`, { type: "success" });
      } else {
        throw new Error(json.message || "No logs found for this room code.");
      }
    } catch (err) {
      addToast(err.message || "Failed to find room logs", { type: "error" });
    } finally {
      setRoomLoading(false);
    }
  };

  const handleExport = async (format = "csv") => {
    const code = roomFilter.trim().toUpperCase();
    const endpoint = code ? `/api/sync/export/${code}?format=${format}` : `/api/sync/export?format=${format}`;
    try {
      setExporting(true);
      const payload = await authFetch(endpoint);
      const content = format === "json" ? JSON.stringify(payload.data, null, 2) : payload;
      const blob = new Blob([content], { type: format === "json" ? "application/json" : "text/csv" });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `sync-analysis-${code || (isResearcher ? "all-games" : "my-games")}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      addToast("Synchronization records exported.", { type: "success" });
    } catch (err) {
      addToast(err.message || "Failed to export synchronization records.", { type: "error" });
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    fetchOverview();
    return () => clearTimeout(t);
  }, [fetchOverview]);

  const activeData = selectedRoomData || overview;
  const serverMetrics = activeData?.byMode?.server || { averageLatencyMs: null, reconciliations: 0, consistencyPct: null, count: 0 };
  const optMetrics = activeData?.byMode?.optimistic || { averageLatencyMs: null, reconciliations: 0, consistencyPct: null, count: 0 };
  const delayData = activeData?.byDelay || {};
  const confirmedWrongCount = Math.max(
    0,
    Number(optMetrics.consistencyCount || 0) - Number(optMetrics.consistentCount || 0)
  );

  return (
    <div
      className={`min-h-screen bg-[#060a0f] text-white px-4 py-10 relative overflow-hidden transition-opacity duration-700 ${mounted ? "opacity-100" : "opacity-0"}`}
    >
      {/* Ambient blobs */}
      <div className="absolute w-[520px] h-[520px] rounded-full bg-indigo-500/6 blur-[90px] -top-32 -right-36 pointer-events-none" />
      <div className="absolute w-[380px] h-[380px] rounded-full bg-emerald-500/6 blur-[80px] -bottom-20 -left-16 pointer-events-none" />

      <div className="max-w-6xl mx-auto relative">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10" style={{ animation: "slideUp 0.5s ease both" }}>
          <div>
           
            <h1 className="text-3xl font-black tracking-tight text-white">
            Synchronization Analysis
            </h1>
            <p className="text-slate-400 mt-3 max-w-2xl text-sm leading-relaxed">
            {isResearcher
              ? "Inspect synchronization summaries and exported records across all games, comparing latency, score consistency, and reconciliation by strategy and delay condition."
              : "Inspect synchronization summaries and exported records for games you created, comparing latency, score consistency, and reconciliation by strategy and delay condition."}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button
              onClick={fetchOverview}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/60 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 sm:w-auto"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh Metrics
            </button>
            <button
              onClick={() => handleExport("csv")}
              disabled={exporting}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-600/20 px-4 py-2.5 text-xs font-bold text-indigo-300 transition hover:bg-indigo-600/30 sm:w-auto"
            >
              <Download size={14} />
              {exporting ? "Exporting..." : "Export CSV Dataset"}
            </button>
            <button
              onClick={() => handleExport("json")}
              disabled={exporting}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/20 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-600/30 sm:w-auto"
            >
              <Download size={14} />
              {exporting ? "Exporting..." : "Export JSON"}
            </button>
          </div>
        </div>

        {/* Room Filter Bar */}
        <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl p-4 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <form onSubmit={handleSearchRoom} className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                placeholder="Filter by room code..."
                className="w-full bg-slate-900 border border-slate-700/60 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={roomLoading}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-xs transition shrink-0"
            >
              {roomLoading ? "Loading..." : "Filter Room"}
            </button>
          </form>

          {selectedRoomData && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg font-medium">
                Showing Room: {roomFilter.toUpperCase()}
              </span>
              <button
                onClick={() => { setSelectedRoomData(null); setRoomFilter(""); }}
                className="text-xs text-slate-400 hover:text-white underline"
              >
                Clear Filter ({isResearcher ? "View All Games" : "View My Games"})
              </button>
            </div>
          )}
        </div>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#0d131c]/90 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
              <Activity size={14} className="text-sky-400" />
              Total Logged Events
            </div>
            <p className="text-3xl font-black text-white">{activeData?.totalEvents ?? "--"}</p>
            <p className="text-xs text-slate-500 mt-1">Empirical socket transmissions</p>
          </div>

          <div className="bg-[#0d131c]/90 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
              <Clock size={14} className="text-indigo-400" />
              Avg Perceived Latency
            </div>
            <p className="text-3xl font-black text-indigo-400">{activeData?.totalEvents ? `${activeData.averageLatencyMs} ms` : "No data"}</p>
            <p className="text-xs text-slate-500 mt-1">Client interaction response time</p>
          </div>

          <div className="bg-[#0d131c]/90 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
              <CheckCircle size={14} className="text-emerald-400" />
              Optimistic Answer Consistency
            </div>
            <p className="text-3xl font-black text-emerald-400">{activeData?.consistencyRatePct == null ? "No data" : `${activeData.consistencyRatePct}%`}</p>
            <p className="text-xs text-slate-500 mt-1">
              {optMetrics.consistentCount ?? 0} of {optMetrics.consistencyCount ?? 0} optimistic answers confirmed correct
            </p>
          </div>

          <div className="bg-[#0d131c]/90 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
              <RefreshCw size={14} className="text-amber-400" />
              Optimistic Reconciliation
            </div>
            <p className="text-3xl font-black text-amber-400">
              {optMetrics.consistencyCount ? `${confirmedWrongCount} of ${optMetrics.consistencyCount}` : "No data"}
            </p>
            <p className="text-xs text-slate-500 mt-1">Optimistic answers confirmed wrong by the server</p>
            <p className="mt-1 text-[11px] text-slate-600">{optMetrics.reconciliations ?? 0} score reconciliations</p>
          </div>
        </div>

        {/* Strategy comparison cards */}
        <div className="mb-8 grid items-start gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-800 bg-[#0d131c]/80 p-4 sm:p-5">
            <header className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-400/10"><Server size={23} className="text-amber-400" /></div>
              <div><h2 className="text-lg font-extrabold sm:text-xl">Server-Authoritative</h2><p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">Strict Consistency</p></div>
            </header>
            <p className="mb-4 text-sm leading-6 text-slate-300">The server acts as the single source of truth. Every answer submission is validated server-side and points are calculated centrally before updating the client UI.</p>
            <div className="mb-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">{serverMetrics.count ? `${serverMetrics.averageLatencyMs} ms` : "—"}</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Avg perceived latency</p></div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">{serverMetrics.count ? serverMetrics.reconciliations : "—"}</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Reconciliations</p></div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">N/A</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Consistency</p></div>
            </div>
            <div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">Predictive Rollback Risk</span><strong className="text-amber-400">{serverMetrics.count ? "No prediction rollback recorded" : "No data"}</strong></div><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">Cheating Resistance</span><strong className="text-amber-400">Server validates submitted answers</strong></div><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">Network Latency Impact</span><strong className="text-amber-400">Directly perceived by player</strong></div></div>
          </section>
          <section className="rounded-2xl border border-slate-800 bg-[#0d131c]/80 p-4 sm:p-5">
            <header className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-slate-900/40"><Zap size={24} className="text-amber-400" /></div>
              <div><h2 className="text-lg font-extrabold sm:text-xl">Optimistic Updates</h2><p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">Client predicts before confirmation</p></div>
            </header>
            <p className="mb-4 text-sm leading-6 text-slate-300">The client predicts answer score immediately upon submission for fluid UI response, then reconciles asynchronously when the server broadcasts authoritative state.</p>
            <div className="mb-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">{optMetrics.count ? `${optMetrics.averageLatencyMs} ms` : "—"}</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Avg perceived latency</p></div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">{optMetrics.count ? optMetrics.reconciliations : "—"}</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Reconciliations</p></div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/30 p-2.5 text-center"><p className="text-base font-black text-amber-400 sm:text-xl">{optMetrics.consistencyPct == null ? "—" : `${optMetrics.consistencyPct}%`}</p><p className="mt-1 text-[9px] font-bold uppercase leading-tight text-slate-300 sm:text-[10px]">Consistency</p></div>
            </div>
            <div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">UI Responsiveness</span><strong className="text-amber-400">Client updates before server confirmation</strong></div><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">Reconciliation Overhead</span><strong className="text-amber-400">Minimal (Event diff check)</strong></div><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-800/50 px-3 py-2.5 text-xs"><span className="text-slate-300">Fault Tolerance on High Delay</span><strong className="text-amber-400">Smooth user experience</strong></div></div>
          </section>
        </div>

        {/* Empirical Delay Benchmark Visualization */}
        <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl p-4 sm:p-6 md:p-8 mb-10">
          <div className="flex flex-col gap-4 mb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
                <BarChart2 size={20} className="text-sky-400" />
                Latency Comparison by Simulated Delay
              </h2>
              <p className="text-slate-400 text-xs mt-1">Latency is averaged by strategy. Consistency is the percentage of optimistic answers the server confirms as correct; samples count all logged events.</p>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-indigo-500" />
                <span className="text-slate-300">Server-Authoritative</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-emerald-500" />
                <span className="text-slate-300">Optimistic</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase tracking-wide text-slate-400"><tr>
                <th scope="col" className="px-4 py-3">Simulated delay</th>
                <th scope="col" className="px-4 py-3">Server latency</th>
                <th scope="col" className="px-4 py-3">Optimistic latency</th>
                <th scope="col" className="px-4 py-3">Consistency</th>
                <th scope="col" className="px-4 py-3">Server reconciliations</th>
                <th scope="col" className="px-4 py-3">Optimistic reconciliations</th>
                <th scope="col" className="px-4 py-3">Samples</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {DELAY_BUCKETS.map((tier) => {
                  const data = delayData[tier] || { serverLatency: null, optimisticLatency: null, consistencyPct: null, sampleCount: 0 };
                  return <tr key={tier}>
                    <th scope="row" className="whitespace-nowrap px-4 py-4 font-bold text-white">{tier}</th>
                    <td className="whitespace-nowrap px-4 py-4 text-indigo-300">{data.serverLatency == null ? "—" : `${Number(data.serverLatency)} ms`}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-emerald-300">{data.optimisticLatency == null ? "—" : `${Number(data.optimisticLatency)} ms`}</td>
                    <td className="whitespace-nowrap px-4 py-4">{data.optimisticConsistencyPct == null ? <span className="text-slate-500">No answers checked</span> : <><span>{data.optimisticConsistencyPct}%</span><span className="mt-1 block text-[11px] text-slate-500">{data.optimisticConsistentCount ?? 0} of {data.optimisticComparisonCount ?? 0} confirmed correct</span></>}</td>
                    <td className="px-4 py-4">{data.serverReconciliations ?? 0}</td>
                    <td className="px-4 py-4">
                      <span>{data.optimisticReconciliations ?? 0} score corrections</span>
                      {data.optimisticComparisonCount > 0 && (
                        <span className="mt-1 block whitespace-nowrap text-[11px] text-slate-500">
                          {(data.optimisticComparisonCount ?? 0) - (data.optimisticConsistentCount ?? 0)} of {data.optimisticComparisonCount} answers confirmed wrong
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">{data.sampleCount == null ? "Unavailable" : data.sampleCount}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
