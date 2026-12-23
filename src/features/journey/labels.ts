import type { Journey } from "./journey";

type Labels = Record<
  | keyof Journey
  | Journey[keyof Journey]
  | "title"
  | "close"
  | "mode"
  | "auto"
  | "manual"
  | "autoHint"
  | "manualHint",
  string
>;

const en: Labels = {
  title: "Change scenery",
  close: "Close",
  mode: "Journey mode",
  auto: "Auto",
  manual: "Manual",
  autoHint: "Pick any setting to switch to Manual.",
  manualHint: "Choose Auto to resume the road trip.",
  place: "Location",
  bombay: "Bombay",
  munnar: "Munnar",
  jaisalmer: "Jaisalmer",
  goa: "Goa",
  ladakh: "Ladakh",
  light: "Time of day",
  dawn: "Dawn",
  day: "Day",
  dusk: "Dusk",
  night: "Night",
  weather: "Weather",
  clear: "Clear",
  mist: "Mist",
  rain: "Rain",
  storm: "Storm",
};

const bn: Labels = {
  title: "দৃশ্য বদলান",
  close: "বন্ধ করুন",
  mode: "ভ্রমণের ধরন",
  auto: "অটো",
  manual: "ম্যানুয়াল",
  autoHint: "কিছু বেছে নিলেই ম্যানুয়াল মোড চালু হবে।",
  manualHint: "আবার দৃশ্য বদলাতে অটো বেছে নিন।",
  place: "স্থান",
  bombay: "বোম্বাই",
  munnar: "মুন্নার",
  jaisalmer: "জয়সলমের",
  goa: "গোয়া",
  ladakh: "লাদাখ",
  light: "সময়",
  dawn: "ভোর",
  day: "দিন",
  dusk: "সন্ধ্যা",
  night: "রাত",
  weather: "আবহাওয়া",
  clear: "পরিষ্কার",
  mist: "কুয়াশা",
  rain: "বৃষ্টি",
  storm: "ঝড়",
};

const mr: Labels = {
  title: "दृश्य बदला",
  close: "बंद करा",
  mode: "प्रवासाचा मोड",
  auto: "ऑटो",
  manual: "मॅन्युअल",
  autoHint: "कोणताही पर्याय निवडल्यास मॅन्युअल मोड सुरू होईल.",
  manualHint: "दृश्ये पुन्हा आपोआप बदलण्यासाठी ऑटो निवडा.",
  place: "ठिकाण",
  bombay: "मुंबई",
  munnar: "मुन्नार",
  jaisalmer: "जैसलमेर",
  goa: "गोवा",
  ladakh: "लडाख",
  light: "वेळ",
  dawn: "पहाट",
  day: "दिवस",
  dusk: "संध्याकाळ",
  night: "रात्र",
  weather: "हवामान",
  clear: "स्वच्छ",
  mist: "धुके",
  rain: "पाऊस",
  storm: "वादळ",
};

export function journeyLabels(locale: string) {
  return locale === "bn" ? bn : locale === "mr" ? mr : en;
}

const landmarks = {
  en: {
    bombay: "Marine Drive",
    munnar: "Tea Gardens",
    jaisalmer: "Thar Desert",
    goa: "Mandovi River",
    ladakh: "Indus Valley",
  },
  bn: {
    bombay: "মেরিন ড্রাইভ",
    munnar: "চা বাগান",
    jaisalmer: "থর মরুভূমি",
    goa: "মান্ডবী নদী",
    ladakh: "সিন্ধু উপত্যকা",
  },
  mr: {
    bombay: "मरीन ड्राइव्ह",
    munnar: "चहाचे मळे",
    jaisalmer: "थरचे वाळवंट",
    goa: "मांडवी नदी",
    ladakh: "सिंधू खोरे",
  },
};

export function routeCaption(place: Journey["place"], locale: string) {
  const lang = locale === "bn" || locale === "mr" ? locale : "en";
  return landmarks[lang][place] + " · " + journeyLabels(lang)[place];
}
