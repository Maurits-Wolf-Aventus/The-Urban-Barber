# The Urban Barber Shop

Site van de zaak op Brink 4 in Deventer. Next.js.

```bash
npm install
npm run dev
npm run build
npm run start
```

`.env.example` kopiëren naar `.env.local`.

Teksten, prijzen, tijden en foto's zitten in `src/config/site.ts`.

- Diensten: `price: null` laat "Prijs nog niet bekend" zien. `priceFrom: true` is een vanafprijs.
- Barbiers: foto's in `src/assets/images/team/`, staand.
- Kapsels: lijst `haircuts`, foto's in `src/assets/images/kapsels/`.
- Zaakfoto's: `src/assets/images/zaak/`. Logo: `src/assets/images/logo.png`.
- Openingstijden: 0 is zondag. Het formulier volgt die tijden.
- Reviews op `/kapsels` zijn nog voorbeelden (`isExample: true`). Echte Google-tekst erin en dan op `false`.
- `bookingSettings`: hoe ver uit elkaar de tijden liggen, hoe kort van tevoren, hoe ver vooruit.
- Hero-filmpje: `public/media/hero.mp4` en `hero.video` invullen. Zonder filmpje blijft de foto.

Zonder mail of webhook zeggen de formulieren dat online aanvragen niet kan, en staat het telefoonnummer erbij.

Standaard is het een aanvraag. De klant kiest een voorkeurstijd, de zaak krijgt mail of een webhook en bevestigt zelf.

Met `SCHEDULING_API_URL` haalt de site echte tijden op en zet de afspraak meteen vast:

```
GET  {SCHEDULING_API_URL}/availability?date=YYYY-MM-DD&barber=<id|any>&duration=<minuten>
     -> 200 { "slots": ["09:00", "09:30"] }

POST {SCHEDULING_API_URL}/bookings
     -> 201 { "reference": "..." }
     -> 409 als de tijd al weg is
```

`SCHEDULING_API_KEY` gaat mee als `Authorization: Bearer`.

De routes checken json, limiet per ip, honeypot, en de invoer nog een keer op de server.

Nog doen voor live:

- Telefoon checken. 070 is Den Haag, Deventer is 0570.
- Postcode in `business.postalCode`.
- Prijzen en duur.
- Voorbeeldreviews vervangen.
- SMTP of webhook, en een test doen.
- `SITE_URL` op het echte domein.
- Privacytekst nog een keer nalezen.
