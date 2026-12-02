import heroImage from "@/assets/images/zaak/overzicht.jpg";
import { BookingSection } from "@/components/booking/BookingSection";
import { Contact } from "@/components/contact/Contact";
import { Hero } from "@/components/Hero";
import { Interior } from "@/components/Interior";
import { Services } from "@/components/Services";
import { Team } from "@/components/Team";
import { business, mapsUrl, openingHours, type Weekday } from "@/config/site";
import { siteUrl } from "@/lib/site-url";

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function structuredData() {
  const url = siteUrl();
  const openingHoursSpecification = (Object.keys(openingHours).map(Number) as Weekday[])
    .filter((day) => openingHours[day])
    .map((day) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[day]}`,
      opens: openingHours[day]!.open,
      closes: openingHours[day]!.close,
    }));

  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: business.name,
    url: url.href,
    image: new URL(heroImage.src, url).href,
    telephone: business.phoneE164,
    priceRange: business.priceRange,
    hasMap: mapsUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.street,
      addressLocality: business.city,
      addressCountry: business.countryCode,
      ...(business.postalCode ? { postalCode: business.postalCode } : {}),
    },
    openingHoursSpecification,
  };
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }}
      />
      <Hero />
      <Services />
      <Team />
      <Interior />
      <BookingSection />
      <Contact />
    </>
  );
}
