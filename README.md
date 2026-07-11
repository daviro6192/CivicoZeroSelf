# civico zero

piattaforma saas per amministratori condominiali.

## setup

```bash
pnpm install
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d
pnpm dev:web
```

## struttura

```
apps/
  web/     — frontend next.js (porta 3001)
  api/     — backend nestjs (porta 3000, non ancora implementato)
packages/
  shared/  — tipi, dto, decoratori, utils (condivisi tra fe e be)
docs/      — documentazione
```

## comandi

| comando           | descrizione                       |
| ----------------- | --------------------------------- |
| `pnpm dev`        | avvia web + api                   |
| `pnpm dev:web`    | avvia solo web (con mock api msw) |
| `pnpm lint`       | lint su tutti i package           |
| `pnpm test`       | esegui tutti i test               |
| `pnpm db:migrate` | esegui migration prisma           |
| `pnpm db:seed`    | popola il database                |

## mock api

il frontend usa msw (mock service worker) per simulare l'api. imposta `NEXT_PUBLIC_MOCK_API=true` nel `.env` per attivarlo. tutti i dati sono in-memory e si resettano al refresh.

quando il backend è pronto, imposta `NEXT_PUBLIC_MOCK_API=false` e il frontend chiamerà l'api reale.

### utenze demo (mock)

tutte le utenze usano la password `password`. il login seleziona il profilo in base all'email.

| ruolo     | email                         | descrizione                   |
| --------- | ----------------------------- | ----------------------------- |
| admin     | admin@demo.civicozero.app     | amministratore dello studio   |
| staff     | staff@demo.civicozero.app     | collaboratore dello studio    |
| condomino | condomino@demo.civicozero.app | condomino con accesso portale |
| supplier  | supplier@demo.civicozero.app  | fornitore con accesso portale |
| superuser | superuser@demo.civicozero.app | amministratore di sistema     |

## regole

- codice, commenti e nomi variabili in inglese
- readme, documentazione e issue in italiano
- nessun `enum` typescript — usare `as const` arrays
- ogni campo dto deve avere `@FieldDefine`
- ogni metodo controller deve usare `@ControllerDefine`
- componenti ui basati su shadcn/ui
- nessuna task è completata senza test (unit, integration, e2e)

## email deliverability (spf, dkim, dmarc)

la piattaforma invia email transazionali (solleciti, convocazioni, verbali, comunicazioni, ecc.). per evitare che finiscano in spam e per proteggere il dominio da spoofing, configura i record dns del dominio mittente prima di andare in produzione.

- **spf** (`TXT` sul dominio `civicozero.app`): autorizza i server smtp a inviare per conto del dominio. esempio:

  ```
  civicozero.app.  IN  TXT  "v=spf1 ip4:1.2.3.4 include:_spf.google.com -all"
  ```

  sostituisci `ip4:1.2.3.4` con l'ip del server smtp e aggiungi gli `include:` dei provider che usi (google workspace, mailgun, sendgrid, ecc.). il `-all` finale blocca tutti gli altri mittenti.

- **dkim** (`TXT` sul selector, es. `default._domainkey.civicozero.app`): firma crittografica delle email, il destinatario può verificare che non sono state modificate in transito. genera una coppia di chiavi sul server smtp (postfix, opendkim, o dal pannello del provider) e pubblica la chiave pubblica:

  ```
  default._domainkey.civicozero.app.  IN  TXT  "v=DKIM1; k=rsa; p=<public-key>"
  ```

- **dmarc** (`TXT` su `_dmarc.civicozero.app`): policy per destinatari quando spf o dkim falliscono. partire in `p=none` per raccogliere report, poi passare a `quarantine` e infine `reject`:
  ```
  _dmarc.civicozero.app.  IN  TXT  "v=DMARC1; p=none; rua=mailto:dmarc-reports@civicozero.app; adkim=s; aspf=s"
  ```

le env `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` di `apps/api/.env` devono puntare al server smtp che corrisponde ai record dns configurati. se usi il from `noreply@civicozero.app` il dominio `civicozero.app` deve avere spf/dkim validi, altrimenti gmail e outlook marcheranno le email come sospette.

per testare dopo la configurazione: https://www.mail-tester.com/ oppure `dig TXT civicozero.app` per verificare i record.
