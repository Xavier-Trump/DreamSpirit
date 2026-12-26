import { Compass } from "lucide-react";

export function UseDemoAccountButton({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return (
    <button className="button button-secondary" type="button" disabled={disabled} onClick={onClick}>
      <Compass size={18} aria-hidden /> 体验示例日记
    </button>
  );
}
