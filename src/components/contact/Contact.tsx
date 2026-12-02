import { business, mapsUrl } from "@/config/site";
import { revealDelay } from "@/lib/reveal";
import { openingSummary } from "@/lib/schedule";

import { ContactForm } from "./ContactForm";
import styles from "./Contact.module.css";

export function Contact() {
  const address = [business.street, [business.postalCode, business.city].filter(Boolean).join(" ")].join(", ");

  return (
    <section id="contact" className={`section ${styles.section}`} aria-labelledby="contact-title">
      <div className={`container ${styles.layout}`}>
        <div>
          <div className="section-head" data-reveal>
            <h2 id="contact-title">Contact</h2>
          </div>

          <dl className={styles.info} data-reveal style={revealDelay(100)}>
            <div>
              <dt>Adres</dt>
              <dd>
                <address>
                  {business.name}
                  <br />
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    {address}
                    <span className="visually-hidden"> (opent Google Maps)</span>
                  </a>
                </address>
              </dd>
            </div>
            <div>
              <dt>Telefoon</dt>
              <dd>
                <a href={`tel:${business.phoneE164}`} className={styles.link}>
                  {business.phoneDisplay}
                </a>
              </dd>
            </div>
            <div>
              <dt>Contactpersoon</dt>
              <dd>{business.contactPerson}</dd>
            </div>
            <div>
              <dt>Openingstijden</dt>
              <dd>
                <ul className={styles.hours}>
                  {openingSummary().map((row) => (
                    <li key={row.days}>
                      <span>{row.days}</span>
                      <span>{row.hours}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>

        <div data-reveal style={revealDelay(200)}>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
