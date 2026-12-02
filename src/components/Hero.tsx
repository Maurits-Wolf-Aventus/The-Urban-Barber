import Image from "next/image";

import logo from "@/assets/images/logo.png";
import heroImage from "@/assets/images/zaak/overzicht.jpg";
import { hero } from "@/config/site";

import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section id="home" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.media}>
        <Image
          src={heroImage}
          alt="Binnen in de zaak, stoelen en de bakstenen muur"
          fill
          preload
          sizes="100vw"
          placeholder="blur"
          className={styles.image}
        />
        {hero.video && (
          <video
            className={styles.video}
            autoPlay
            muted
            loop
            playsInline
            poster={heroImage.src}
            aria-hidden="true"
          >
            <source src={hero.video.src} type={hero.video.type} />
          </video>
        )}
      </div>

      <div className={`container ${styles.content}`}>
        <h1 id="hero-title" className={styles.title}>
          <Image
            src={logo}
            alt="The Urban Barber Shop"
            preload
            sizes="(min-width: 720px) 440px, 72vw"
            className={styles.logo}
          />
        </h1>
        <p className={styles.subtitle}>Knippen en baard, aan de Brink.</p>
        <a href="#afspraak" className={`btn btn-primary ${styles.cta}`}>
          Maak een afspraak
        </a>
      </div>
    </section>
  );
}
