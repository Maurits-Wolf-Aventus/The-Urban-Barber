import Image from "next/image";

import { BookLink } from "@/components/BookLink";
import { barbers } from "@/config/site";
import { revealDelay } from "@/lib/reveal";

import styles from "./Team.module.css";

export function Team() {
  return (
    <section id="barbiers" className={`section ${styles.section}`} aria-labelledby="barbiers-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <h2 id="barbiers-title">Onze barbiers</h2>
        </div>

        <ul className={styles.grid}>
          {barbers.map((barber, index) => (
            <li key={barber.id} className={styles.card} data-reveal style={revealDelay(index * 100)}>
              <div className={styles.photo}>
                <Image
                  src={barber.photo}
                  alt={`Portret van ${barber.name}`}
                  sizes="(min-width: 1000px) 280px, 50vw"
                  placeholder="blur"
                  className={styles.image}
                />
              </div>
              <div className={styles.body}>
                <h3 className={styles.name}>{barber.name}</h3>
                <p className={styles.role}>{barber.role}</p>
                <BookLink barberId={barber.id} className={`btn btn-outline btn-small ${styles.book}`}>
                  Boek bij {barber.name}
                </BookLink>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
