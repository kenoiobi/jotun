import { THEME_BACKGROUND } from "@/lib/brand";

export function ThemeBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="absolute inset-0 hidden scale-x-[-1] bg-cover bg-[center_30%] bg-no-repeat dark:block"
        style={{ backgroundImage: `url('${THEME_BACKGROUND.dark}')` }}
      />
      <div
        className="absolute inset-0 bg-cover bg-[center_30%] bg-no-repeat dark:hidden"
        style={{ backgroundImage: `url('${THEME_BACKGROUND.light}')` }}
      />
      <div className="absolute inset-0 hidden bg-gradient-to-b from-[oklch(0.11_0.022_250/0.55)] to-[oklch(0.11_0.022_250/0.72)] dark:block" />
      <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.975_0.014_95/0.4)] to-[oklch(0.975_0.014_95/0.4)] dark:hidden" />
    </div>
  );
}
