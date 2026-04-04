export default function Header({ wsConnected }) {
  return (
    <header className="fixed top-0 w-full z-100 h-16 flex items-center px-6 justify-between bg-[#0b1326]/80 backdrop-blur-xl border-b border-[#222a3d]/30 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
      <div className="flex items-center gap-4">
        <div className="text-2xl font-bold tracking-tighter text-primary drop-shadow-[0_0_8px_rgba(78,222,163,0.5)] font-space uppercase">
          AEROGUARD AI
        </div>
        <div className="h-4 w-[1px] bg-outline-variant/30" />
        <span className="text-xs font-label tracking-widest text-on-surface-variant uppercase">
          Autonomous Triage Engine
        </span>
      </div>

      <div className="flex items-center gap-8">
        {/* Telemetry Widget */}
        <div className="flex gap-6 items-center px-4 py-2 bg-surface-container-low rounded-lg border border-outline-variant/10">
          <div className="flex flex-col">
            <span className="text-[10px] font-label text-outline uppercase">Edge Node 04</span>
            <span className="text-[11px] font-bold text-primary flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
              CONNECTED
            </span>
          </div>
          <div className="flex flex-col border-l border-outline-variant/20 pl-4">
            <span className="text-[10px] font-label text-outline uppercase">Ambient</span>
            <span className="text-[11px] font-bold font-space">32°C</span>
          </div>
          <div className="flex flex-col border-l border-outline-variant/20 pl-4">
            <span className="text-[10px] font-label text-outline uppercase">Smoke</span>
            <span className="text-[11px] font-bold text-primary uppercase">Normal</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* WebSocket Status */}
          <div className="flex items-center gap-2 px-3 py-1 bg-surface-container-high rounded-full border border-primary/20">
            <span
              className={`w-2 h-2 rounded-full ${
                wsConnected
                  ? 'bg-primary shadow-[0_0_8px_#4edea3]'
                  : 'bg-outline-variant'
              }`}
            />
            <span className="text-[10px] font-label font-bold text-primary tracking-tighter">
              {wsConnected ? 'WEBSOCKETS ACTIVE' : 'WS DISCONNECTED'}
            </span>
          </div>
          <button className="p-2 text-slate-400 hover:text-white transition-colors cursor-pointer">
            <span className="material-symbols-outlined">settings</span>
          </button>
          <button className="p-2 text-slate-400 hover:text-white transition-colors cursor-pointer">
            <span className="material-symbols-outlined">notifications_active</span>
          </button>
        </div>
      </div>
    </header>
  );
}
