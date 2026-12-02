import Image from "next/image";

import toolsImage from "@/assets/images/zaak/werkplek.jpg";
import { BookLink } from "@/components/BookLink";
import { services } from "@/config/site";
import { formatDuration, formatPrice } from "@/lib/format";
import { revealDelay } from "@/lib/reveal";

import styles from "./Services.module.css";

export function Services() {
  return (
    <section id="diensten" className={`section ${styles.section}`} aria-labelledby="diensten-title">
      <div className={`container ${styles.layout}`}>
        <div className={styles.media} data-reveal>
          <div className={styles.frame}>
            <Image
              src={toolsImage}
              alt="Werkplek met stoel en spiegel"
              sizes="(min-width: 900px) 40vw, 1px"
              placeholder="blur"
              className={styles.image}
            />
          </div>
        </div>

        <div>
          <div className="section-head" data-reveal>
            <h2 id="diensten-title">Onze diensten</h2>
          </div>

          <ul className={styles.list}>
            {services.map((service, index) => (
              <li
                key={service.id}
                className={styles.item}
                data-reveal
                style={revealDelay(index * 70)}
              >
                <div className={styles.info}>
                  <h3 className={styles.name}>{service.name}</h3>
                  <p className={styles.meta}>
                    {formatDuration(service.durationMinutes)}
                    {service.description ? ` · ${service.description}` : null}
                  </p>
                </div>
                <p className={styles.price} data-pending={service.price === null || undefined}>
                  {formatPrice(service)}
                </p>
                <BookLink
                  serviceId={service.id}
                  className={`btn btn-outline btn-small ${styles.book}`}
                  aria-label={`${service.name} boeken`}
                >
                  Boek
                </BookLink>
              </li>
            ))}
          </ul>

          <p className={styles.note} data-reveal>Staat het er niet bij? Bel even, dan kijken we of het kan.</p>
        </div>
      </div>
    </section>
  );
}
