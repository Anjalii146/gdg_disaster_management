import { useState, useEffect } from 'react';

export default function RightSidebar({ latestRedAlert }) {
  const [deployed, setDeployed] = useState(false);
  const [deploying, setDeploying] = useState(false);

  const [smsActive, setSmsActive] = useState(false);
  const [sirenActive, setSirenActive] = useState(false);
  const [femaActive, setFemaActive] = useState(false);

  const threat = latestRedAlert || {
    type: 'Waiting for Intel',
    confidence: 0,
    lat: 34.050,
    lng: -118.240,
  };

  // Dynamically auto-trigger the multi-channel warning systems when a real threat drops
  useEffect(() => {
    if (latestRedAlert && latestRedAlert.confidence > 70) {
      // Auto-trigger sequence
      const t1 = setTimeout(() => setSmsActive(true), 300);
      const t2 = setTimeout(() => setFemaActive(true), 800);
      let t3;
      // High confidence triggers sirens
      if (latestRedAlert.confidence > 90) {
        t3 = setTimeout(() => setSirenActive(true), 1500);
      }
      return () => { clearTimeout(t1); clearTimeout(t2); if (t3) clearTimeout(t3); };
    }
  }, [latestRedAlert]);

  const handleDispatch = async () => {
    if (deployed || deploying) return;
    setDeploying(true);
    try {
      const res = await fetch('http://localhost:8000/dispatch/drones', {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setDeployed(true);
    } catch (err) {
      console.error('Drone dispatch failed:', err);
    } finally {
      setDeploying(false);
    }
  };

  const isWarningActive = smsActive || sirenActive || femaActive;

  return (
    <aside className="w-80 bg-surface-container-low border-l border-[#222a3d]/20 h-full p-4 space-y-6 overflow-y-auto shrink-0">
      {/* Threat Matrix */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-4 bg-tertiary rounded-full" />
          <h3 className="text-[11px] font-label font-extrabold uppercase tracking-widest text-on-surface">
            Threat Matrix
          </h3>
        </div>
        <div className={`bg-tertiary/5 border border-tertiary/20 rounded-lg p-4 space-y-4 ${latestRedAlert ? 'glow-crimson' : ''}`}>
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[9px] text-tertiary uppercase font-bold tracking-tighter">
                Threat Type
              </div>
              <div className="text-lg font-space font-bold text-on-surface">
                {threat.type}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-tertiary uppercase font-bold tracking-tighter">
                Confidence
              </div>
              <div className="text-lg font-space font-bold text-tertiary">
                {threat.confidence.toFixed(1)}%
              </div>
            </div>
          </div>
          <div className="p-3 bg-surface-container-lowest rounded border border-outline-variant/10">
            <div className="text-[9px] text-outline uppercase font-bold mb-1">Coordinates</div>
            <div className="text-xs font-mono text-on-surface">
              LAT: {threat.lat.toFixed(3)} | LNG:{' '}
              {threat.lng.toFixed(3)}
            </div>
          </div>
        </div>
      </div>

      {/* Early Warning System — DYNAMIC */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-4 rounded-full ${isWarningActive ? 'bg-secondary glow-orange animate-pulse' : 'bg-outline-variant'}`} />
            <h3 className="text-[11px] font-label font-extrabold uppercase tracking-widest text-on-surface">
              Early Warning System
            </h3>
          </div>
          {isWarningActive && (
            <span className="text-[9px] text-secondary font-bold uppercase tracking-tighter bg-secondary/10 px-1.5 rounded animate-pulse">
              AUTO-TRIGGERED
            </span>
          )}
        </div>
        <div className="space-y-2">
          <ToggleRow label="Regional SMS Broadcast" checked={smsActive} onChange={setSmsActive} />
          <ToggleRow label="Local Siren Network" checked={sirenActive} onChange={setSirenActive} />
          <ToggleRow label="FEMA Cloud API Integration" checked={femaActive} onChange={setFemaActive} />
        </div>
      </div>

      {/* Autonomous Dispatch — WIRED */}
      <div className="pt-6 space-y-4">
        <button
          onClick={handleDispatch}
          disabled={deploying}
          className={`w-full py-6 px-4 rounded-lg flex flex-col items-center justify-center gap-2 group active:scale-95 transition-all cursor-pointer ${
            deployed
              ? 'bg-gradient-to-br from-primary to-primary-container shadow-[0_0_30px_rgba(78,222,163,0.4)]'
              : 'bg-gradient-to-br from-tertiary to-on-tertiary-fixed-variant shadow-[0_0_30px_rgba(255,179,173,0.3)]'
          }`}
        >
          <span
            className="material-symbols-outlined text-white text-3xl font-bold"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            {deployed ? 'check_circle' : deploying ? 'progress_activity' : 'rocket_launch'}
          </span>
          <span className="text-sm font-space font-extrabold text-white tracking-[0.2em] uppercase text-center">
            {deployed ? 'DRONES DEPLOYED' : deploying ? 'DEPLOYING…' : 'DEPLOY RESCUE DRONES'}
          </span>
        </button>
        <div className="flex items-center gap-3 p-3 bg-surface-container-highest/50 border border-outline-variant/10 rounded">
          <div className="flex gap-1">
            <span className={`w-1 h-3 ${deployed ? 'bg-primary' : 'bg-tertiary'} animate-[bounce_1s_infinite_100ms]`} />
            <span className={`w-1 h-3 ${deployed ? 'bg-primary' : 'bg-tertiary'} animate-[bounce_1s_infinite_200ms]`} />
            <span className={`w-1 h-3 ${deployed ? 'bg-primary' : 'bg-tertiary'} animate-[bounce_1s_infinite_300ms]`} />
          </div>
          <span className={`text-[10px] font-medium uppercase italic ${deployed ? 'text-primary' : 'text-tertiary'}`}>
            {deployed
              ? 'Drones en route — ETA 4 minutes'
              : 'Awaiting dispatch clearance...'}
          </span>
        </div>
      </div>
    </aside>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div className={`flex items-center justify-between p-3 rounded border transition-all duration-500 ${checked ? 'bg-secondary/10 border-secondary/30' : 'bg-surface-container border-outline-variant/5'}`}>
      <span className={`text-[10px] font-label font-medium uppercase ${checked ? 'text-secondary' : 'text-outline'}`}>{label}</span>
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange && onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-9 h-5 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-secondary shadow-[0_0_10px_rgba(255,185,95,0)] peer-checked:shadow-[0_0_15px_rgba(255,185,95,0.4)]" />
      </label>
    </div>
  );
}
