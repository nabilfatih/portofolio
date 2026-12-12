export const origin = "https://nabilfatih.com";

export const descriptions = {
  Studio: {
    title: "Nabil Fatih | Design & Product Engineer",
    description:
      "Explore Nabil Fatih’s interactive studio. A design and product engineer from Indonesia, based in Germany, building Nakafa and drawing stories with code.",
  },
  Work: {
    title: "Selected work | Nabil Fatih",
    description:
      "Step up to Nabil’s desk for a look at Nakafa, Nenek Sukahati, Strategy Console, Aksara, Nina and BuildLedger.",
  },
  Story: {
    title: "From Sukabumi to Germany | Nabil Fatih",
    description:
      "My journey from maths competitions in Indonesia and Thailand to studying AI in Regensburg, building software in Germany and founding Nakafa.",
  },
  Resume: {
    title: "CV | Nabil Akbarazzima Fatih",
    description:
      "Design and product engineering experience, education and maths awards. A printable CV for Nabil Fatih.",
  },
  Books: {
    title: "On the bookshelf | Nabil Fatih",
    description:
      "A shelf of Indonesian novels, comics, mathematics and physics in Nabil Fatih’s studio.",
  },
  Contact: {
    title: "Contact Nabil Fatih",
    description:
      "Get in touch with Nabil Fatih, a design and product engineer in Nuremberg, Germany. Email, LinkedIn and GitHub.",
  },
  Privacy: {
    title: "Privacy | Nabil Fatih",
    description:
      "The studio uses no tracking cookies or advertising. Your choices stay in this tab.",
  },
  NotFound: {
    title: "Page not found | Nabil Fatih",
    description: "Find your way back to Nabil Fatih’s studio.",
  },
} as const;

export const weatherSource =
  "https://api.met.no/weatherapi/locationforecast/2.0/documentation";
export const weatherLicence = "https://creativecommons.org/licenses/by/4.0/";
export const weatherCredit =
  "The studio adapts hourly forecasts into five skies and wind movement.";

export const privacy = [
  "No analytics, ads or tracking cookies. The room plays sound only when you switch it on. The microphone is a drawing and never records you.",
  "The clock follows your device. For the sky, Cloudflare estimates a region from your connection. The studio requests a forecast for a quarter-degree grid cell. It never asks for GPS.",
  "Cloudflare processes connection data to deliver and protect this site. External sites have their own privacy policies.",
] as const;
