import { MoonStar } from "lucide-react";

export function Wordmark() {
  return (
    <span className="wordmark">
      <MoonStar aria-hidden size={30} strokeWidth={1.5} />
      梦灵 <span lang="en">DreamSpirit</span>
    </span>
  );
}
