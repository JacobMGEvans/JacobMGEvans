import type React from 'react';
import { useState, useEffect, useMemo } from 'react';
import type { UserLocation } from '../lib/presence';

export type DetailsPanelProps = {
  user: UserLocation | null;
};

export type PingMeta = {
  label: string;
  colorClass: string;
  dotColor: string;
};

export function getPingMeta(ping?: number): PingMeta {
  if (typeof ping !== 'number' || Number.isNaN(ping)) {
    return {
      label: 'SIM',
      colorClass: 'text-[#00f0ff]',
      dotColor: '#00f0ff',
    };
  }
  if (ping < 60) {
    return {
      label: `${ping}ms`,
      colorClass: 'text-cyber-green',
      dotColor: '#39ff14',
    };
  }
  if (ping <= 140) {
    return {
      label: `${ping}ms`,
      colorClass: 'text-cyber-yellow',
      dotColor: '#fef851',
    };
  }
  return {
    label: `${ping}ms`,
    colorClass: 'text-cyber-red',
    dotColor: '#ff003c',
  };
}

function hashId(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const BACKGROUNDS = [
  'Stationed at Olympic Sector relay tower monitoring coastal edge traffic.',
  'Former enterprise architect now routing decentralized mesh nodes from the Cascades.',
  'High-altitude field operator balancing trail telemetry with low-latency systems.',
  'Maintains hardened TypeScript edge workers out of a foggy Puget Sound outpost.',
  'Open-source contributor tracking distributed consensus across night shifts.',
  'Veteran systems specialist specializing in zero-downtime edge migrations.',
] as const;

const SKILLS = [
  'Edge Workers: Expert',
  'Netrunner Ops: Advanced',
  'TypeScript DX: Master',
  'Distributed Systems: Proficient',
  'Telemetry Analysis: Expert',
  'Trail Recon: Advanced',
  'Zero-Trust Routing: Proficient',
  'React Architecture: Expert',
] as const;

const AFFILIATIONS = [
  'Olympic Sector',
  'Cascade Relay',
  'Pack Telemetry Guild',
  'Edge Architect Collective',
  'Independent Netrunner',
  'Puget Mesh Ops',
] as const;

const SECTORS = [
  'Olympic Sector',
  'Cascade Relay',
  'Hoh Rainforest Node',
  'Puget Sound Core',
  'Columbia Gorge Link',
  'Pacific Ridge Array',
] as const;

function getDeterministicDetails(userId: string) {
  const seed = hashId(userId);
  const firstSkillIdx = seed % SKILLS.length;
  const secondSkillOffset = 1 + ((seed >>> 4) % (SKILLS.length - 1));
  const secondSkillIdx = (firstSkillIdx + secondSkillOffset) % SKILLS.length;

  return {
    background: BACKGROUNDS[seed % BACKGROUNDS.length],
    skills: [SKILLS[firstSkillIdx], SKILLS[secondSkillIdx]],
    affiliation: AFFILIATIONS[(seed >>> 6) % AFFILIATIONS.length],
    sector: SECTORS[(seed >>> 9) % SECTORS.length],
    clearance: `LEVEL ${(seed % 3) + 2}`,
  };
}

export const DetailsPanel: React.FC<DetailsPanelProps> = ({ user }) => {
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);

  useEffect(() => {
    if (!user) {
      setIsScanning(false);
      setScanProgress(0);
      setScanComplete(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setIsScanning(false);
      setScanProgress(100);
      setScanComplete(true);
      return;
    }

    setIsScanning(true);
    setScanProgress(0);
    setScanComplete(false);

    const interval = window.setInterval(() => {
      setScanProgress((prev) => {
        const next = prev + 10;
        if (next >= 100) {
          window.clearInterval(interval);
          setIsScanning(false);
          setScanComplete(true);
          return 100;
        }
        return next;
      });
    }, 38);

    return () => window.clearInterval(interval);
  }, [user?.id]);

  const userDetails = useMemo(
    () => (user ? getDeterministicDetails(user.id) : null),
    [user?.id]
  );

  const pingMeta = getPingMeta(user?.ping);

  return (
    <div className="h-full overflow-y-auto text-gray-200 font-mono p-4 md:p-5 space-y-4">
      {/* Holographic wolf scanner frame */}
      <div className="relative h-36 border border-[#00f0ff]/45 overflow-hidden bg-[#04090a] shadow-[0_0_20px_rgba(0,240,255,0.16)]">
        <img
          src="/hud-wolf-scanner.webp"
          alt="Wolf holographic target scanner"
          className={`w-full h-full object-cover transition-all duration-500 ${
            isScanning
              ? 'opacity-70 scale-105 saturate-125'
              : scanComplete
                ? 'opacity-55 scale-100 brightness-90'
                : 'opacity-80 scale-100'
          }`}
        />

        {/* Subtle obsidian-pine vignette for crisp readability */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(6,13,14,0.18) 0%, rgba(6,13,14,0.72) 100%)',
          }}
        />

        {/* Sweeping magenta scan bar while scanning */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-[#df00fe] to-transparent shadow-[0_0_12px_#df00fe] animate-[hudScanSweep_1.2s_ease-in-out_infinite]" />
          </div>
        )}

        {/* Corner lock brackets */}
        <div className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#00f0ff]/90 pointer-events-none" />
        <div className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#00f0ff]/90 pointer-events-none" />
        <div className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#00f0ff]/90 pointer-events-none" />
        <div className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#00f0ff]/90 pointer-events-none" />

        {/* Scan progress bar overlay */}
        {isScanning && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-end pb-3 px-4"
            role="status"
            aria-live="polite"
          >
            <div className="w-full h-1.5 bg-black/70 border border-[#df00fe]/40 mb-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#00f0ff] to-[#df00fe] transition-[width] duration-75"
                style={{ width: `${scanProgress}%` }}
              />
            </div>
            <div className="text-[10px] tracking-[0.2em] text-cyber-yellow uppercase">
              Acquiring Telemetry: {scanProgress}%
            </div>
          </div>
        )}

        {/* Target lock reticle overlay when scan completes */}
        {scanComplete && user && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="absolute w-16 h-16 border border-cyber-yellow/60 rounded-full flex items-center justify-center animate-[pulse_2.2s_ease-in-out_infinite]">
              <div className="w-10 h-10 border border-[#00f0ff]/75 rotate-45" />
            </div>
            <div className="relative z-10 px-3 py-1 bg-[#060d0e]/80 border border-[#00f0ff]/50 text-center">
              <div className="text-cyber-yellow text-sm font-bold tracking-wider">
                {user.name || user.id.toUpperCase()}
              </div>
              <div className="text-[#00f0ff] text-[10px] tracking-[0.18em] uppercase">
                LOCK: {user.affiliation || 'NETRUNNER'}
              </div>
            </div>
          </div>
        )}

        {/* Standby frame label */}
        {!user && (
          <div className="absolute bottom-2 left-2.5 right-2.5 flex justify-between items-center text-[9px] tracking-[0.18em] text-[#00f0ff]/85 uppercase pointer-events-none">
            <span>Wolf Reticle</span>
            <span className="text-cyber-yellow/80">Standby</span>
          </div>
        )}
      </div>

      {user ? (
        <div className="space-y-3.5 text-xs">
          {/* Core telemetry */}
          <div className="border-l-2 border-[#00f0ff] pl-3 py-1 bg-white/[0.02]">
            <h3 className="text-cyber-yellow text-[11px] mb-2 uppercase tracking-[0.18em]">
              Node Telemetry
            </h3>
            <ul className="space-y-1.5">
              <li className="flex justify-between gap-2">
                <span className="text-[#00f0ff]/80">ID</span>
                <span className="text-white font-semibold">{user.id}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#00f0ff]/80">COORDS</span>
                <span className="text-gray-200 tabular-nums">
                  {user.lat.toFixed(4)}, {user.lng.toFixed(4)}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#00f0ff]/80">STATUS</span>
                <span
                  className={
                    user.status === 'ACTIVE'
                      ? 'text-cyber-green'
                      : 'text-cyber-yellow'
                  }
                >
                  {user.status || 'ACTIVE'}
                </span>
              </li>
              <li className="flex justify-between gap-2 items-center">
                <span className="text-[#00f0ff]/80">PING</span>
                <span
                  className={`inline-flex items-center gap-1.5 tabular-nums font-semibold ${pingMeta.colorClass}`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: pingMeta.dotColor }}
                  />
                  {pingMeta.label}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#00f0ff]/80">NETWORK</span>
                <span className="text-gray-200">
                  {user.networkType || 'EDGE-RELAY'}
                </span>
              </li>
              {user.sector && (
                <li className="flex justify-between gap-2">
                  <span className="text-[#00f0ff]/80">REGION</span>
                  <span className="text-gray-300 text-right">
                    {user.sector}
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Enriched deterministic profile */}
          {scanComplete && userDetails && (
            <>
              <div className="border-l-2 border-[#df00fe] pl-3 py-1 bg-white/[0.02]">
                <h4 className="text-[#df00fe] text-[10px] mb-1 uppercase tracking-[0.18em]">
                  Relay Sector
                </h4>
                <p className="text-gray-200 text-xs">{userDetails.sector}</p>
                <p className="text-gray-400 text-[11px] leading-relaxed mt-1">
                  {userDetails.background}
                </p>
              </div>

              <div className="border-l-2 border-cyber-green pl-3 py-1 bg-white/[0.02]">
                <h4 className="text-cyber-green text-[10px] mb-1.5 uppercase tracking-[0.18em]">
                  Capabilities
                </h4>
                <ul className="text-gray-200 text-[11px] space-y-1">
                  {userDetails.skills.map((skill) => (
                    <li key={skill} className="flex items-center gap-2">
                      <span className="w-1 h-1 bg-[#00f0ff]" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-l-2 border-cyber-yellow pl-3 py-1 bg-white/[0.02]">
                <h4 className="text-cyber-yellow text-[10px] mb-1 uppercase tracking-[0.18em]">
                  Affiliation
                </h4>
                <p className="text-gray-200 text-xs">
                  {userDetails.affiliation}
                </p>
              </div>

              <div className="text-[9px] text-[#00f0ff]/65 border-t border-[#00f0ff]/20 pt-2 flex justify-between uppercase tracking-[0.16em]">
                <span>{userDetails.clearance}</span>
                <span>Sim Telemetry</span>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="text-cyber-yellow text-xs tracking-[0.2em] uppercase mb-2">
            No Target Locked
          </div>
          <p className="text-gray-400 text-xs max-w-[16rem] leading-relaxed">
            Hover or click any node pin on the map to run a simulated telemetry
            scan.
          </p>
          <div className="mt-5 w-12 h-12 border border-[#00f0ff]/30 rounded-full flex items-center justify-center">
            <div className="w-7 h-7 border border-[#df00fe]/50 rounded-full flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-[#00f0ff]/80 rounded-full animate-pulse" />
            </div>
          </div>
          <div className="mt-3 text-[10px] tracking-[0.2em] text-[#00f0ff]/65 uppercase">
            Scanner Armed
          </div>
        </div>
      )}

      {/* Animated scan footer bar */}
      <div className="h-1 bg-[#00f0ff]/10 overflow-hidden relative">
        <div className="h-full w-1/4 bg-gradient-to-r from-transparent via-[#00f0ff]/60 to-transparent animate-[scanBar_3s_ease-in-out_infinite]" />
      </div>

      <style>{`
        @keyframes scanBar {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(420%); }
        }
        @keyframes hudScanSweep {
          0% { top: 0%; opacity: 0; }
          15%, 85% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};
