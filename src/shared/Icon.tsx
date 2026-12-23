type SymbolName =
  | "play"
  | "pause"
  | "next"
  | "previous"
  | "queue"
  | "close"
  | "volume"
  | "muted"
  | "shuffle"
  | "share"
  | "cup"
  | "horn"
  | "ticket"
  | "expand";

export function Icon({ name, size = 18 }: { name: SymbolName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} className="icon">
      <use href={`/media/controls.svg#${name}`} />
    </svg>
  );
}

export function SwitchingIcon({
  active,
  off,
  on,
}: {
  active: boolean;
  off: SymbolName;
  on: SymbolName;
}) {
  return (
    <span className="switch-icon" data-on={active}>
      <Icon name={off} />
      <Icon name={on} />
    </span>
  );
}
