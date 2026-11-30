import React from "react";

export interface FeedbackEvent {
  id: string;
  type: "created" | "updated" | "deleted";
}

interface FeedbackAnimationProps {
  event: FeedbackEvent | null;
}

const CONFETTI_PIECES = [
  { tx: "-75px", ty: "-35px", rot: "-45deg", color: "#E63946", shape: "circle" },
  { tx: "78px", ty: "-30px", rot: "55deg", color: "#1D8FE1", shape: "square" },
  { tx: "-55px", ty: "-65px", rot: "-90deg", color: "#F4C430", shape: "triangle" },
  { tx: "58px", ty: "-62px", rot: "85deg", color: "#18181B", shape: "square" },
  { tx: "-92px", ty: "12px", rot: "-30deg", color: "#1D8FE1", shape: "circle" },
  { tx: "95px", ty: "14px", rot: "40deg", color: "#E63946", shape: "triangle" },
  { tx: "-30px", ty: "-78px", rot: "-120deg", color: "#18181B", shape: "circle" },
  { tx: "32px", ty: "-76px", rot: "110deg", color: "#F4C430", shape: "square" },
];

export const FeedbackAnimation: React.FC<FeedbackAnimationProps> = ({ event }) => {
  if (!event) return null;

  if (event.type === "created") {
    return (
      <div
        key={event.id}
        className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center"
        aria-hidden="true"
      >
        {/* Bauhaus Geometric Confetti Burst */}
        {CONFETTI_PIECES.map((piece, idx) => (
          <span
            key={idx}
            className="absolute animate-confetti"
            style={
              {
                "--tx": piece.tx,
                "--ty": piece.ty,
                "--rot": piece.rot,
              } as React.CSSProperties
            }
          >
            {piece.shape === "circle" && (
              <span
                className="block w-3 h-3 rounded-full border border-zinc-900"
                style={{ backgroundColor: piece.color }}
              />
            )}
            {piece.shape === "square" && (
              <span
                className="block w-3 h-3 border border-zinc-900"
                style={{ backgroundColor: piece.color }}
              />
            )}
            {piece.shape === "triangle" && (
              <span
                className="block w-0 h-0"
                style={{
                  borderLeft: "6px solid transparent",
                  borderRight: "6px solid transparent",
                  borderBottom: `11px solid ${piece.color}`,
                }}
              />
            )}
          </span>
        ))}

        {/* Happy Bauhaus Badge */}
        <div className="animate-bauhaus-pop flex items-center gap-2.5 px-4 py-2 bg-[#F4C430] border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b]">
          {/* Happy geometric face */}
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 stroke-zinc-900 fill-none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" className="fill-white" />
            <circle cx="9" cy="10" r="1" className="fill-zinc-900 stroke-none" />
            <circle cx="15" cy="10" r="1" className="fill-zinc-900 stroke-none" />
            <path d="M8.5 14.2c1 1.5 2.2 2.1 3.5 2.1s2.5-.6 3.5-2.1" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-900">
            Task Added!
          </span>
        </div>
      </div>
    );
  }

  if (event.type === "updated") {
    return (
      <div
        key={event.id}
        className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center"
        aria-hidden="true"
      >
        {/* Subtle geometric polish sparks */}
        <span
          className="absolute animate-confetti w-2.5 h-2.5 bg-[#F4C430] border border-zinc-900"
          style={{ "--tx": "-65px", "--ty": "-28px", "--rot": "-45deg" } as React.CSSProperties}
        />
        <span
          className="absolute animate-confetti w-2.5 h-2.5 rounded-full bg-[#1D8FE1] border border-zinc-900"
          style={{ "--tx": "68px", "--ty": "-26px", "--rot": "45deg" } as React.CSSProperties}
        />
        <span
          className="absolute animate-confetti w-2 h-2 bg-zinc-900"
          style={{ "--tx": "-45px", "--ty": "-48px", "--rot": "-80deg" } as React.CSSProperties}
        />
        <span
          className="absolute animate-confetti w-2 h-2 rounded-full bg-[#F4C430] border border-zinc-900"
          style={{ "--tx": "48px", "--ty": "-46px", "--rot": "75deg" } as React.CSSProperties}
        />

        {/* Bauhaus Edit / Saved Badge */}
        <div className="animate-bauhaus-pop flex items-center gap-2.5 px-4 py-2 bg-[#1D8FE1] border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b]">
          {/* Pencil + Checkmark geometric icon */}
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 stroke-zinc-900 fill-none"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" className="fill-white" />
            <path d="M8.5 12.5l2.3 2.3 4.7-4.8" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-white">
            Task Updated!
          </span>
        </div>
      </div>
    );
  }

  // Deletion ("Sorrow / Farewell") animation
  return (
    <div
      key={event.id}
      className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center"
      aria-hidden="true"
    >
      {/* Falling Bauhaus teardrops */}
      <span className="absolute -left-5 top-4 w-2.5 h-2.5 rounded-full bg-[#1D8FE1] border border-zinc-900 animate-tear-fall" />
      <span
        className="absolute -right-4 top-5 w-2 h-2 rounded-full bg-zinc-400 border border-zinc-900 animate-tear-fall"
        style={{ animationDelay: "120ms" }}
      />

      {/* Sorrowful Bauhaus Farewell Badge */}
      <div className="animate-sorrow-drift flex items-center gap-2.5 px-4 py-2 bg-[#F4F1E8] border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b]">
        {/* Sad geometric face */}
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 stroke-zinc-900 fill-none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" className="fill-white" />
          <circle cx="9" cy="10" r="1" className="fill-zinc-900 stroke-none" />
          <circle cx="15" cy="10" r="1" className="fill-zinc-900 stroke-none" />
          <path d="M8.5 16c1-1.4 2.2-2 3.5-2s2.5.6 3.5 2" />
        </svg>
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-700">
          Task Removed...
        </span>
      </div>
    </div>
  );
};
