// Vite fingerprints each file, including the assets requested on interaction.
// The lookup contains URLs only. No layer bytes enter the client bundle.
const images = import.meta.glob<string>("/generated/art/*", {
  eager: true,
  import: "default",
  query: "?url",
});

export function art(file: string) {
  const url = images[`/generated/art/${file}`];
  if (!url) {
    throw new Error(`Missing studio art: ${file}`);
  }
  return url;
}
