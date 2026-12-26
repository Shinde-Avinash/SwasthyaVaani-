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
      <circle cx="32" cy="32" r="30" fill="var(--sv-input-bg)" stroke="#245B6E" strokeWidth="1.8" />
      <circle cx="32" cy="32" r="26" stroke="var(--sv-motif-stroke)" strokeOpacity="0.55" strokeWidth="1" />
      <path
        d="M32 13C27 21 27 28 32 34C37 28 37 21 32 13Z"
        fill="#5D96AA"
        fillOpacity="0.28"
        stroke="#245B6E"
        strokeWidth="1.5"
      />
      <path
        d="M32 34C25 30 19 24 18 18C24 20 29 25 32 34Z"
        fill="#5D96AA"
        fillOpacity="0.18"
        stroke="#5D96AA"
        strokeWidth="1.4"
      />
      <path
        d="M32 34C39 30 45 24 46 18C40 20 35 25 32 34Z"
        fill="#5D96AA"
        fillOpacity="0.18"
        stroke="#5D96AA"
        strokeWidth="1.4"
      />
      <path
        d="M21 36C21 43.5 26 48 32 48C38 48 43 43.5 43 36"
        stroke="#18343E"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="48" r="3.5" fill="#245B6E" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="21" cy="35" r="2" fill="#5D96AA" />
      <circle cx="43" cy="35" r="2" fill="#5D96AA" />
    </svg>
  );
}

function CarvedPillar({ side = "left" }) {
  return (
    <svg
      viewBox="0 0 18 240"
      preserveAspectRatio="none"
      className={`hidden sm:block absolute top-14 bottom-6 w-3.5 text-[var(--sv-motif-stroke)]/60 pointer-events-none ${
        side === "left" ? "left-2" : "right-2"
      }`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 2 H16 L13 12 H5 Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
      <line x1="6" y1="14" x2="6" y2="226" stroke="currentColor" strokeWidth="1" />
      <line x1="9" y1="14" x2="9" y2="226" stroke="var(--sv-motif-stroke)" strokeOpacity="0.4" strokeWidth="1.2" />
      <line x1="12" y1="14" x2="12" y2="226" stroke="currentColor" strokeWidth="1" />
      <path d="M5 228 H13 L16 238 H2 Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function ToranaArchHeader({ title, subtitle, badge, leftAction }) {
  return (
    <div className="relative pt-2 pb-2 px-5 sm:px-7 border-b border-[var(--sv-border)] bg-gradient-to-b from-[var(--sv-card-subtle)]/85 to-transparent rounded-t-2xl shrink-0">
      {/* Scalloped Torana Arch Crest with Central Kalasha / Lotus Finial */}
      <div className="flex items-center justify-center gap-2 mb-1">
        <svg
          viewBox="0 0 600 18"
          preserveAspectRatio="none"
          className="w-full h-3.5 text-[var(--sv-motif-stroke)]/80"
          aria-hidden="true"
        >
          <path
            d="M0 15 Q25 3 50 15 Q75 3 100 15 Q125 3 150 15 Q175 3 200 15 Q225 3 250 15 Q275 3 300 15 Q325 3 350 15 Q375 3 400 15 Q425 3 450 15 Q475 3 500 15 Q525 3 550 15 Q575 3 600 15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path d="M295 10 L300 2 L305 10 Z" fill="var(--sv-motif-stroke)" fillOpacity="0.9" />
          <circle cx="300" cy="11" r="2.8" fill="var(--sv-text-accent)" />
          <circle cx="150" cy="10" r="1.8" fill="var(--sv-motif-stroke)" />
          <circle cx="450" cy="10" r="1.8" fill="var(--sv-motif-stroke)" />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {leftAction}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--sv-text-primary)] tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[var(--sv-text-accent-small)] truncate font-medium">
                <span className="text-[var(--sv-motif-stroke)] mr-1.5">—</span>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline text-[11px] font-medium text-[var(--sv-text-accent-small)] italic">
            सर्वे सन्तु निरामयाः
          </span>
          {badge && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--sv-warning-bg)] text-[var(--sv-text-accent-small)] border border-[var(--sv-text-accent)]/45">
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
        className="absolute top-2 left-2 w-5 h-5 text-[var(--sv-motif-stroke)]/70 pointer-events-none"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M2 18V2H18" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 10Q10 10 10 2" stroke="currentColor" strokeWidth="1" />
        <circle cx="5.5" cy="5.5" r="1.4" fill="currentColor" />
      </svg>
      <svg
        className="absolute top-2 right-2 w-5 h-5 text-[var(--sv-motif-stroke)]/70 pointer-events-none"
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
          className="w-20 h-20 lotus-spin text-[#5D96AA]"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M50 10 C56 24 56 34 50 42 C44 34 44 24 50 10 Z"
              fill="#245B6E"
              fillOpacity="0.16"
              stroke="#8BB1C0"
              strokeWidth="1.2"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#18343E] to-[#245B6E] shadow-md chakra-pulse" />
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--sv-text-primary)]">{title}</h3>
        {subtitle && <p className="text-xs sm:text-sm text-[var(--sv-text-accent-small)] font-medium mt-1">{subtitle}</p>}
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
                    ? "bg-[var(--sv-btn-green-soft)] border-[var(--sv-btn-green)] text-[var(--sv-text-primary)] shadow-sm font-semibold"
                    : done
                    ? "bg-[var(--sv-success-bg)] border-[var(--sv-success-border)] text-[var(--sv-btn-green)] font-medium"
                    : "bg-[var(--sv-card-subtle)] border-[var(--sv-border)] text-[var(--sv-text-muted)]"
                }`}
              >
                <div>{idx + 1}. {st.label}</div>
                <div className="text-[11px] opacity-80">{st.detail}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
