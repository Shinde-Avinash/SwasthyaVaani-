import React from "react";

export function LotusStethoscopeEmblem({ className = "w-8 h-8" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill="#FFFDF9" stroke="#B88A2E" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="26" stroke="#B88A2E" strokeOpacity="0.35" strokeWidth="1" />
      <path
        d="M32 13C27 21 27 28 32 34C37 28 37 21 32 13Z"
        fill="#C85A17"
        fillOpacity="0.2"
        stroke="#7A1F1F"
        strokeWidth="1.5"
      />
      <path
        d="M32 34C25 30 19 24 18 18C24 20 29 25 32 34Z"
        fill="#C85A17"
        fillOpacity="0.14"
        stroke="#B88A2E"
        strokeWidth="1.4"
      />
      <path
        d="M32 34C39 30 45 24 46 18C40 20 35 25 32 34Z"
        fill="#C85A17"
        fillOpacity="0.14"
        stroke="#B88A2E"
        strokeWidth="1.4"
      />
      <path
        d="M21 36C21 43.5 26 48 32 48C38 48 43 43.5 43 36"
        stroke="#7A1F1F"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="48" r="3.5" fill="#C85A17" stroke="#FFFDF9" strokeWidth="1.2" />
      <circle cx="21" cy="35" r="2" fill="#B88A2E" />
      <circle cx="43" cy="35" r="2" fill="#B88A2E" />
    </svg>
  );
}

function CarvedPillar({ side = "left" }) {
  return (
    <svg
      viewBox="0 0 18 240"
      preserveAspectRatio="none"
      className={`hidden sm:block absolute top-14 bottom-6 w-3.5 text-brass/40 pointer-events-none ${
        side === "left" ? "left-2" : "right-2"
      }`}
      fill="none"
      aria-hidden="true"
    >
      {/* Pillar Capital */}
      <path d="M2 2 H16 L13 12 H5 Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1" />
      {/* Fluted Shaft */}
      <line x1="6" y1="14" x2="6" y2="226" stroke="currentColor" strokeWidth="1" />
      <line x1="9" y1="14" x2="9" y2="226" stroke="#7A1F1F" strokeOpacity="0.22" strokeWidth="1.2" />
      <line x1="12" y1="14" x2="12" y2="226" stroke="currentColor" strokeWidth="1" />
      {/* Pillar Base */}
      <path d="M5 228 H13 L16 238 H2 Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function ToranaArchHeader({ title, subtitle, badge, leftAction }) {
  return (
    <div className="relative pt-2 pb-2 px-5 sm:px-7 border-b border-brass/35 bg-gradient-to-b from-sandstone-warm/80 to-transparent rounded-t-2xl shrink-0">
      {/* Scalloped Torana Arch Crest with Central Kalasha / Lotus Finial */}
      <div className="flex items-center justify-center gap-2 mb-1">
        <svg
          viewBox="0 0 600 18"
          preserveAspectRatio="none"
          className="w-full h-3.5 text-brass/55"
          aria-hidden="true"
        >
          <path
            d="M0 15 Q25 3 50 15 Q75 3 100 15 Q125 3 150 15 Q175 3 200 15 Q225 3 250 15 Q275 3 300 15 Q325 3 350 15 Q375 3 400 15 Q425 3 450 15 Q475 3 500 15 Q525 3 550 15 Q575 3 600 15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          {/* Central Kalasha / Lotus Finial */}
          <path d="M295 10 L300 2 L305 10 Z" fill="#C85A17" fillOpacity="0.85" />
          <circle cx="300" cy="11" r="2.8" fill="#7A1F1F" />
          <circle cx="150" cy="10" r="1.8" fill="#B88A2E" />
          <circle cx="450" cy="10" r="1.8" fill="#B88A2E" />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {leftAction}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#7A1F1F] tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-ink/70 truncate">
                <span className="text-brass/70 mr-1.5">—</span>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline text-[11px] font-medium text-brass/90 italic">
            सर्वे सन्तु निरामयाः
          </span>
          {badge && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-saffron/12 text-[#7A1F1F] border border-brass/45">
              {badge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function TempleCard({ children, className = "", pillars = false }) {
  return (
    <div className={`temple-card rounded-2xl ${className}`}>
      {/* Ornamental Corner Jaali / Mandala Filigree */}
      <svg
        className="absolute top-2 left-2 w-5 h-5 text-brass/40 pointer-events-none"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M2 18V2H18" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 10Q10 10 10 2" stroke="currentColor" strokeWidth="1" />
        <circle cx="5.5" cy="5.5" r="1.4" fill="currentColor" />
      </svg>
      <svg
        className="absolute top-2 right-2 w-5 h-5 text-brass/40 pointer-events-none"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 18V2H6" stroke="currentColor" strokeWidth="1.4" />
        <path d="M22 10Q14 10 14 2" stroke="currentColor" strokeWidth="1" />
        <circle cx="18.5" cy="5.5" r="1.4" fill="currentColor" />
      </svg>

      {pillars && (
        <>
          <CarvedPillar side="left" />
          <CarvedPillar side="right" />
        </>
      )}

      {children}
    </div>
  );
}

export function CulturalLotusLoader({ title, subtitle, stages, activeStage }) {
  return (
    <div className="py-7 px-6 flex flex-col items-center justify-center text-center space-y-4 step-enter">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg
          viewBox="0 0 100 100"
          className="w-20 h-20 lotus-spin text-brass"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M50 10 C56 24 56 34 50 42 C44 34 44 24 50 10 Z"
              fill="#C85A17"
              fillOpacity="0.18"
              stroke="#B88A2E"
              strokeWidth="1.2"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#7A1F1F] to-saffron shadow-md chakra-pulse" />
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#7A1F1F]">{title}</h3>
        {subtitle && <p className="text-xs sm:text-sm text-ink/75 mt-1">{subtitle}</p>}
      </div>

      {stages && stages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full max-w-xl">
          {stages.map((st, idx) => {
            const active = activeStage === idx;
            const done = activeStage > idx;
            return (
              <div
                key={st.key}
                className={`px-3 py-2 rounded-xl border text-xs transition-all ${
                  active
                    ? "bg-sandstone-cream border-saffron text-[#7A1F1F] shadow-sm font-semibold"
                    : done
                    ? "bg-tulsi/10 border-tulsi/40 text-tulsi font-medium"
                    : "bg-sandstone-ivory/60 border-brass/25 text-ink/55"
                }`}
              >
                <div>{idx + 1}. {st.label}</div>
                <div className="text-[11px] opacity-75">{st.detail}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
