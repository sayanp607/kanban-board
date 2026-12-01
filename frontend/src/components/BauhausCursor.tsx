import React, { useEffect, useRef, useState } from "react";

type CursorMode = "default" | "pointer" | "drag" | "text";
type BauhausShape = 0 | 1 | 2; // 0 = Red Circle, 1 = Blue Square, 2 = Yellow Triangle

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  shape: BauhausShape;
  color: string;
  rotation: number;
  life: number; // 1.0 -> 0.0
  decay: number;
  flickerPhase: number;
}

const BAUHAUS_COLORS = ["#E63946", "#1D8FE1", "#F4C430"] as const;

/**
 * BauhausCursor — Custom geometric cursor + flickering Bauhaus color trail.
 *
 * - Outer square frame cycles Red Circle -> Blue Square -> Yellow Triangle
 *   every 2.5s and whenever moving between task cards.
 * - Moving the cursor leaves a subtle flickering trail of Bauhaus geometric
 *   particles rendered on a zero-DOM-churn <canvas> overlay.
 * - Activates only on fine-pointer desktop devices (disabled on touch/mobile).
 */
export const BauhausCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [shapeIndex, setShapeIndex] = useState<BauhausShape>(0);
  const dotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const finePointerQuery = window.matchMedia("(pointer: fine)");
    if (!finePointerQuery.matches) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    setEnabled(true);
    document.documentElement.classList.add("bauhaus-cursor-active");

    let mouseX = -100;
    let mouseY = -100;
    let frameX = -100;
    let frameY = -100;
    let lastTrailX = -100;
    let lastTrailY = -100;
    let trailColorCursor = 0;
    let isVisible = false;
    let isPressed = false;
    let mode: CursorMode = "default";
    let lastTaskId: string | null = null;
    let rafId = 0;
    const particles: TrailParticle[] = [];

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resizeCanvas();

    const advanceShape = () => {
      setShapeIndex((prev) => ((prev + 1) % 3) as BauhausShape);
    };

    let cycleTimer = window.setInterval(advanceShape, 2500);
    const resetCycleTimer = () => {
      window.clearInterval(cycleTimer);
      cycleTimer = window.setInterval(advanceShape, 2500);
    };

    const spawnTrailParticle = (x: number, y: number) => {
      if (prefersReducedMotion || mode === "text") return;
      const shape = (trailColorCursor % 3) as BauhausShape;
      const color = BAUHAUS_COLORS[shape];
      trailColorCursor++;

      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55 - 0.15,
        size: 5 + Math.random() * 4,
        shape,
        color,
        rotation: Math.random() * Math.PI * 2,
        life: 1,
        decay: 0.032 + Math.random() * 0.018,
        flickerPhase: Math.random() * Math.PI * 2,
      });

      // Cap active particles so trail stays light and crisp
      if (particles.length > 36) {
        particles.shift();
      }
    };

    const drawTrail = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += 0.04;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // Flickering opacity pulse along the fading trail
        const flicker =
          0.45 + 0.55 * Math.abs(Math.sin(now * 0.025 + p.flickerPhase));
        const alpha = Math.max(0, Math.min(1, p.life * 0.72 * flicker));
        const r = p.size * (0.55 + p.life * 0.45);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 0) {
          // Circle
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 1) {
          // Square
          ctx.fillRect(-r * 0.5, -r * 0.5, r, r);
        } else {
          // Triangle
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.58);
          ctx.lineTo(r * 0.55, r * 0.48);
          ctx.lineTo(-r * 0.55, r * 0.48);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const resolveMode = (target: EventTarget | null): CursorMode => {
      if (!(target instanceof Element)) return "default";
      if (target.closest("input, textarea, [contenteditable='true']")) {
        return "text";
      }
      if (
        target.closest(
          "button, a, select, label, [role='button'], [data-cursor='pointer']"
        )
      ) {
        return "pointer";
      }
      if (
        target.closest(
          "[data-rfd-draggable-id], [data-rfd-drag-handle-draggable-id]"
        )
      ) {
        return "drag";
      }
      return "default";
    };

    const applyModeStyles = () => {
      const dot = dotRef.current;
      const frame = frameRef.current;
      if (!dot || !frame) return;

      const opacity = isVisible ? "1" : "0";
      frame.style.opacity = opacity;

      if (mode === "text") {
        dot.style.opacity = opacity;
        dot.style.width = "2px";
        dot.style.height = "18px";
        dot.style.backgroundColor = "#1D8FE1";
        dot.style.transform = `translate3d(${mouseX - 1}px, ${mouseY - 9}px, 0)`;
        frame.style.opacity = "0";
        return;
      }

      dot.style.opacity = "0";

      const frameScale = isPressed ? 0.82 : mode === "pointer" ? 1.2 : 1;
      const frameRotation = mode === "pointer" ? 45 : 0;
      frame.style.borderColor = mode === "drag" ? "#1D8FE1" : "#18181b";
      frame.style.backgroundColor =
        mode === "pointer"
          ? "rgba(244, 196, 48, 0.18)"
          : mode === "drag"
          ? "rgba(29, 143, 225, 0.10)"
          : "rgba(250, 248, 242, 0.35)";
      frame.style.transform = `translate3d(${frameX - 15}px, ${frameY - 15}px, 0) rotate(${frameRotation}deg) scale(${frameScale})`;
    };

    const tick = (now: number) => {
      frameX += (mouseX - frameX) * 0.22;
      frameY += (mouseY - frameY) * 0.22;
      applyModeStyles();
      drawTrail(now);
      rafId = requestAnimationFrame(tick);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        frameX = mouseX;
        frameY = mouseY;
        lastTrailX = mouseX;
        lastTrailY = mouseY;
        isVisible = true;
      }
      mode = resolveMode(e.target);

      // Spawn a Bauhaus trail particle every ~16px of movement
      const dx = mouseX - lastTrailX;
      const dy = mouseY - lastTrailY;
      if (dx * dx + dy * dy >= 256) {
        spawnTrailParticle(mouseX, mouseY);
        lastTrailX = mouseX;
        lastTrailY = mouseY;
      }

      // Change shape immediately whenever cursor moves onto a different task card
      if (e.target instanceof Element) {
        const cardEl = e.target.closest("[data-rfd-draggable-id]");
        const currentTaskId = cardEl
          ? cardEl.getAttribute("data-rfd-draggable-id")
          : null;
        if (currentTaskId && currentTaskId !== lastTaskId) {
          if (lastTaskId !== null) {
            advanceShape();
            resetCycleTimer();
          }
          lastTaskId = currentTaskId;
        }
      }
    };

    const handleMouseDown = () => {
      isPressed = true;
    };

    const handleMouseUp = () => {
      isPressed = false;
    };

    const handleMouseLeave = () => {
      isVisible = false;
    };

    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown, { passive: true });
    window.addEventListener("mouseup", handleMouseUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(cycleTimer);
      document.documentElement.classList.remove("bauhaus-cursor-active");
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true">
      {/* Canvas for flickering Bauhaus color trail */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full"
      />

      {/* Outer trailing Bauhaus square frame containing the cycling shape */}
      <div
        ref={frameRef}
        className="fixed top-0 left-0 w-[30px] h-[30px] border-2 border-zinc-900 flex items-center justify-center transition-[background-color,border-color,opacity] duration-150 will-change-transform"
        style={{ opacity: 0 }}
      >
        {/* 0: Red Circle */}
        {shapeIndex === 0 && (
          <span className="w-3.5 h-3.5 rounded-full bg-[#E63946] transition-all duration-200" />
        )}
        {/* 1: Blue Square */}
        {shapeIndex === 1 && (
          <span className="w-3.5 h-3.5 bg-[#1D8FE1] transition-all duration-200" />
        )}
        {/* 2: Yellow Triangle */}
        {shapeIndex === 2 && (
          <span
            className="w-0 h-0 inline-block transition-all duration-200"
            style={{
              borderLeft: "7px solid transparent",
              borderRight: "7px solid transparent",
              borderBottom: "13px solid #F4C430",
            }}
          />
        )}
      </div>

      {/* Text-input I-beam indicator (hidden outside inputs) */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-[2px] h-[18px] bg-[#1D8FE1] transition-[width,height,background-color,opacity] duration-100 will-change-transform"
        style={{ opacity: 0 }}
      />
    </div>
  );
};
