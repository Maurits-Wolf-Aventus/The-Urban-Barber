import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";

import logo from "@/assets/images/logo.png";
import { business, mapsUrl } from "@/config/site";
import { openingSummary } from "@/lib/schedule";

import styles from "./Footer.module.css";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Image src={logo} alt={business.name} sizes="180px" className={styles.logo} />
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.link}>
            {business.street}, {business.city}
            <span className="visually-hidden"> (opent Google Maps)</span>
          </a>
        </div>

        <div>
          <h2 className={styles.title}>Openingstijden</h2>
          <ul className={styles.list}>
            {openingSummary().map((row) => (
              <li key={row.days}>
                {row.days}: {row.hours === "Gesloten" ? "gesloten" : row.hours}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={styles.title}>Telefoon</h2>
          <a href={`tel:${business.phoneE164}`} className={styles.link}>
            {business.phoneDisplay}
          </a>
        </div>
      </div>

      <div className="container">
        <div className={styles.bottom}>
          <p>
            © <CurrentYear /> {business.name}
          </p>
          <Link href="/privacyverklaring" className={styles.link}>
            Privacyverklaring
          </Link>
        </div>
      </div>
    </footer>
  );
}
