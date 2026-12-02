import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import introImage from "@/assets/images/zaak/lounge.jpg";
import { BookLink } from "@/components/BookLink";
import { ChevronIcon } from "@/components/icons";
import { Reviews } from "@/components/Reviews";
import { business, haircuts } from "@/config/site";
import { revealDelay } from "@/lib/reveal";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Kapsels & reviews",
  description: `Kapsels van ${business.name} in Deventer, en een paar reviews.`,
  alternates: { canonical: "/kapsels" },
};

export default function HaircutsPage() {
  return (
    <>
      <section className={styles.intro} aria-labelledby="kapsels-title">
        <Image
          src={introImage}
          alt=""
          fill
          preload
          sizes="100vw"
          placeholder="blur"
          className={styles.introImage}
        />
        <div className={`container ${styles.introContent}`}>
          <p className={styles.eyebrow}>{business.name}</p>
          <h1 id="kapsels-title" className={styles.title}>
            Kapsels
          </h1>
          <p className={styles.lead}>Een paar kapsels uit de zaak. Zie je er een die je wilt? Boek hem.</p>
        </div>
      </section>

      <section className={`section ${styles.gallerySection}`} aria-label="Overzicht van kapsels">
        <div className="container">
          <ul className={styles.gallery}>
            {haircuts.map((cut, index) => (
              <li key={cut.id} className={styles.item} data-reveal style={revealDelay((index % 3) * 100)}>
                <figure className={styles.card}>
                  <Image
                    src={cut.image}
                    alt={cut.alt}
                    fill
                    sizes={index < 2 ? "(min-width: 1000px) 50vw, 100vw" : "(min-width: 1000px) 33vw, 50vw"}
                    placeholder="blur"
                    className={styles.image}
                  />
                  <figcaption className={styles.caption}>
                    <span className={styles.number} aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className={styles.name}>{cut.name}</h2>
                    <BookLink serviceId="heren-knippen" className={styles.book} aria-label={`${cut.name} boeken`}>
                      Boek dit <ChevronIcon className={styles.chevron} />
                    </BookLink>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Reviews />

      <section className={`section ${styles.closing}`} aria-labelledby="afsluiting-title">
        <div className="container" data-reveal>
          <h2 id="afsluiting-title" className={styles.closingTitle}>
            Zin om langs te komen?
          </h2>
          <div className={styles.closingActions}>
            <Link href="/#afspraak" className="btn btn-primary">
              Maak een afspraak
            </Link>
            <a href={`tel:${business.phoneE164}`} className={styles.call}>
              of bel {business.phoneDisplay}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
