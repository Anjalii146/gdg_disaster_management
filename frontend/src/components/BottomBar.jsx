const feeds = [
  {
    label: 'Drone Feed Alpha',
    sublabel: '4K STREAM',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBDc2e0l4IanyA5hGA14Ea6dWBlkM4oQIk8w2LJdwbSINSgEDWIMxfp18crgj3TUxVhUPqC9vHCoJobL4ncDLI7TDIWZD6o9bdBZS418y7M1tIqf32UR8YLyu8XiY0i-WIC_LWmuw_xR_TuBsvoEQ8-k8n1R4m5D-RIfnT84c71k0bXJFWF_BvuxZYm7EHKZa3fQUn4mhpsEB57cgKzIrrMTjA-N0SO4OUFQs8iWmWEX_2qQR2Kt6teJ6hZd7LfVGX71oPKho1Uthg',
    rec: true,
  },
  {
    label: 'Edge Cam 02',
    sublabel: 'NIGHT VISION',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDb2bz6BCE2ZC13tCWAV03D6IYopZvLkTV227x9ua51tmMGh88OAGLGwlvHKVyZjjxgvZYgtdq4buYQRU22AbZgmCgiHs-lwI_gCAVE8lSJyZXgxTdEf0uDz-nddwKehRWLBkocE3WNyGP_6JTL8uRzhkcoyDGyNa-iAKnX6eHUfd2I8ODdIZJd1_gQ1qJur30czBYkiha0qFGJb7m98kPrkfKA-XZp9PlfUgkbd3UlySn5uYEAqztwV1p9kgry2sniBWMCLgd9Lrs',
  },
  {
    label: 'Thermal 01',
    sublabel: null,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBmInhjdhTMIAlNPRiiDYowPFboJizLynR6ObX6n2tA3BgcdgULpm7FkINdB4Mld9aefY4IVeD4yV-n18BCW3n5BAHDL70PKH1PSV-SdfdAa0g8xgJujNgVgBzQciLsZnG7NoxFJgmDvI0851KnRIG_xxaXNCRgEV2zhyfJvDxjg5Fm2Vsico9lSt2R0reQUJeLb0hkEUUjUss7aIFXL0FwKk50aLrKDbKY7A9Rg3YHYCik8oZrQd7lyc0xw8zHOegYlSOUU1RB7R4',
  },
  {
    label: 'UAV Stream [OFFLINE]',
    sublabel: null,
    image: null,
  },
];

export default function BottomBar() {
  return (
    <div className="h-44 bg-surface-container-low/90 backdrop-blur-2xl border-t border-primary/10 px-6 py-4 flex gap-4 overflow-x-auto shrink-0">
      {feeds.map((feed, i) => (
        <div
          key={i}
          className="flex-none w-64 h-full bg-surface-container-lowest rounded overflow-hidden relative group border border-outline-variant/10"
        >
          {feed.image ? (
            <>
              <img
                alt={feed.label}
                className="w-full h-full object-cover opacity-50 group-hover:opacity-80 transition-opacity"
                src={feed.image}
              />
              <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-surface-container-highest">
              <span className="material-symbols-outlined text-outline-variant text-4xl">
                no_photography
              </span>
            </div>
          )}

          {feed.rec && (
            <div className="absolute top-2 left-2 flex gap-1 items-center bg-black/60 px-1.5 py-0.5 rounded">
              <span className="w-1 h-1 bg-red-500 rounded-full animate-pulse" />
              <span className="text-[9px] font-bold text-white uppercase">REC</span>
            </div>
          )}

          <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center">
            <span
              className={`text-[10px] font-label font-bold bg-background/80 px-2 py-0.5 rounded uppercase ${
                feed.image ? 'text-primary' : 'text-outline'
              }`}
            >
              {feed.label}
            </span>
            {feed.sublabel && (
              <span className="text-[10px] text-white/50 font-space tracking-tighter">
                {feed.sublabel}
              </span>
            )}
          </div>

          {/* Corner Accents */}
          <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-outline" />
          <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-outline" />
          <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-outline" />
          <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-outline" />
        </div>
      ))}
    </div>
  );
}
