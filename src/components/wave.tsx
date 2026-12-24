/** Cloud-like scalloped divider between two colour blocks. */
export function Wave({ top, bottom, className = "" }: { top: string; bottom: string; className?: string }) {
  // 40 bumps across a 1440 wide viewBox; kept in proportion, so bumps stay round on phones.
  let d = "M0 24V12";
  for (let x = 0; x < 1440; x += 36) d += ` Q${x + 18} -4 ${x + 36} 12`;
  d += "V24Z";
  return (
    // Overlaps both neighbours by 1px and sits above them, so no hairline shows at any zoom level.
    <div aria-hidden className={`relative z-[1] -my-px h-5 w-full sm:h-6 ${className}`} style={{ background: top }}>
      <svg viewBox="0 0 1440 24" preserveAspectRatio="xMidYMin slice" className="absolute left-0 top-0 block h-[calc(100%+2px)] w-full">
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
