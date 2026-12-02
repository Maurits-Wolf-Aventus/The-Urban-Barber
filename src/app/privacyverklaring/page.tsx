import type { Metadata } from "next";
import Link from "next/link";

import { business } from "@/config/site";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Privacyverklaring",
  description: `Wat ${business.name} doet met de gegevens die je via de site stuurt.`,
  alternates: { canonical: "/privacyverklaring" },
};

// kvk en bewaartermijn nog invullen als Kevin die heeft
export default function PrivacyPage() {
  return (
    <article className={`container ${styles.page}`}>
      <h1>Privacyverklaring</h1>
      <p className={styles.lead}>
        {business.name} zit op {business.street} in {business.city}. Hier staat wat we met je gegevens doen als je
        het formulier invult.
      </p>

      <h2>Welke gegevens we ontvangen</h2>
      <ul>
        <li>
          Afspraakformulier: je naam, e-mailadres, telefoonnummer, de gekozen behandeling, barbier, datum en tijd, en
          eventueel je opmerking.
        </li>
        <li>Contactformulier: je naam, e-mailadres, onderwerp en bericht.</li>
      </ul>

      <h2>Waarvoor we ze gebruiken</h2>
      <p>
        Alleen om je afspraak of bericht af te handelen en je terug te bellen of te mailen. We verkopen niks door en
        sturen geen reclame.
      </p>

      <h2>Hoe lang we ze bewaren</h2>
        <p>Niet langer dan we nodig hebben voor die afspraak of dat bericht.</p>

      <h2>Met wie we ze delen</h2>
      <p>
        De mail gaat via een maildienst of de hosting. Die zien je gegevens alleen omdat ze de mail voor ons
        versturen.
      </p>

      <h2>Cookies</h2>
      <p>Geen trackingcookies en geen advertentiecookies.</p>

      <h2>Je rechten</h2>
      <p>
        Wil je je gegevens inzien, aanpassen of weg? Bel{" "}
        <a href={`tel:${business.phoneE164}`}>{business.phoneDisplay}</a> of gebruik het{" "}
        <Link href="/#contact">contactformulier</Link>. Lukt dat niet naar wens, dan kun je een klacht doen bij de
        Autoriteit Persoonsgegevens.
      </p>
    </article>
  );
}
