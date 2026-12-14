import type { PaletteMode } from "@mui/material";

/* Soft geometric backdrop for the signed-in app (faceted triangles, top-left and bottom-right),
   layered over the theme background so cards float on it instead of on a flat colour. */
function facets(mode: PaletteMode, flip: boolean) {
  const dark = mode === "dark";
  const a = dark ? "#1E4D6B" : "#8EDFD4";
  const b = dark ? "#163A5C" : "#BFE9F4";
  const c = dark ? "#0F2E4A" : "#D9F4EF";
  const op = dark ? 0.55 : 0.6;
  const tf = flip ? " transform='rotate(180 360 360)'" : "";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='720' height='720' viewBox='0 0 720 720'><g${tf} opacity='${op}'>
<polygon points='0,0 300,0 150,250' fill='${a}' fill-opacity='.55'/>
<polygon points='0,0 150,250 0,330' fill='${b}' fill-opacity='.7'/>
<polygon points='150,250 300,0 330,230' fill='${c}' fill-opacity='.8'/>
<polygon points='0,330 150,250 120,470' fill='${a}' fill-opacity='.35'/>
<polygon points='150,250 330,230 260,420' fill='${b}' fill-opacity='.45'/>
<polygon points='300,0 520,0 330,230' fill='${c}' fill-opacity='.5'/>
<polygon points='0,470 120,470 0,620' fill='${c}' fill-opacity='.5'/>
<polygon points='120,470 260,420 180,560' fill='${c}' fill-opacity='.35'/>
</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function portalBackground(mode: PaletteMode) {
  const dark = mode === "dark";
  return {
    backgroundColor: dark ? "#0B1424" : "#F2F7FB",
    backgroundImage: [
      facets(mode, false),
      facets(mode, true),
      dark
        ? "radial-gradient(1200px 600px at 85% -10%, rgba(76,143,224,.16), transparent 60%)"
        : "radial-gradient(1200px 600px at 85% -10%, rgba(57,132,214,.12), transparent 60%)",
      dark
        ? "radial-gradient(900px 500px at -10% 110%, rgba(45,212,191,.10), transparent 60%)"
        : "radial-gradient(900px 500px at -10% 110%, rgba(45,212,191,.14), transparent 60%)",
    ].join(","),
    backgroundRepeat: "no-repeat",
    backgroundPosition: "left top, right bottom, center, center",
    backgroundSize: "min(720px, 70vw) auto, min(720px, 70vw) auto, cover, cover",
    backgroundAttachment: "fixed",
  } as const;
}
