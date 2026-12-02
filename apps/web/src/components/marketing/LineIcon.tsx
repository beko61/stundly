import { Icon, type IconName } from "@/components/ui/Icon";

export type LineIconName = IconName;

/** Icon der öffentlichen Seiten: ohne Kachel, in Markenfarbe. */
export function LineIcon({ name, size = 40 }: { name: IconName; size?: number }) {
  return (
    <span aria-hidden="true" style={{ display: "inline-flex", color: "var(--accent)" }}>
      <Icon name={name} size={Math.round(size * 0.6)} />
    </span>
  );
}
