import { createHash } from "node:crypto";

// Static HTML reaches the screen before Effect UI hydrates, especially on
// cellular connections. The hash permits this exact, local-only head script.
export const prepaint = `(() => {
  const root = document.documentElement;
  const time = new Intl.DateTimeFormat("en-GB", {hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).format();
  const [hours, minutes] = time.split(":").map(Number);
  const local = hours * 60 + minutes;
  const angle = (local - 360) * Math.PI / 720;
  root.dataset.light = local < 320 || local > 1120 ? "night" : local < 430 || local > 995 ? "warm" : "day";
  root.style.setProperty("--now", '"' + time + '"');
  root.style.setProperty("--hour", local / 2 + "deg");
  root.style.setProperty("--minute", local * 6 + "deg");
  root.style.setProperty("--sun-x", (452 - 90 * Math.cos(angle)) / 11.7 + "%");
  const altitude = Math.sin(angle);
  root.style.setProperty("--sun-y", (516 - 286 * altitude / (1 + 0.94 * altitude * altitude)) / 5.25 + "%");
})()`;

export const prepaintHash = createHash("sha256")
  .update(prepaint)
  .digest("base64");
