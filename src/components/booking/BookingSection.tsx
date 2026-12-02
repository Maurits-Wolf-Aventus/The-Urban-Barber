import { business } from "@/config/site";
import { revealDelay } from "@/lib/reveal";

import { BookingForm } from "./BookingForm";
import styles from "./Booking.module.css";

export function BookingSection() {
  return (
    <section id="afspraak" className={`section ${styles.section}`} aria-labelledby="afspraak-title">
      <div className="container">
        <div className={styles.head}>
          <div className="section-head" data-reveal>
            <h2 id="afspraak-title">Afspraak maken</h2>
            <p>Zeg wat je wilt, bij wie, en wanneer het je uitkomt.</p>
          </div>
          <p className={styles.call} data-reveal style={revealDelay(150)}>
            Liever bellen? <a href={`tel:${business.phoneE164}`}>{business.phoneDisplay}</a>
          </p>
        </div>
        <div data-reveal style={revealDelay(100)}>
          <BookingForm />
        </div>
      </div>
    </section>
  );
}
