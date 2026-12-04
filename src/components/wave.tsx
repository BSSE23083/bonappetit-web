/** Cloud-like scalloped divider between two colour blocks. */
export function Wave({ top, bottom, className = "" }: { top: string; bottom: string; className?: string }) {
  // 40 bumps across a 1440 wide viewBox; scales fluidly with width.
  let d = "M0 24V12";
  for (let x = 0; x < 1440; x += 36) d += ` Q${x + 18} -4 ${x + 36} 12`;
  d += "V24Z";
  return (
    <div aria-hidden className={`relative -mb-px h-5 w-full sm:h-6 ${className}`} style={{ background: top }}>
      <svg viewBox="0 0 1440 24" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={d} fill={bottom} />
      </svg>
    </div>
  );
}

export const C = {
  forest900: "#173b35",
  forest800: "#1f4a43",
  cream50: "#fbf6ec",
  cream100: "#f6ead3",
  rose300: "#d9a9a3",
  rose100: "#f4e2de",
};
