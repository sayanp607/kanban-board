import React, { useEffect, useRef, useState } from "react";

type CursorMode = "default" | "pointer" | "drag" | "text";
type BauhausShape = 0 | 1 | 2; // 0 = Red Circle, 1 = Blue Square, 2 = Yellow Triangle

const BAUHAUS_COLORS = ["#E63946", "#1D8FE1", "#F4C430"] as const;
const TRAIL_LENGTH = 14;

/**
 * BauhausCursor — Custom geometric cursor + glowing Bauhaus comet-tail trail.
 *
 * - Outer square frame cycles Red Circle -> Blue Square -> Yellow Triangle
 *   every 2.5s and whenever moving between task cards.
 * - A smooth chain of 14 glowing, shrinking dots trails behind the cursor
 *   in the active Bauhaus color (#E63946, #1D8FE1, or #F4C430).
 * - Activates only on fine-pointer desktop devices (disabled on touch/mobile).
 */
export const BauhausCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [shapeIndex, setShapeIndex] = useState<BauhausShape>(0);
  const shapeIndexRef = useRef<BauhausShape>(0);
  const dotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const finePointerQuery = window.matchMedia("(pointer: fine)");
    if (!finePointerQuery.matches) return;
    setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    document.documentElement.classList.add("bauhaus-cursor-active");

    let mouseX = -100;
    let mouseY = -100;
    let frameX = -100;
    let frameY = -100;
    let isVisible = false;
    let isPressed = false;
    let mode: CursorMode = "default";
    let lastTaskId: string | null = null;
    let rafId = 0;

    // Chain of trailing points for the smooth comet-tail effect
    const trail = Array.from({ length: TRAIL_LENGTH }, () => ({
      x: -100,
      y: -100,
    }));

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
      setShapeIndex((prev) => {
        const next = ((prev + 1) % 3) as BauhausShape;
        shapeIndexRef.current = next;
        return next;
      });
    };

    let cycleTimer = window.setInterval(advanceShape, 2500);
    const resetCycleTimer = () => {
      window.clearInterval(cycleTimer);
      cycleTimer = window.setInterval(advanceShape, 2500);
    };

    const drawTrail = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (!isVisible || prefersReducedMotion || mode === "text") return;

      // Update chain positions: head tracks mouse, each node follows the previous one
      trail[0].x += (mouseX - trail[0].x) * 0.55;
      trail[0].y += (mouseY - trail[0].y) * 0.55;
      for (let i = 1; i < trail.length; i++) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * 0.45;
        trail[i].y += (trail[i - 1].y - trail[i].y) * 0.45;
      }

      // Skip drawing if tail has collapsed onto a stationary cursor
      const tailDx = trail[trail.length - 1].x - trail[0].x;
      const tailDy = trail[trail.length - 1].y - trail[0].y;
      if (tailDx * tailDx + tailDy * tailDy < 1.5) return;

      const color = BAUHAUS_COLORS[shapeIndexRef.current];

      // Draw from tail to head so brighter head dots layer cleanly on top
      for (let i = trail.length - 1; i >= 0; i--) {
        const t = 1 - i / trail.length; // 1 at head -> near 0 at tail
        const flicker = 0.85 + 0.15 * Math.sin(now * 0.02 + i * 0.7);
        const radius = 2 + t * 8;
        const alpha = Math.pow(t, 1.4) * 0.55 * flicker;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = i < 3 ? 14 : 6;
        ctx.beginPath();
        ctx.arc(trail[i].x, trail[i].y, radius, 0, Math.PI * 2);
        ctx.fill();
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
      frameX += (mouseX - frameX) * 0.28;
      frameY += (mouseY - frameY) * 0.28;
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
        for (const pt of trail) {
          pt.x = mouseX;
          pt.y = mouseY;
        }
        isVisible = true;
      }
      mode = resolveMode(e.target);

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
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true">
      {/* Canvas for smooth glowing comet-tail trail */}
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
