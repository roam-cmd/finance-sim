import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  HelpCircle,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { DistrictMonumentIcon } from '../components/game/DistrictMonumentIcon';
import { ThemeToggle } from '../components/ThemeToggle';
import { TutorialModal } from '../components/TutorialModal';
import {
  HalftoneCityGridCanvas,
  type CityGridHoverInfo,
} from '../components/visuals/HalftoneCityGridCanvas';
import { DISTRICT_METADATA } from '../constants/gameData';
import { useAuth } from '../context/useAuth';
import type { DistrictType } from '../types/game';

const DISTRICT_ORDER: DistrictType[] = [
  'university',
  'residential',
  'bank',
  'market',
  'city_center',
  'office',
  'slums',
  'hospital',
  'investment',
];

export function HomePage() {
  const { user } = useAuth();
  const [showTutorial, setShowTutorial] = useState(false);
  const [hoveredTile, setHoveredTile] = useState<CityGridHoverInfo | null>(
    null,
  );

  return (
    <div className="min-h-screen bg-canvas bg-halftone-grain text-cream flex flex-col">
      {/* Top Navigation */}
      <header className="border-b-2 halftone-border border-cream/25 halftone-header backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-cream hover:text-brass transition-colors"
          >
            <Landmark className="w-5 h-5 text-brass" aria-hidden="true" />
            <span className="font-dots text-xl font-bold tracking-tight">
              Assay Coin
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="halftone-btn px-3.5 py-2 border-2 halftone-border border-cream/30 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass hover:text-brass transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              How to Play
            </button>

            <Link
              to={user ? '/lobby' : '/login'}
              className="halftone-btn px-4 py-2 bg-primary border border-primary-hover text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center gap-1.5"
            >
              {user ? 'Enter Player Hub' : 'Sign In / Play'}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Interactive Halftone 9x9 City Grid Hero */}
        <section className="border-b-2 halftone-border border-cream/20 overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="font-dots text-xs font-bold uppercase tracking-[0.22em] text-brass">
                Printed in Dots · Urban Economics Board Game
              </p>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-cream leading-[1.1]">
                Master Personal Finance on a Living 9×9 City Grid.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-muted max-w-xl">
                <strong className="text-cream">Assay Coin</strong> turns
                real-world banking, student debt, compounding interest, and
                career upskilling into a 20-round turn-based strategy match.
                Choose a persona, step across nine economic districts without
                dice luck, and build the strongest balance sheet.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={user ? '/lobby' : '/login'}
                  className="halftone-btn px-6 py-3 bg-primary border border-primary-hover text-on-primary text-sm font-semibold tracking-wide hover:bg-primary-hover transition-colors inline-flex items-center gap-2"
                >
                  {user ? 'Open Player Hub' : 'Play Assay Coin'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => setShowTutorial(true)}
                  className="halftone-btn px-5 py-3 border-2 halftone-border border-brass/70 bg-surface text-brass text-sm font-semibold tracking-wide hover:bg-brass/10 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                  How to Play
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-80 sm:h-96 border-2 halftone-border border-brass/55 halftone-surface overflow-hidden flex flex-col">
                <div className="flex-1 min-h-0">
                  <HalftoneCityGridCanvas onHoverTile={setHoveredTile} />
                </div>
                <div className="border-t halftone-border border-cream/20 bg-canvas/85 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-dots uppercase tracking-[0.14em] text-brass">
                    {hoveredTile
                      ? `(${hoveredTile.x}, ${hoveredTile.y}) · ${
                          DISTRICT_METADATA[hoveredTile.district].name
                        }${
                          hoveredTile.isMonument
                            ? ` · ${DISTRICT_METADATA[hoveredTile.district].monumentName}`
                            : ' · 1-Step Move Preview'
                        }`
                      : 'Hover any tile to preview 1-step Chebyshev range'}
                  </span>
                  <span className="money text-muted">
                    20 ROUNDS · 9 DISTRICTS
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Pillars */}
        <section className="border-b-2 halftone-border border-cream/20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border-2 halftone-border border-cream/20 halftone-surface p-5">
              <Compass
                className="w-5 h-5 text-brass mb-3"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-cream mb-1.5">
                No Dice — 1-Step Routing
              </h2>
              <p className="text-xs leading-relaxed text-muted">
                Move 1 square in any direction (8 surrounding tiles) each turn.
                Plan routes around unsteppable District Monuments and scout
                adjacent events before committing.
              </p>
            </div>

            <div className="border-2 halftone-border border-cream/20 halftone-surface p-5">
              <BookOpen
                className="w-5 h-5 text-emerald-accent mb-3"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-cream mb-1.5">
                Two-Phase Lessons
              </h2>
              <p className="text-xs leading-relaxed text-muted">
                Every event tile opens a Dispatch Bulletin explaining the
                real-world concept—like interest capitalization, inflation, or
                house hacking—before you end your turn.
              </p>
            </div>

            <div className="border-2 halftone-border border-cream/20 halftone-surface p-5">
              <ShieldCheck
                className="w-5 h-5 text-brass mb-3"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-cream mb-1.5">
                Asymmetric Personas
              </h2>
              <p className="text-xs leading-relaxed text-muted">
                Play as Fresh Graduate, Freelancer, Family, or Debt Survivor—each
                with unique starting cash, liabilities, and passive district
                abilities.
              </p>
            </div>
          </div>
        </section>

        {/* 9 Districts Overview */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 halftone-border border-cream/20 pb-3 mb-6">
            <div>
              <p className="font-dots text-[11px] font-bold uppercase tracking-[0.2em] text-brass">
                City Topology
              </p>
              <h2 className="text-2xl font-bold text-cream">
                The 9 Financial Districts
              </h2>
            </div>
            <span className="money text-xs text-muted">
              81 TILES · 9 MONUMENTS
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DISTRICT_ORDER.map((id) => {
              const d = DISTRICT_METADATA[id];
              return (
                <div
                  key={id}
                  className={`${d.washClass} halftone-tile-wash border-2 halftone-border border-cream/20 p-4 flex items-start gap-3`}
                >
                  <div
                    className="p-2 border halftone-border border-cream/25 bg-canvas/75 shrink-0"
                    style={{ color: d.badgeColor }}
                  >
                    <DistrictMonumentIcon district={id} className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-cream">{d.name}</h3>
                    <p className="text-[11px] text-brass font-medium mb-1">
                      {d.monumentName}
                    </p>
                    <p className="text-xs text-muted leading-relaxed">
                      {d.theme}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t-2 halftone-border border-cream/20 halftone-surface py-5 px-4 text-center text-[11px] text-muted">
        Assay Coin · Educational financial simulation — not investment, tax, or
        legal advice.
      </footer>

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
    </div>
  );
}
