import type { StaticImageData } from "next/image";

import krullentaper from "@/assets/images/kapsels/krullentaper.jpg";
import natuurlijkeGolf from "@/assets/images/kapsels/natuurlijke-golf.jpg";
import pompadourFade from "@/assets/images/kapsels/pompadour-fade.jpg";
import slickBack from "@/assets/images/kapsels/slick-back.jpg";
import strakkeFade from "@/assets/images/kapsels/strakke-fade.jpg";
import ali from "@/assets/images/team/ali.jpg";
import enzar from "@/assets/images/team/enzar.jpg";
import kevin from "@/assets/images/team/kevin.jpg";
import mohammed from "@/assets/images/team/mohammed.jpg";

// alles wat op de site staat en nog kan wijzigen

export const business = {
  name: "The Urban Barber Shop",
  street: "Brink 4",
  // postcode nog niet binnen, leeg laten dan tonen we hem niet
  postalCode: "",
  city: "Deventer",
  countryCode: "NL",
  phoneDisplay: "070 563 3214",
  phoneE164: "+31705633214",
  contactPerson: "Kevin, eigenaar",
  timeZone: "Europe/Amsterdam",
  priceRange: "€€",
} as const;

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${business.name}, ${business.street}, ${business.city}`,
)}`;

// 0 is zondag, zelfde als Date.getDay
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type DayHours = { open: string; close: string } | null;

export const openingHours: Record<Weekday, DayHours> = {
  0: null,
  1: null,
  2: { open: "09:00", close: "17:00" },
  3: { open: "09:00", close: "17:00" },
  4: { open: "09:00", close: "17:00" },
  5: { open: "09:00", close: "17:00" },
  6: { open: "09:00", close: "17:00" },
};

export type Service = {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number | null; // null = prijs staat er nog niet op
  priceFrom?: boolean;
};

// prijzen en tijden nog even checken bij Kevin
export const services: Service[] = [
  {
    id: "heren-knippen",
    name: "Heren knippen",
    description: "Knippen zoals je het wilt, zonder poespas.",
    durationMinutes: 30,
    price: null,
  },
  {
    id: "wassen-knippen",
    name: "Wassen & knippen",
    description: "Eerst wassen, daarna knippen.",
    durationMinutes: 45,
    price: null,
  },
  {
    id: "baard",
    name: "Baard trimmen & verzorgen",
    description: "Bijwerken en in model. Olie erbij als je dat wilt.",
    durationMinutes: 30,
    price: null,
  },
  {
    id: "waxen",
    name: "Waxen",
    description: "Wenkbrauwen of nek, tussendoor.",
    durationMinutes: 15,
    price: null,
  },
  {
    id: "haar-kleuren",
    name: "Haar kleuren",
    description: "Duurt langer. Prijs hangt af van je haar.",
    durationMinutes: 60,
    price: null,
    priceFrom: true,
  },
];

export type Barber = {
  id: string;
  name: string;
  role: string;
  photo: StaticImageData;
};

export const barbers: Barber[] = [
  { id: "kevin", name: "Kevin", role: "Eigenaar & Barbier", photo: kevin },
  { id: "enzar", name: "Enzar", role: "Barbier", photo: enzar },
  { id: "mohammed", name: "Mohammed", role: "Barbier", photo: mohammed },
  { id: "ali", name: "Ali", role: "Barbier", photo: ali },
];

export const NO_PREFERENCE = "geen-voorkeur";

export type Haircut = {
  id: string;
  name: string;
  image: StaticImageData;
  alt: string;
};

export const haircuts: Haircut[] = [
  {
    id: "pompadour-fade",
    name: "Pompadour fade",
    image: pompadourFade,
    alt: "Pompadour met een hoge fade",
  },
  {
    id: "strakke-fade",
    name: "Strakke fade",
    image: strakkeFade,
    alt: "Korte skin fade met baard",
  },
  {
    id: "krullentaper",
    name: "Krullentaper",
    image: krullentaper,
    alt: "Krullen bovenop met een taper",
  },
  {
    id: "natuurlijke-golf",
    name: "Natuurlijke golf",
    image: natuurlijkeGolf,
    alt: "Kort haar met textuur en een fade",
  },
  {
    id: "slick-back",
    name: "Slick back",
    image: slickBack,
    alt: "Slick back met een fade",
  },
];

export type Review = {
  id: string;
  author: string;
  rating: number;
  date: string;
  text: string;
  isExample: boolean;
};

// nog geen echte google reviews, isExample op false zetten als ze erin staan
export const reviews: Review[] = [
  {
    id: "daan",
    author: "Daan Visser",
    rating: 5,
    date: "2 weken geleden",
    text: "Kevin luistert echt. Ik zei fade en niet te kort bovenop, en dat is precies wat ik kreeg.",
    isExample: true,
  },
  {
    id: "youssef",
    author: "Youssef",
    rating: 5,
    date: "een maand geleden",
    text: "Strakke fade. Enzar is snel maar niet gehaast.",
    isExample: true,
  },
  {
    id: "thomas",
    author: "Thomas Mulder",
    rating: 5,
    date: "een maand geleden",
    text: "Baard laten doen bij Mohammed. Ziet er netjes uit, en hij legde uit hoe ik hem thuis bijhoud.",
    isExample: true,
  },
  {
    id: "sem",
    author: "Sem de Boer",
    rating: 4,
    date: "3 maanden geleden",
    text: "Via de site aangevraagd, zelfde dag nog gebeld. Niks mis mee, alleen de wachtruimte zat vol.",
    isExample: true,
  },
  {
    id: "ricardo",
    author: "Ricardo Pinto",
    rating: 5,
    date: "4 maanden geleden",
    text: "Zit midden op de Brink dus makkelijk. Ali neemt z'n tijd, dat vind ik fijn.",
    isExample: true,
  },
  {
    id: "bram",
    author: "Bram",
    rating: 4,
    date: "5 maanden geleden",
    text: "Knipbeurt was goed. Moest wel een minuut of tien wachten terwijl ik op tijd was. Zoon vond het ook prima.",
    isExample: true,
  },
];

export const bookingSettings = {
  slotIntervalMinutes: 30,
  minLeadMinutes: 60, // niet binnen het uur boeken
  maxDaysAhead: 60,
} as const;

export const hero: { video: { src: string; type: string } | null } = {
  // later een filmpje in public/media, tot die tijd blijft de foto staan
  video: null,
};
