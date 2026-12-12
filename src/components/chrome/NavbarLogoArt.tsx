import { artwork } from "../../lib/content";
import { logoCrops, rasterHeights, type LogoPart } from "./navbar-logo";

export default function NavbarLogoArt({ part }: { part: LogoPart }) {
  if (artwork[part]) return <img className={`brand-${part}`} src={artwork[part]} draggable={false} alt="" />;
  const { viewBox, ratio } = logoCrops[part];
  const url = (height: number) => `/identity/navbar/${part}-${height}.png`;
  const densities = (height: number) => [1, 2, 3, 4].map(dpr => `${url(height * dpr)} ${dpr}x`).join(", ");
  const candidates = rasterHeights.map(height =>
    `${url(height)} ${Math.round(height * ratio)}w`
  );
  const sizes = `clamp(${Math.round(17 * ratio)}px, ${2.1 * ratio}vw, ${Math.round(23 * ratio)}px)`;
  return (
    <picture aria-hidden="true">
      <source media="(max-width: 809px) and (max-resolution: 4dppx)" srcSet={densities(17)} />
      <source media="(min-width: 1096px) and (max-resolution: 4dppx)" srcSet={densities(23)} />
      <source media="(max-resolution: 4dppx)" srcSet={candidates.join(", ")} sizes={sizes} />
      <img className={`brand-${part}`} alt="" draggable={false}
        src={`/identity/full-logo.svg#svgView(viewBox(${viewBox.replaceAll(" ", ",")}))`} />
    </picture>
  );
}
