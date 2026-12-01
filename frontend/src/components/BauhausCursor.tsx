import React, { useEffect, useRef, useState } from "react";

type CursorMode = "default" | "pointer" | "drag" | "text";
type BauhausShape = 0 | 1 | 2; // 0 = Red Circle, 1 = Blue Square, 2 = Yellow Triangle

/**
 * BauhausCursor — Custom geometric cursor matching the Bauhaus / Neo-Brutalist theme.
 *
 * - Inside the outer square frame, cycles through the 3 Bauhaus logo shapes:
 *   Red Circle -> Blue Square -> Yellow Triangle.
 * - Cycles automatically every 2.5 seconds AND whenever the cursor moves
 *   from one task card to another.
 * - Activates only on fine-pointer desktop devices (disabled on touch/mobile).
 */
export const BauhausCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [shapeIndex, setShapeIndex] = useState<BauhausShape>(0);
  const dotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointerQuery = window.matchMedia("(pointer: fine)");
    if (!finePointerQuery.matches) return;

    setEnabled(true);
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

    const advanceShape = () => {
      setShapeIndex((prev) => ((prev + 1) % 3) as BauhausShape);
    };

    // Cycle shape automatically every 2.5 seconds
    let cycleTimer = window.setInterval(advanceShape, 2500);
    const resetCycleTimer = () => {
      window.clearInterval(cycleTimer);
      cycleTimer = window.setInterval(advanceShape, 2500);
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
      dot.style.opacity = opacity;
      frame.style.opacity = opacity;

      if (mode === "text") {
        dot.style.width = "2px";
        dot.style.height = "18px";
        dot.style.backgroundColor = "#1D8FE1";
        dot.style.transform = `translate3d(${mouseX - 1}px, ${mouseY - 9}px, 0)`;
        frame.style.opacity = "0";
        return;
      }

      dot.style.width = "5px";
      dot.style.height = "5px";
      dot.style.backgroundColor = "#18181b";

      const dotScale = isPressed ? 0.75 : 1;
      dot.style.transform = `translate3d(${mouseX - 2.5}px, ${mouseY - 2.5}px, 0) scale(${dotScale})`;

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

    const tick = () => {
      frameX += (mouseX - frameX) * 0.22;
      frameY += (mouseY - frameY) * 0.22;
      applyModeStyles();
      rafId = requestAnimationFrame(tick);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        frameX = mouseX;
        frameY = mouseY;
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

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown, { passive: true });
    window.addEventListener("mouseup", handleMouseUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(cycleTimer);
      document.documentElement.classList.remove("bauhaus-cursor-active");
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true">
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

      {/* Inner 1:1 precision pointer */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-[5px] h-[5px] bg-zinc-900 transition-[width,height,background-color,opacity] duration-100 will-change-transform"
        style={{ opacity: 0 }}
      />
    </div>
  );
};
