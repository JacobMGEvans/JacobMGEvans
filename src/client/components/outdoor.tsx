import { CompassIcon, MountainIcon, ShieldIcon } from './icons';

const trailHighlights = [
  'Experienced backpacker with multi-day alpine trail mileage',
  'All-season camping across rain, wind, and high-country weather',
  'Passionate about wildlife conservation and keeping wild spaces wild',
] as const;

const ethosPillars = ['Intelligence', 'Adaptability', 'Community'] as const;

export function OutdoorSection() {
  return (
    <section
      id="outdoor"
      className="max-w-6xl mx-auto px-6 py-20 reveal-on-scroll"
    >
      <div className="mb-10">
        <p className="section-eyebrow">04 // PACIFIC NORTHWEST</p>
        <h2 className="section-title">Trails &amp; The Pack</h2>
      </div>

      <div className="space-y-14 md:space-y-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-mountain-blue mb-3">
              <MountainIcon className="w-4 h-4" />
              <span>Hiking &amp; Camping</span>
            </div>
            <h3 className="font-heading text-2xl md:text-3xl font-bold text-white mb-4">
              Conserving the Wild
            </h3>
            <p className="font-body text-slate-200/90 leading-relaxed mb-5 text-[15px] md:text-base">
              Getting off-grid across the Pacific Northwest — from steep climbs
              up Mt. Ellinor to quiet ridgelines deep in the Olympics — resets
              perspective and fuels the creativity I bring back to engineering.
            </p>
            <ul className="space-y-2.5 font-body text-sm text-slate-300/90">
              {trailHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 inline-block w-1.5 h-1.5 rounded-full bg-mountain-blue shrink-0"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-7">
            <div className="photo-frame relative aspect-[3/2] rounded-2xl overflow-hidden">
              <img
                src="/olympic-ridge-dusk.webp"
                alt="High-alpine ridge trail in the Olympic Mountains at blue hour"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-mountain-blue/35 bg-forest-dark/80 backdrop-blur-md px-3 py-1 font-mono text-[11px] tracking-widest uppercase text-mountain-blue">
                <CompassIcon className="w-3 h-3" />
                OLYMPIC RANGE · PNW
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 order-2 md:order-1">
            <div className="photo-frame relative aspect-[3/2] rounded-2xl overflow-hidden">
              <img
                src="/wolf-forest-portrait.webp"
                alt="Wild Pacific Northwest gray wolf standing among mossy old-growth cedars in the rain"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-mountain-blue/35 bg-forest-dark/80 backdrop-blur-md px-3 py-1 font-mono text-[11px] tracking-widest uppercase text-slate-200">
                CANIS LUPUS · RESILIENCE
              </span>
            </div>
          </div>

          <div className="md:col-span-5 order-1 md:order-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-mountain-blue mb-3">
              <ShieldIcon className="w-4 h-4" />
              <span>Pack Ethos</span>
            </div>
            <h3 className="font-heading text-2xl md:text-3xl font-bold text-white mb-4">
              Wolf Pack Ethos
            </h3>
            <p className="font-body text-slate-200/90 leading-relaxed mb-4 text-[15px] md:text-base">
              Wolves embody the balance of intelligence, strength, adaptability,
              and community — values that shape how I show up both outside and
              inside the terminal.
            </p>
            <p className="font-body text-slate-300/90 leading-relaxed mb-6 text-[15px] md:text-base">
              Their resilience in harsh terrain mirrors great engineering teams:
              trusting the pack, communicating clearly, and adapting fast when
              conditions change.
            </p>
            <div className="flex flex-wrap gap-2">
              {ethosPillars.map((pillar) => (
                <span key={pillar} className="cyber-badge text-[11px]">
                  {pillar}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
