import type { Copy } from "../../catalog";
import { Icon } from "../../shared/Icon";

export function ChaiButton({
  copy,
  onClick,
}: {
  copy: Copy;
  onClick: () => void;
}) {
  return (
    <button className="chai lift" onClick={onClick} aria-haspopup="dialog">
      <Icon name="cup" />
      {copy.chai.chip}
    </button>
  );
}
