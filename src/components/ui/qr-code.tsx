import { createQr } from "@/lib/qr";
import { cn } from "@/lib/utils";

interface QrCodeProps {
  /** An address or other text, up to about 200 letters. Shorter is easier to scan. */
  value: string;
  /** What it leads to, for people who cannot scan it. */
  label: string;
  /** Size: "size-32". At least 2 cm on paper. */
  className?: string;
}

/** For a phone camera. Always dark on light, because many scanners need that. */
export function QrCode({ value, label, className }: QrCodeProps) {
  const modules = createQr(value);
  // The light edge of four modules belongs to the code.
  const size = modules.length + 8;
  const path = modules.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x + 4} ${y + 4}h1v1h-1z`] : []))).join("");
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className={cn("size-32", className)}>
      <rect width={size} height={size} className="fill-white" />
      <path d={path} className="fill-black" />
    </svg>
  );
}
