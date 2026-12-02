import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import pompadourFade from "@/assets/images/kapsels/pompadour-fade.jpg";
import bar from "@/assets/images/zaak/bar-wachtruimte.jpg";
import reception from "@/assets/images/zaak/ontvangstbalie.jpg";
import atmosphere from "@/assets/images/zaak/sfeerbeeld.jpg";
import chairs from "@/assets/images/zaak/stoelen-bakstenen.jpg";
import { ChevronIcon } from "@/components/icons";
import { revealDelay } from "@/lib/reveal";

import styles from "./Interior.module.css";

const photos: { src: StaticImageData; alt: string; className?: string }[] = [
  {
    src: reception,
    alt: "Balie met het logo op de muur",
    className: styles.large,
  },
  { src: chairs, alt: "Stoelen langs de spiegels" },
  { src: bar, alt: "Bank en bar in de wachtruimte" },
  { src: atmosphere, alt: "Stoelen, spiegels en de vloer" },
];

export function Interior() {
  return (
    <section id="de-zaak" className={`section ${styles.section}`} aria-labelledby="zaak-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <h2 id="zaak-title">De zaak</h2>
        </div>

        <div className={styles.grid}>
          {photos.map((photo, index) => (
            <figure
              key={photo.src.src}
              className={`${styles.tile} ${photo.className ?? ""}`}
              data-reveal
              style={revealDelay(index * 90)}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={index === 0 ? "(min-width: 900px) 50vw, 100vw" : "(min-width: 900px) 25vw, 50vw"}
                placeholder="blur"
                className={styles.image}
              />
            </figure>
          ))}

          <Link href="/kapsels" className={`${styles.tile} ${styles.cta}`} data-reveal style={revealDelay(360)}>
            <Image
              src={pompadourFade}
              alt=""
              fill
              sizes="(min-width: 900px) 25vw, 100vw"
              placeholder="blur"
              className={styles.image}
            />
            <span className={styles.ctaText}>
              <span className={styles.ctaTitle}>Kapsels en reviews</span>
              <span className={styles.ctaLink}>
                Bekijk ons werk <ChevronIcon className={styles.chevron} />
              </span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
