import { GoogleIcon, StarIcon } from "@/components/icons";
import { mapsUrl, reviews } from "@/config/site";
import { revealDelay } from "@/lib/reveal";

import styles from "./Reviews.module.css";

const AVATAR_TONES = ["#7a4a22", "#a8662b", "#5b3518", "#c08a3a", "#8a5530", "#4a2a14"];

function Stars({ rating }: { rating: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${rating} van de 5 sterren`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} className={n <= rating ? styles.starOn : styles.starOff} />
      ))}
    </span>
  );
}

export function Reviews() {
  const hasExamples = reviews.some((review) => review.isExample);

  return (
    <section id="reviews" className={`section ${styles.section}`} aria-labelledby="reviews-title">
      <div className="container">
        <div className={styles.head}>
          <div className="section-head" data-reveal>
            <h2 id="reviews-title">Reviews</h2>
          </div>
          <a
            href={mapsUrl}
            className={styles.google}
            target="_blank"
            rel="noopener noreferrer"
            data-reveal
            style={revealDelay(150)}
          >
            <GoogleIcon className={styles.googleIcon} />
            <span>
              <span className={styles.googleLabel}>Google Reviews</span>
              <span className={styles.googleLink}>Op Google</span>
            </span>
            <span className="visually-hidden"> (opent in een nieuw venster)</span>
          </a>
        </div>

        <div className={styles.scroller} role="region" aria-label="Klantreviews" tabIndex={0}>
          <ul className={styles.grid}>
            {reviews.map((review, index) => (
              <li key={review.id} className={styles.item} data-reveal style={revealDelay((index % 3) * 110)}>
                <figure className={styles.card}>
                  <figcaption className={styles.author}>
                    <span
                      className={styles.avatar}
                      style={{ background: AVATAR_TONES[index % AVATAR_TONES.length] }}
                      aria-hidden="true"
                    >
                      {review.author.charAt(0)}
                    </span>
                    <span className={styles.who}>
                      <span className={styles.name}>{review.author}</span>
                      <span className={styles.date}>{review.date}</span>
                    </span>
                    <GoogleIcon className={styles.cardIcon} />
                  </figcaption>
                  <Stars rating={review.rating} />
                  <blockquote className={styles.quote}>
                    <p>{review.text}</p>
                  </blockquote>
                </figure>
              </li>
            ))}
          </ul>
        </div>

        {hasExamples && (
          <p className={styles.note}>Dit zijn nog voorbeeldteksten. De echte reviews van Google komen hier.</p>
        )}
      </div>
    </section>
  );
}
