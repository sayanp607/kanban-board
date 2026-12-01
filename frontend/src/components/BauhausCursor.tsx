import React, { useEffect, useRef, useState } from "react";

type CursorMode = "default" | "pointer" | "drag" | "text";

/**
 * BauhausCursor — Custom geometric cursor matching the Bauhaus / Neo-Brutalist theme.
 *
 * - Activates only on fine-pointer desktop devices (disabled on touch/mobile).
 * - Uses direct DOM transform updates via requestAnimationFrame for 0ms lag
 *   and zero React re-renders during mouse movement.
 */
export const BauhausCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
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
    let rafId = 0;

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
      if (target.closest("[data-rfd-draggable-id], [data-rfd-drag-handle-draggable-id]")) {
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

      // Reset mode classes/colors
      if (mode === "text") {
        dot.style.width = "2px";
        dot.style.height = "18px";
        dot.style.borderRadius = "0px";
        dot.style.backgroundColor = "#1D8FE1";
        dot.style.transform = `translate3d(${mouseX - 1}px, ${mouseY - 9}px, 0)`;

        frame.style.opacity = "0";
        return;
      }

      dot.style.width = "8px";
      dot.style.height = "8px";
      dot.style.borderRadius = "0px";
      dot.style.backgroundColor =
        mode === "pointer"
          ? "#E63946"
          : mode === "drag"
          ? "#1D8FE1"
          : "#18181b";

      const dotScale = isPressed ? 0.75 : 1;
      const dotRotation = mode === "pointer" ? 0 : 45;
      dot.style.transform = `translate3d(${mouseX - 4}px, ${mouseY - 4}px, 0) rotate(${dotRotation}deg) scale(${dotScale})`;

      // Outer geometric frame
      const frameScale = isPressed ? 0.82 : mode === "pointer" ? 1.2 : 1;
      const frameRotation = mode === "pointer" ? 45 : mode === "drag" ? 12 : 0;
      frame.style.borderColor =
        mode === "drag" ? "#1D8FE1" : "#18181b";
      frame.style.backgroundColor =
        mode === "pointer"
          ? "rgba(244, 196, 48, 0.22)"
          : mode === "drag"
          ? "rgba(29, 143, 225, 0.14)"
          : "transparent";
      frame.style.transform = `translate3d(${frameX - 14}px, ${frameY - 14}px, 0) rotate(${frameRotation}deg) scale(${frameScale})`;
    };

    const tick = () => {
      // Smooth trailing lerp for the outer Bauhaus frame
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
      {/* Outer trailing Bauhaus square frame with primary-color corner accent */}
      <div
        ref={frameRef}
        className="fixed top-0 left-0 w-7 h-7 border-2 border-zinc-900 transition-[background-color,border-color,opacity] duration-150 will-change-transform"
        style={{ opacity: 0 }}
      >
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#E63946] border border-zinc-900" />
      </div>

      {/* Inner 1:1 precision geometric pointer */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-2 h-2 bg-zinc-900 transition-[width,height,background-color,opacity] duration-100 will-change-transform"
        style={{ opacity: 0 }}
      />
    </div>
  );
};
