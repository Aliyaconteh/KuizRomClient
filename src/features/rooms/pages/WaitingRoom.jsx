import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Crown, Play, Wifi } from "lucide-react";
import { socket } from "../../../shared/services/socket/socket";
import { useRoom } from "../../../app/contexts/RoomContext";
import { apiUrl } from "../../../shared/config/api";
import { useToast } from "../../../shared/components/ui/ToastContext";
import { useAuth } from "../../../app/contexts/AuthContext";

const avatarGradients = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-sky-500 to-cyan-600",
];

function getAvatarGradient(index) {
  return avatarGradients[index % avatarGradients.length];
}

export default function WaitingRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { room, setRoom } = useRoom();

  const { addToast } = useToast();
  const { authFetch, user } = useAuth();
  const isRoomCreator = Boolean(user?.id && room?.hostId && user.id === room.hostId);

  const [loading, setLoading] = useState(!room || !room.players);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const startRequestedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRoom = () => fetch(apiUrl(`/api/rooms/${roomCode}`))
      .then((res) => {
        if (!res.ok) throw new Error("Room not found");
        return res.json();
      })
      .then((response) => {
        if (!isMounted) return;
        if (response.success) {
          const roomData = response.data.room;
          const dbPlayers = response.data.players || [];
          const mappedPlayers = dbPlayers.map((p) => ({
            id: p.id,
            userId: p.user_id,
            username: p.username,
            isHost: p.user_id === roomData.host_id,
            score: p.score || 0
          }));

          setRoom({
            id: roomData.id,
            roomCode: roomData.room_code,
            roomName: roomData.room_name,
            quizId: roomData.quiz_id,
            status: roomData.status,
            syncMode: roomData.sync_mode,
            delayLevel: roomData.delay_level,
            delayMs: roomData.delay_ms,
            players: mappedPlayers,
            hostId: roomData.host_id,
            isHost: Boolean(user?.id && user.id === roomData.host_id)
          });
          if (roomData.status === "active") {
            navigate(`/game/${roomCode}`, { replace: true });
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Error loading waiting room:", err);
        setError(err.message);
        setLoading(false);
      });

    const joinRoom = () => {
      socket.emit("join-room", {
        roomCode,
        player: {
          id: localStorage.getItem("playerId") || socket.id || `player_${Date.now()}`,
          username: localStorage.getItem("username") || "Guest",
          guestToken: localStorage.getItem(`guestToken:${roomCode}`)
        }
      }, (response) => {
        if (response?.guestToken) localStorage.setItem(`guestToken:${roomCode}`, response.guestToken);
        if (response?.player?.user_id) localStorage.setItem("playerId", response.player.user_id);
      });
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      joinRoom();
      if (hasConnectedOnce) loadRoom();
      hasConnectedOnce = true;
    };

    const handleRoomUpdate = (updatedRoom) => {
      const hostId = updatedRoom.hostId || updatedRoom.host_id;
      setRoom((prev) => {
        const resolvedHostId = hostId || prev?.hostId;
        const isHost = Boolean(user?.id && resolvedHostId && user.id === resolvedHostId);
        return {
          ...prev,
          ...updatedRoom,
          hostId: resolvedHostId,
          isHost
        };
      });
    };

    const handleRoomStarted = () => {
      navigate(`/game/${roomCode}`);
    };

    const handleRoomClosed = ({ reason } = {}) => {
      addToast(reason || "This room was closed by an administrator.", { type: "info" });
      navigate("/", { replace: true });
    };

    socket.on("room:update", handleRoomUpdate);
    socket.on("room:started", handleRoomStarted);
    socket.on("room:closed", handleRoomClosed);
    socket.on("connect", handleConnect);

    loadRoom();
    if (socket.connected) {
      handleConnect();
    } else if (!socket.active) {
      socket.connect();
    }

    return () => {
      isMounted = false;
      socket.off("room:update", handleRoomUpdate);
      socket.off("room:started", handleRoomStarted);
      socket.off("room:closed", handleRoomClosed);
      socket.off("connect", handleConnect);
    };
  }, [addToast, navigate, roomCode, setRoom, user?.id]);

  const handleStartQuiz = async () => {
    if (startRequestedRef.current) return;
    startRequestedRef.current = true;
    setStarting(true);
    try {
      const res = await authFetch("/api/rooms/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode })
      });
      const result = res;
      if (result.success && result.data?.status === "active") {
        socket.emit("start-game", { roomCode, quizId: room?.quizId }, (startResult) => {
          if (startResult?.success) {
            navigate(`/game/${roomCode}`);
            return;
          }

          startRequestedRef.current = false;
          setStarting(false);
          addToast(startResult?.message || "Failed to initialize the quiz", { type: "error" });
        });
      } else {
        startRequestedRef.current = false;
        setStarting(false);
        addToast(result.message || "Failed to start quiz", { type: "error" });
      }
    } catch (err) {
      startRequestedRef.current = false;
      setStarting(false);
      addToast("Error starting quiz: " + err.message, { type: "error" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060a0f] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Loading waiting room...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#060a0f] flex items-center justify-center text-white p-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center max-w-md" style={{ animation: "popIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <p className="text-xl font-bold text-red-300 mb-2" >Error</p>
          <p className="text-red-200/80 mb-6 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#060a0f] text-white p-6 md:p-12 flex flex-col justify-between relative overflow-x-hidden transition-opacity duration-700 ${mounted ? "opacity-100" : "opacity-0"}`}
      
    >
      {/* Ambient blobs */}
      <div className="absolute w-[520px] h-[520px] rounded-full bg-indigo-500/8 blur-[90px] -top-32 -right-36 pointer-events-none" />
      <div className="absolute w-[380px] h-[380px] rounded-full bg-violet-500/8 blur-[80px] -bottom-20 -left-16 pointer-events-none" />

      <div className="max-w-5xl mx-auto w-full relative min-h-full flex flex-col">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-6 mb-8 gap-4 lg:mb-6">
          <div>
            <span className="text-indigo-400 font-semibold tracking-[0.12em] uppercase text-xs">Waiting Lobby</span>
            <h1
              className="text-3xl md:text-5xl font-extrabold mt-1"
              
            >
              {room?.roomName || "Quiz Lobby"}
            </h1>
          </div>
          <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl px-6 py-4 flex items-center gap-4">
            <div>
              <p className="text-slate-500 text-xs uppercase font-semibold tracking-wide">Room Code</p>
              <p className="text-3xl font-mono font-bold text-emerald-400 tracking-wider mt-0.5">{roomCode}</p>
            </div>
          </div>
        </div>

        {/* DETAILS GRID */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl p-5 transition-all duration-300 hover:border-slate-700">
            <span className="text-slate-500 text-xs uppercase font-semibold tracking-wide block mb-1">Sync Strategy</span>
            <span className="text-lg font-bold text-blue-400">{room?.syncMode === "server" ? "Server-Authoritative" : "Optimistic (Fast-First)"}</span>
          </div>
          <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl p-5 transition-all duration-300 hover:border-slate-700">
            <span className="text-slate-500 text-xs uppercase font-semibold tracking-wide block mb-1">Simulated Delay</span>
            <span className="text-lg font-bold text-amber-400">{Number(room?.delayMs ?? 0)} ms</span>
          </div>
          <div className="bg-[#0d131c]/80 border border-slate-800 rounded-2xl p-5 transition-all duration-300 hover:border-slate-700">
            <span className="text-slate-500 text-xs uppercase font-semibold tracking-wide block mb-1">Players Connected</span>
            <span className="text-lg font-bold text-emerald-400">{room?.players?.length || 0}</span>
          </div>
        </div>

        {/* PLAYERS LIST */}
        <div className="bg-[#0d131c]/80 border border-slate-800 rounded-3xl p-5 md:p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-extrabold" >Connected Players</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" style={{ animation: "pulseRing 2s infinite" }} />
              <span className="text-xs text-slate-400 font-medium">Waiting for host...</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {room?.players && room.players.length > 0 ? (
              room.players.map((player, index) => (
                <div
                  key={player.id}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-800/60 px-4 py-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-600"
                  style={{ animation: "staggerFade 0.4s ease both", animationDelay: `${index * 0.08}s` }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${getAvatarGradient(index)} text-sm font-bold text-white shadow-lg`}>
                      {(player.username || "P").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold leading-snug text-white">{player.username || "Player"}</p>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5 flex items-center gap-1">
                        {player.isHost ? <><Crown size={10} className="text-amber-400" /> Host</> : "Player"}
                      </p>
                    </div>
                  </div>
                  <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-500" style={{ animation: "pulseRing 2s infinite" }} />
                </div>
              ))
            ) : (
              <div className="col-span-2 text-center py-10">
                <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-800 flex items-center justify-center mx-auto mb-4">
                  <Wifi size={24} className="text-slate-600" />
                </div>
                <p className="text-slate-500 font-medium">No players connected yet</p>
                <p className="text-slate-600 text-sm mt-1">Share the room code to invite players</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FOOTER HOST ACTIONS */}
      <div className="max-w-3xl mx-auto w-full mt-8 border-t border-slate-800 pt-6 relative lg:mt-4 lg:pt-4">
        {isRoomCreator ? (
          <button
            onClick={handleStartQuiz}
            disabled={starting || !room?.players || room.players.length === 0}
            className="btn-shimmer w-full bg-gradient-to-br from-indigo-600 to-violet-600 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 font-bold py-4 rounded-2xl transition-all duration-300 shadow-[0_4px_20px_rgba(99,102,241,0.25)] hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(99,102,241,0.4)] disabled:hover:translate-y-0 disabled:shadow-none text-base sm:text-lg flex items-center justify-center gap-2"
            
          >
            {starting ? (
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Starting...
              </span>
            ) : (
              <>
                <Play size={18} />
                Start Quiz Session
              </>
            )}
          </button>
        ) : (
          <div className="text-center bg-[#0d131c]/80 border border-slate-800 rounded-2xl py-4 text-slate-400 text-sm flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            Please wait. The host will start the quiz shortly...
          </div>
        )}
      </div>
    </div>
  );
}
