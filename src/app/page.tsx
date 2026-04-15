"use client";

import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import gsap from "gsap";

const WebGLBackground = dynamic(() => import("./components/WebGLBackground"), {
  ssr: false,
});

/* ═══════════════════════════════════════════════
   SLIDE DECK SHELL
   ═══════════════════════════════════════════════ */
function SlideDeck({ children }: { children: ReactNode[] }) {
  const [current, setCurrent] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const total = children.length;
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const deckRef = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (isAnimating) return;
      const next = Math.max(0, Math.min(total - 1, current + dir));
      if (next === current) return;

      setIsAnimating(true);
      const outEl = slideRefs.current[current];
      const inEl = slideRefs.current[next];

      // Kill any running animations on these elements
      if (outEl) gsap.killTweensOf(outEl);
      if (inEl) gsap.killTweensOf(inEl);

      const tl = gsap.timeline({
        onComplete: () => {
          setCurrent(next);
          setIsAnimating(false);
        },
      });

      // Out — fade + slight slide
      if (outEl) {
        tl.to(outEl, {
          opacity: 0,
          y: dir > 0 ? -40 : 40,
          duration: 0.5,
          ease: "power3.inOut",
        }, 0);
      }

      // In — fade up from below
      if (inEl) {
        gsap.set(inEl, { opacity: 0, y: dir > 0 ? 60 : -60, pointerEvents: "none" });
        tl.to(inEl, {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power3.out",
          onComplete: () => {
            if (inEl) inEl.style.pointerEvents = "auto";
            // Stagger-animate children with [data-animate]
            const animEls = inEl?.querySelectorAll("[data-animate]");
            if (animEls?.length) {
              gsap.fromTo(
                Array.from(animEls),
                { opacity: 0, y: 25, filter: "blur(4px)" },
                { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, stagger: 0.08, ease: "power2.out" }
              );
            }
          },
        }, 0.15);
      }
    },
    [current, total, isAnimating],
  );

  // Keyboard navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        go(-1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Initial animation for first slide
  useEffect(() => {
    const firstSlide = slideRefs.current[0];
    if (firstSlide) {
      gsap.fromTo(firstSlide, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, ease: "power3.out", delay: 0.3 });
      const animEls = firstSlide.querySelectorAll("[data-animate]");
      if (animEls.length) {
        gsap.fromTo(
          Array.from(animEls),
          { opacity: 0, y: 30, filter: "blur(6px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.8, stagger: 0.12, ease: "power2.out", delay: 0.6 }
        );
      }
    }
  }, []);

  return (
    <div ref={deckRef} className="fixed inset-0 overflow-hidden">
      {/* WebGL Background */}
      <WebGLBackground currentSlide={current} />

      {/* Vignette overlay */}
      <div className="fixed inset-0 z-[1] pointer-events-none" style={{
        background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.4) 100%)",
      }} />

      {/* Slide viewport */}
      <div className="absolute inset-0 z-[2] flex items-center justify-center">
        <div className="relative w-full h-full" style={{ aspectRatio: "16/9", maxWidth: "100%", maxHeight: "100%" }}>
          {children.map((child, i) => (
            <div
              key={i}
              ref={(el) => { slideRefs.current[i] = el; }}
              className="absolute inset-0"
              style={{
                opacity: i === 0 ? 1 : 0,
                pointerEvents: i === 0 ? "auto" : "none",
              }}
            >
              {child}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows */}
      <button
        onClick={() => go(-1)}
        className={`fixed left-5 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white/80 transition-all duration-300 backdrop-blur-sm cursor-pointer ${current === 0 ? "opacity-0 pointer-events-none" : ""}`}
        aria-label="Previous slide"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <button
        onClick={() => go(1)}
        className={`fixed right-5 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white/80 transition-all duration-300 backdrop-blur-sm cursor-pointer ${current === total - 1 ? "opacity-0 pointer-events-none" : ""}`}
        aria-label="Next slide"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>

      {/* Progress dots */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3">
        <div className="flex gap-1.5 bg-white/[0.03] border border-white/[0.06] rounded-full px-3 py-2 backdrop-blur-md">
          {Array.from({ length: total }).map((_, i) => (
            <button
              key={i}
              onClick={() => {
                if (i !== current && !isAnimating) {
                  go(i > current ? 1 : -1);
                }
              }}
              className={`rounded-full transition-all duration-500 cursor-pointer ${
                i === current
                  ? "w-6 h-1.5 bg-white/70"
                  : "w-1.5 h-1.5 bg-white/20 hover:bg-white/40"
              }`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
        <span className="text-[10px] text-white/25 tabular-nums font-medium tracking-wider">
          {String(current + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   SHARED COMPONENTS
   ═══════════════════════════════════════════════ */
function MoveXLogo({ className = "", size = "small" }: { className?: string; size?: "small" | "medium" | "large" }) {
  const dims = { small: { w: 90, h: 22 }, medium: { w: 120, h: 29 }, large: { w: 160, h: 39 } };
  const { w, h } = dims[size];
  return (
    <Image
      src="/movex.svg"
      alt="MoveX"
      width={w}
      height={h}
      className={`brightness-100 ${className}`}
      priority
    />
  );
}

function SlideHeader({ right }: { right?: string }) {
  return (
    <div className="flex justify-between items-center w-full mb-auto z-10" data-animate>
      <MoveXLogo size="small" />
      {right && <span className="text-[0.55em] text-white/30 tracking-wider font-light">{right}</span>}
    </div>
  );
}

function PageNumber({ n }: { n: string }) {
  return (
    <span className="absolute top-[3.5%] right-[5%] text-[0.55em] text-white/20 z-10 font-light tabular-nums">{n}</span>
  );
}

function Arrow() {
  return (
    <svg width="28" height="12" viewBox="0 0 28 12" className="text-white/20 shrink-0">
      <path d="M0,6 L24,6 M20,2 L24,6 L20,10" stroke="currentColor" fill="none" strokeWidth="1" />
    </svg>
  );
}

/* ═══════════════════════════════════════════════
   SLIDES
   ═══════════════════════════════════════════════ */

/* ─── Slide 1: Hero ─── */
function Slide1() {
  return (
    <section className="slide items-center justify-center text-center">
      <div data-animate className="mb-6">
        <MoveXLogo size="medium" />
      </div>
      <h1 className="text-[4.5vw] font-extrabold leading-[1.08] max-w-[80%] tracking-tight" data-animate>
        Vol never sleeps.<br />Neither do the brave.
      </h1>
      {/* Animated ticker bar */}
      <div className="absolute bottom-0 left-0 right-0 z-10 overflow-hidden border-t border-white/[0.06]" data-animate>
        <div className="ticker-track flex gap-[4vw] py-[1.2%] text-[0.6em] text-white/30 font-light tracking-wider whitespace-nowrap">
          <TickerItem symbol="ETH" />
          <TickerItem symbol="BTC" />
          <TickerItem symbol="L2" />
          <TickerItem symbol="ETH/BTC" />
          <TickerItem symbol="GAS" />
          <TickerItem symbol="SOL" />
          <TickerItem symbol="ARB" />
          <TickerItem symbol="ETH" />
          <TickerItem symbol="BTC" />
          <TickerItem symbol="L2" />
          <TickerItem symbol="ETH/BTC" />
          <TickerItem symbol="GAS" />
          <TickerItem symbol="SOL" />
          <TickerItem symbol="ARB" />
        </div>
      </div>
    </section>
  );
}

function TickerItem({ symbol }: { symbol: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="text-white/50">{symbol}</span>
      <span className="text-white/15">|</span>
    </span>
  );
}

/* ─── Slide 2: On-chain Infrastructure ─── */
function Slide2() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange" />
      <PageNumber n="01" />
      <div className="flex flex-1 items-end justify-between z-10 gap-8">
        <div className="flex flex-col gap-4 max-w-[50%] pb-[4%]">
          <h2 className="text-[3.8vw] font-extrabold leading-[1.05] tracking-tight" data-animate>
            On-chain<br />infrastructure<br />is here.
          </h2>
          <p className="text-[0.72em] text-white/40 leading-relaxed max-w-[90%] font-light" data-animate>
            DeFi evolved from experimental smart contracts
            managing less than <span className="text-white/80 font-medium">$300M in 2018</span> to
            sophisticated financial infrastructure securing
            over <span className="text-white/80 font-medium">$130 billion</span> in total value locked by <span className="text-white/80 font-medium">early 2026</span>.
          </p>
        </div>
        <div className="flex items-end gap-[2.5vw] pb-[4%] pr-[2%]">
          <div className="flex flex-col items-center gap-3" data-animate>
            <span className="text-[0.55em] text-white/30 font-light">2018</span>
            <div className="w-[7vw] h-[7vw] rounded-lg flex items-end justify-center pb-2" style={{ background: 'linear-gradient(180deg, #fce34b 0%, #e6cc00 100%)' }}>
              <span className="text-black/80 font-bold text-[1em]">$300M</span>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3" data-animate>
            <span className="text-[0.55em] text-white/30 font-light">2026</span>
            <div className="w-[7vw] h-[20vw] rounded-lg flex items-start justify-center pt-4" style={{ background: 'linear-gradient(180deg, #c4b5fd 0%, #7c3aed 50%, #4c1d95 100%)' }}>
              <span className="text-white font-bold text-[1.2em]">$130B</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 3: Liquidity ─── */
function Slide3() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="02" />
      <div className="flex flex-col flex-1 z-10">
        <div className="mt-4">
          <h2 className="text-[3.5vw] font-extrabold leading-[1.05] tracking-tight" data-animate>
            Liquidity is<br />on-chain
          </h2>
          <p className="text-[0.65em] text-white/35 mt-3 max-w-[40%] leading-relaxed font-light" data-animate>
            On-chain perps OI grew 5-8x from early 2024 to peak 2025.
          </p>
        </div>
        <div className="flex-1 relative mt-4" data-animate>
          <svg className="w-full h-full" viewBox="0 0 800 250" preserveAspectRatio="none">
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f5d800" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#f5d800" stopOpacity="0" />
              </linearGradient>
              <filter id="chartGlow">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <path d="M0,240 C100,238 200,230 300,200 C400,160 500,100 600,40 C650,20 700,15 720,18 C740,22 780,60 800,80 L800,250 L0,250 Z" fill="url(#chartGrad)" />
            <path d="M0,240 C100,238 200,230 300,200 C400,160 500,100 600,40 C650,20 700,15 720,18 C740,22 780,60 800,80" fill="none" stroke="#f5d800" strokeWidth="1.5" filter="url(#chartGlow)" />
            <circle cx="720" cy="18" r="4" fill="#f5d800">
              <animate attributeName="r" values="4;6;4" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0.6;1" dur="2s" repeatCount="indefinite" />
            </circle>
          </svg>
          <div className="absolute top-0 right-[12%] text-[0.65em]" data-animate>
            <span className="text-white/40 font-light">Peak OI reached </span>
            <span className="text-[#f5d800] font-bold">$13.8B</span>
            <span className="text-white/40 font-light"> in 2025</span>
          </div>
        </div>
        <div className="z-10 pb-2" data-animate>
          <p className="text-[0.55em] text-white/30 font-light">
            <span className="text-[#f5d800] font-medium">Uniswap volume</span> regularly matches or exceeds Coinbase spot volume on major pairs
          </p>
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 4: Institutions ─── */
function Slide4() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="03" />
      <div className="flex flex-col flex-1 items-center justify-center text-center z-10">
        <span className="text-[0.55em] uppercase tracking-[0.25em] text-white/25 mb-4 font-light" data-animate>Institutional Adoption</span>
        <h2 className="text-[3.5vw] font-extrabold leading-[1.05] mb-12 tracking-tight" data-animate>
          Institutions are looking.
        </h2>
        <div className="flex gap-[12vw] mb-14" data-animate>
          <div className="flex flex-col items-center">
            <span className="text-[4.2vw] font-extrabold text-white tracking-tight">$50B</span>
            <span className="text-[0.6em] text-white/30 mt-1 font-light">BIT &amp; KPI copied</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[4.2vw] font-extrabold text-white tracking-tight">$25B</span>
            <span className="text-[0.6em] text-white/30 mt-1 font-light">CME crypto daily OI avg</span>
          </div>
        </div>
        <div className="flex gap-8 items-center text-[0.75em] text-white/30 font-medium tracking-[0.1em]" data-animate>
          <span className="uppercase">Talos</span>
          <span className="text-white/10">|</span>
          <span>Fireblocks</span>
          <span className="text-white/10">|</span>
          <span className="italic font-light">FalconX</span>
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 5: TradFi vs Crypto ─── */
function Slide5() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="04" />
      <div className="flex flex-col flex-1 z-10">
        <h2 className="text-[2.3vw] font-extrabold text-center mt-4 leading-tight tracking-tight" data-animate>
          TradFi has the VIX. <span className="text-[#f5d800]">Crypto has nothing.</span>
        </h2>
        <p className="text-[0.55em] text-white/30 text-center mt-2 font-light" data-animate>
          Institutions already trade vol in TradFi. Crypto traders lack through bespoke OTC instruments.
        </p>
        <div className="flex justify-center gap-3 mt-4 text-[0.5em]" data-animate>
          <span className="tag-pill check-purple">Relationships</span>
          <span className="tag-pill check-purple">Complicated Instruments</span>
          <span className="tag-pill check-purple">Reserved for insiders</span>
          <span className="tag-pill check-purple">Non-standardized demand</span>
        </div>
        <div className="flex-1 relative flex items-center justify-center" data-animate>
          {/* Animated glow sphere */}
          <div className="relative">
            <div className="w-[18vw] h-[18vw] rounded-full animate-pulse-slow" style={{
              background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, rgba(139,92,246,0.04) 40%, transparent 70%)",
              boxShadow: "0 0 100px 20px rgba(139,92,246,0.06)",
            }} />
            <div className="absolute inset-0 rounded-full" style={{
              background: "radial-gradient(circle, rgba(245,216,0,0.04) 0%, transparent 60%)",
            }} />
          </div>
        </div>
        <div className="flex justify-between items-end pb-[2%] px-[2%]">
          <div data-animate>
            <span className="text-[3vw] font-extrabold text-white tracking-tight">$10B</span>
            <p className="text-[0.5em] text-white/30 font-light">daily crypto options volume</p>
          </div>
          <div className="text-right" data-animate>
            <span className="text-[3vw] font-extrabold text-white tracking-tight">$90B</span>
            <p className="text-[0.5em] text-white/30 font-light">daily TradFi vol market</p>
          </div>
        </div>
        <p className="text-[0.5em] text-white/20 text-center pb-2 font-light" data-animate>
          Currently no instruments in crypto to capitalize on the volatility.
        </p>
      </div>
    </section>
  );
}

/* ─── Slide 6: Introducing MoveX ─── */
function Slide6() {
  return (
    <section className="slide items-center justify-center text-center">
      <SlideHeader right="www.movex.exchange" />
      <PageNumber n="05" />
      <div className="flex flex-col items-center justify-center flex-1 z-10">
        <span className="text-[0.55em] uppercase tracking-[0.3em] text-white/20 mb-5 font-light" data-animate>Announcing</span>
        <h2 className="text-[4.5vw] font-extrabold leading-[1.05] tracking-tight" data-animate>
          Introducing MoveX
        </h2>
        <p className="text-[0.8em] text-white/35 mt-5 max-w-[55%] font-light leading-relaxed" data-animate>
          The first decentralized volatility exchange that trades MOVE contracts.
        </p>
      </div>
    </section>
  );
}

/* ─── Slide 7: Simplifying Volatility ─── */
function Slide7() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="06" />
      <div className="flex flex-col flex-1 z-10">
        <div className="text-center mt-2">
          <h2 className="text-[3vw] font-extrabold leading-tight tracking-tight" data-animate>
            Simplifying volatility investing
          </h2>
          <p className="text-[0.75em] text-white/30 mt-2 font-light" data-animate>
            Simple, open, transparent, built for everyone
          </p>
          <div className="flex justify-center gap-6 mt-5 text-[0.65em]" data-animate>
            <span className="border-l-2 border-[#f5d800]/80 pl-3 text-white/50 font-light">No Greeks</span>
            <span className="border-l-2 border-[#f5d800]/80 pl-3 text-white/50 font-light">No funding rates</span>
            <span className="border-l-2 border-[#f5d800]/80 pl-3 text-white/50 font-light">No rebalancing</span>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center mt-4" data-animate>
          <div className="flex items-center gap-4">
            <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-5 py-3 text-[0.65em] font-medium">
              Trader
            </div>
            <Arrow />
            <div className="flex flex-col gap-2">
              <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-2 text-[0.55em] text-white/50 font-light">Order book</div>
              <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-2 text-[0.55em] text-white/50 font-light">Price discovery</div>
              <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-2 text-[0.55em] text-white/50 font-light">Trade matched</div>
            </div>
            <Arrow />
            <div className="rounded-lg border border-[#f5d800]/20 bg-[#f5d800]/[0.04] backdrop-blur-sm px-4 py-2 text-[0.55em] text-[#f5d800]/80 font-medium">
              ZK proof generation
            </div>
            <Arrow />
            <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-5 py-3 text-[0.65em] font-medium">
              Settlement
            </div>
          </div>
        </div>
        <span className="text-[0.45em] text-white/10 text-center uppercase tracking-[0.3em]" data-animate>Easy Usage</span>
      </div>
    </section>
  );
}

/* ─── Slide 8: Product ─── */
function Slide8() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="07" />
      <div className="flex flex-col flex-1 z-10">
        <div className="flex justify-between items-end mt-2 mb-6" data-animate>
          <h2 className="text-[2.8vw] font-extrabold tracking-tight">Product</h2>
          <span className="text-[0.65em] text-white/30 font-light">Contract Types (Launch)</span>
        </div>
        <div className="w-full" data-animate>
          <div className="grid grid-cols-5 gap-4 text-[0.5em] uppercase tracking-[0.15em] text-white/20 border-b border-white/[0.06] pb-3 mb-2 font-medium">
            <span>Contract</span>
            <span>Duration</span>
            <span>Opens</span>
            <span>Expires</span>
            <span>Symbol Example</span>
          </div>
          <div className="grid grid-cols-5 gap-4 text-[0.7em] py-4 border-b border-white/[0.04] items-center" data-animate>
            <span className="font-semibold"><span className="text-[#f5d800]">Daily</span> MOVE</span>
            <span className="text-white/40 font-light">24 hours</span>
            <span className="text-white/40 font-light">00:00 UTC daily</span>
            <span className="text-white/40 font-light">00:00 UTC next day</span>
            <span className="font-mono text-[#f5d800]/80 bg-[#f5d800]/[0.06] px-2 py-1 rounded text-[0.8em] w-fit border border-[#f5d800]/10">BTC-MOVE-24H</span>
          </div>
          <div className="grid grid-cols-5 gap-4 text-[0.7em] py-4 border-b border-white/[0.04] items-center" data-animate>
            <span className="font-semibold"><span className="text-[#f5d800]">Weekly</span> MOVE</span>
            <span className="text-white/40 font-light">7 days</span>
            <span className="text-white/40 font-light">Friday 00:00 UTC</span>
            <span className="text-white/40 font-light">Next Friday 00:00 UTC</span>
            <span className="font-mono text-[#f5d800]/80 bg-[#f5d800]/[0.06] px-2 py-1 rounded text-[0.8em] w-fit border border-[#f5d800]/10">BTC-MOVE-7D</span>
          </div>
        </div>
        <div className="mt-8 py-3 px-5 rounded-lg border border-white/[0.06] bg-white/[0.02] w-fit" data-animate>
          <span className="text-[0.75em] font-medium text-white/50">
            Settlement Price = |Closing Price &minus; Opening Price|
          </span>
        </div>
        <div className="flex gap-8 mt-auto text-[0.5em] text-white/20 pb-2 font-light" data-animate>
          <p>
            <span className="text-[#f5d800]/60">&#9679;</span> Opening Price: The BTC spot price at the moment the contract period begins (synchronized from a 5-min oracle feed).
          </p>
          <p>
            <span className="text-[#f5d800]/60">&#9679;</span> Closing Price: The BTC spot price at the moment the contract period ends.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 9: Liquidity Creation ─── */
function Slide9() {
  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="08" />
      <div className="flex flex-col flex-1 z-10">
        <h2 className="text-[2.8vw] font-extrabold mt-2 mb-8 tracking-tight" data-animate>How we create liquidity</h2>
        <div className="grid grid-cols-3 gap-5 flex-1">
          {[
            { title: "Day 1 Market Maker", items: ["Institutional-grade MM secured before launch.", "Tight spreads and two-sided depth from day one."] },
            { title: "USDC Liquidity Reward", items: ["MMs scored on spread tightness, uptime and book depth.", "Rewards paid in USDC, directly from protocol fees."] },
            { title: "HyperLiquid HIP-3", items: ["Native integration with HyperLiquid\u2019s liquidity incentive layer.", "Bootstraps depth and two-sided markets from genesis."] },
          ].map((card, i) => (
            <div key={i} className="rounded-xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm p-6 flex flex-col hover:border-white/[0.1] hover:bg-white/[0.03] transition-all duration-500" data-animate>
              <h3 className="text-[0.85em] font-bold mb-4 text-white/90">{card.title}</h3>
              <ul className="text-[0.6em] text-white/35 space-y-3 leading-relaxed font-light">
                {card.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 10: Team ─── */
function Slide10() {
  return (
    <section className="slide items-center">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="09" />
      <div className="flex flex-col items-center justify-center flex-1 z-10">
        <span className="text-[0.55em] uppercase tracking-[0.3em] text-white/20 mb-6 font-light" data-animate>Core Team</span>
        <div className="flex gap-8">
          {[
            { initial: "D", tag: "@dub", tagColor: "#8b5cf6", name: "David Pensa", role: "Founder & Backend Lead", desc: "Protocol architect, backend systems, risk infrastructure." },
            { initial: "G", tag: "@GusALK", tagColor: "#f5d800", name: "Gustavo Martin", role: "Co-Founder & On-Chain Lead", desc: "Solidity development, smart contract architecture." },
          ].map((member, i) => (
            <div key={i} className="w-[17vw] rounded-2xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm overflow-hidden hover:border-white/[0.1] transition-all duration-500 group" data-animate>
              <div className="aspect-square bg-gradient-to-b from-white/[0.06] to-transparent flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-white/[0.06] flex items-center justify-center text-[1.8em] text-white/20 font-light group-hover:scale-105 transition-transform duration-500">
                  {member.initial}
                </div>
              </div>
              <div className="p-4 text-center">
                <span className="text-[0.5em] px-2 py-0.5 rounded-full font-medium" style={{ color: member.tagColor, background: `${member.tagColor}10` }}>
                  {member.tag}
                </span>
                <h3 className="text-[0.9em] font-bold mt-2">{member.name}</h3>
                <p className="text-[0.55em] text-white/30 mt-1 font-light">{member.role}</p>
                <p className="text-[0.45em] text-white/20 mt-2 leading-relaxed font-light">{member.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Slide 11: Comparison Table ─── */
function Slide11() {
  const tools = ["Options (Deribit)", "Perps", "Prediction Markets", "Derive", "MoveX"];
  const rows = [
    "Pure Vol Exposure",
    "No Greeks, No Rebalancing",
    "No Funding Rate Bleed",
    "On-Chain Settlement",
    "Institutional Grade",
    "Linear Payoff",
  ];
  const data: Record<string, boolean[]> = {
    "Pure Vol Exposure":           [false, false, false, false, true],
    "No Greeks, No Rebalancing":   [false, true,  true,  false, true],
    "No Funding Rate Bleed":       [true,  false, true,  true,  true],
    "On-Chain Settlement":         [false, false, true,  true,  true],
    "Institutional Grade":         [true,  true,  false, false, true],
    "Linear Payoff":               [false, false, true,  false, true],
  };

  return (
    <section className="slide">
      <SlideHeader right="movex.exchange/insights" />
      <PageNumber n="10" />
      <div className="flex flex-col flex-1 z-10">
        <h2 className="text-[2.5vw] font-extrabold mt-2 mb-6 tracking-tight" data-animate>Why Existing Tools Fall Short</h2>
        <div className="grid grid-cols-[1.5fr_repeat(5,1fr)] gap-2 text-[0.55em] text-white/25 pb-3 border-b border-white/[0.06] font-medium" data-animate>
          <span />
          {tools.map(t => (
            <span key={t} className={`text-center ${t === "MoveX" ? "text-[#f5d800] font-bold" : ""}`}>{t}</span>
          ))}
        </div>
        {rows.map((row, idx) => (
          <div key={row} className="grid grid-cols-[1.5fr_repeat(5,1fr)] gap-2 text-[0.65em] py-3 border-b border-white/[0.03] items-center" data-animate>
            <span className="text-white/40 font-light">{row}</span>
            {data[row].map((val, i) => (
              <span key={i} className="text-center text-[1.1em]">
                {val ? (
                  <span className={i === 4 ? "text-[#f5d800]" : "text-emerald-400/70"}>&#10003;</span>
                ) : (
                  <span className="text-white/[0.08]">&#10005;</span>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Slide 12: Closing ─── */
function Slide12() {
  return (
    <section className="slide items-center justify-center text-center">
      <div data-animate className="mb-6">
        <MoveXLogo size="medium" />
      </div>
      <h1 className="text-[4vw] font-extrabold leading-[1.08] max-w-[80%] tracking-tight" data-animate>
        The future of volatility<br />is already here.
      </h1>
      <p className="text-[1.1em] font-medium text-white/40 mt-6 tracking-[0.08em]" data-animate>
        movex.exchange
      </p>
      <p className="text-[0.55em] text-white/20 mt-2 font-light tracking-wider" data-animate>
        Join the waitlist. Be first.
      </p>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════ */
export default function Home() {
  return (
    <SlideDeck>
      <Slide1 />
      <Slide2 />
      <Slide3 />
      <Slide4 />
      <Slide5 />
      <Slide6 />
      <Slide7 />
      <Slide8 />
      <Slide9 />
      <Slide10 />
      <Slide11 />
      <Slide12 />
    </SlideDeck>
  );
}
