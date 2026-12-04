/** Creates a decorative icon from the locally bundled Fluent System Icons. */
export function createIcon(name: string, className = "icon"): HTMLImageElement {
  const icon = document.createElement("img");
  icon.className = className;
  icon.src = `icons/${name}.svg`;
  icon.alt = "";
  icon.setAttribute("aria-hidden", "true");
  return icon;
}
