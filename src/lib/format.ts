import type { Service } from "@/config/site";

const euro = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(service: Service): string {
  if (service.price === null) return "Prijs nog niet bekend";
  const amount = euro.format(service.price);
  return service.priceFrom ? `vanaf ${amount}` : amount;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} uur ${m} min` : `${h} uur`;
}
