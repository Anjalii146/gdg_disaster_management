import { useState, useRef } from 'react';

export default function LeftSidebar({ analysisResult, setAnalysisResult }) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [osintText, setOsintText] = useState('');
  const [osintScanning, setOsintScanning] = useState(false);
  const [taskType, setTaskType] = useState('general');
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setAnalysisResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`http://localhost:8000/analyze?task_type=${taskType}`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAnalysisResult(data);
    } catch (err) {
      console.error('Upload failed:', err);
      setAnalysisResult({ error: err.message });
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleOsintSubmit = async () => {
    if (!osintText.trim()) return;
    setOsintScanning(true);
    try {
      const res = await fetch('http://localhost:8000/analyze/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: osintText }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setOsintText('');
    } catch (err) {
      console.error('OSINT analysis failed:', err);
    } finally {
      setOsintScanning(false);
    }
  };

  const handleOsintKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleOsintSubmit();
    }
  };

  return (
    <aside className="w-80 flex flex-col bg-surface-container-low border-r border-[#222a3d]/20 h-full overflow-y-auto shrink-0">
      {/* Operator Info */}
      <div className="p-6 border-b border-outline-variant/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-md border border-primary/30 bg-surface-container-high flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-xl">person</span>
          </div>
          <div>
            <div className="text-xs font-bold font-space tracking-widest text-primary">
              OPERATOR_01
            </div>
            <div className="text-[10px] text-outline uppercase">Sector-7 Secure</div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-6">
        {/* Satellite Imagery Upload */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-label font-bold text-on-surface uppercase tracking-widest">
              Satellite Imagery
            </span>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
              className="bg-surface-container-high hover:bg-surface-container-highest text-[9px] text-primary border border-primary/30 rounded px-2 py-1 outline-none focus:border-primary cursor-pointer uppercase font-space tracking-widest"
            >
              <option value="general">Generic (ResNet-50)</option>
              <option value="fire">Fire / Smoke (YOLO)</option>
              <option value="flood">Flood (Prithvi-100M)</option>
              <option value="buildings">Damage (xView2)</option>
              <option value="deforestation">Deforestation (U-Net)</option>
              <option value="forecasting">SeasFire Forecast</option>
            </select>
          </div>
          <div
            className={`aspect-square bg-surface-container-lowest border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-6 text-center group transition-all cursor-pointer ${
              dragOver
                ? 'border-primary/80 bg-primary/5'
                : 'border-outline-variant/30 hover:border-primary/50'
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={() => setDragOver(false)}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files[0])}
            />
            {uploading ? (
              <>
                <span className="material-symbols-outlined text-primary mb-2 text-3xl animate-spin">
                  progress_activity
                </span>
                <p className="text-[10px] text-primary uppercase font-medium">
                  Analyzing...
                </p>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-outline-variant group-hover:text-primary mb-2 text-3xl">
                  cloud_upload
                </span>
                <p className="text-[10px] text-outline uppercase font-medium">
                  Drag-and-drop imagery zone
                </p>
                <span className="text-[9px] text-primary mt-2 font-space tracking-tighter">
                  AI Vision Active
                </span>
              </>
            )}
          </div>

          {/* Analysis Result */}
          {analysisResult && (
            <div className="p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/10 space-y-2">
              {analysisResult.error ? (
                <div className="text-[10px] text-tertiary font-bold uppercase">
                  Error: {analysisResult.error}
                </div>
              ) : (
                <>
                  <div className="text-[10px] text-primary font-bold uppercase tracking-widest">
                    Analysis Complete — {analysisResult.filename}
                  </div>
                  {analysisResult.predictions?.map((p, i) => (
                    <div key={i} className="flex justify-between items-center">
                      <span className="text-[10px] text-on-surface-variant truncate mr-2">
                        {p.label}
                      </span>
                      <span className="text-[10px] font-space font-bold text-on-surface">
                        {(p.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* OSINT Text Intel — WIRED */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-label font-bold text-on-surface uppercase tracking-widest">
              OSINT Text Intel
            </span>
            <span className="material-symbols-outlined text-sm text-outline">public</span>
          </div>
          <div className="relative">
            <textarea
              className="w-full h-32 bg-surface-container-lowest border-none rounded-lg text-xs font-mono text-on-surface-variant p-3 focus:ring-1 focus:ring-primary/40 resize-none placeholder-outline-variant/60"
              placeholder="PASTE INTELLIGENCE REPORTS:

Examples:
• 'Civilian reported large fire near Griffith Observatory at 14:00.'
• 'LAFD intercepted heavy smoke over Interstate 5.'
• 'Unverified tweets indicate possible flood in Sector 7.'"
              value={osintText}
              onChange={(e) => setOsintText(e.target.value)}
              onKeyDown={handleOsintKeyDown}
              disabled={osintScanning}
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5 px-2 py-1 bg-surface-container/80 backdrop-blur rounded text-[9px] text-primary border border-primary/20 uppercase font-bold">
              {osintScanning ? (
                <>
                  <span className="material-symbols-outlined text-secondary text-sm animate-spin">
                    progress_activity
                  </span>
                  Scanning...
                </>
              ) : (
                'NLP Threat Extraction Active'
              )}
            </div>
          </div>
          <button
            onClick={handleOsintSubmit}
            disabled={osintScanning || !osintText.trim()}
            className="w-full py-2 px-4 bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/20 rounded text-[10px] font-label font-bold text-primary uppercase tracking-widest transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            {osintScanning ? 'Processing…' : 'Submit Intel Report'}
          </button>
        </div>

        {/* Alert Legend */}
        <div className="pt-4 border-t border-outline-variant/10">
          <span className="text-[10px] font-label font-bold text-outline uppercase tracking-widest block mb-3">
            Alert Legend
          </span>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-sm bg-primary glow-emerald" />
              <span className="text-[10px] font-bold uppercase tracking-tighter">Safe Status</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-sm bg-secondary shadow-[0_0_15px_rgba(255,185,95,0.2)]" />
              <span className="text-[10px] font-bold uppercase tracking-tighter">
                Unverified / Warning
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-sm bg-tertiary glow-crimson" />
              <span className="text-[10px] font-bold uppercase tracking-tighter">
                Critical Threat
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
