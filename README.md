# Siivousvuorot

Sovellus siivousvuorojen hallintaan.

**Teknologiat:** React + Vite + TypeScript + Tailwind (client), Express + TypeScript (server), PostgreSQL + Flyway (tietokanta), Better Auth (kirjautuminen). Kaikki pyörii Dockerissa.

## Vaatimukset

- [Docker](https://docs.docker.com/get-docker/) ja Docker Compose
- Node.js 22+ (vain jos ajat testejä tai asennat paketteja koneella Dockerin ulkopuolella)

## Asennus

1. Kloonaa repo:
   ```bash
   git clone https://github.com/KalleLuukkanen/siivousvuorot.git
   cd siivousvuorot
   ```

2. Tee ympäristömuuttujatiedosto mallista:
   ```bash
   cp project.env.example project.env
   ```

3. Generoi salainen avain ja liitä se `project.env`-tiedoston `BETTER_AUTH_SECRET`-kohtaan:
   ```bash
   openssl rand -base64 32
   ```

4. Käynnistä kaikki:
   ```bash
   docker compose up --build
   ```

Sovellus aukeaa osoitteessa:

- Sovellus: http://localhost:5173
- API suoraan: http://localhost:8000 (selain käyttää sitä osoitteen http://localhost:5173/api kautta: Vite välittää `/api`-pyynnöt palvelimelle, joten client ja API ovat samassa originissa eikä CORSia tarvita)

Käynnistyksessä tapahtuu automaattisesti:
1. Flyway ajaa tietokantamigraatiot.
2. Server luo kuvitteellisen demodatan (käyttäjät, kohteet, vuorot ja yksi poissaolo), jos sitä ei vielä ole. Vuorot luodaan suhteessa käynnistyspäivään: eilisestä kuuden päivän päähän.
3. Server käynnistyy.

Uudelleenkäynnistys ei nollaa dataa. Vuorot saa luotua uudelleen tämän päivän mukaan joko työnjohtajan valikosta (**Palauta demodata**) tai komennolla:
```bash
docker compose exec server npm run seed -- --reset
```

Palautus-nappi toimii vain, kun `project.env`-tiedostossa on `DEMO_MODE=true`. Muuten palautusreittiä ei ole olemassa. Oikeassa tuotannossa muuttujaa ei pidä asettaa.

Kun `DEMO_MODE=true`, käynnistys tarkistaa myös, onko data vanhentunut. Jos yksikään vuoro ei ala seuraavan 48 tunnin aikana, demodata palautetaan automaattisesti tämän päivän mukaan. Tuoretta dataa ei kosketa.

## Demotunnukset

Kaikki henkilöt ovat kuvitteellisia. Salasana kaikille: `demo1234`

| Rooli | Sähköposti |
|---|---|
| Työnjohtaja | maija.makinen@siivousyritys.example |
| Siivooja | sami.siivonen@siivousyritys.example |
| Siivooja | aino.laine@siivousyritys.example |
| Siivooja | jussi.koskinen@siivousyritys.example |
| Siivooja | liisa.niemi@siivousyritys.example |
| Siivooja | pekka.heikkinen@siivousyritys.example |

Julkinen rekisteröityminen on estetty. Käyttäjät luodaan palvelimella: demotunnukset seed-skriptillä, uudet siivoojat työnjohtajan **Työntekijät**-sivulla. Demodatan palautus poistaa työnjohtajan lisäämät käyttäjät.

## Rakenne

```
.
├── compose.yaml             # Docker-palvelut: client, server, database, database-migrations
├── project.env.example      # Malli ympäristömuuttujille (oikea project.env ei ole gitissä)
├── database-migrations/     # Flyway-migraatiot (V1__..., V2__..., ...)
├── client/                  # React-frontend
│   └── src/utils/auth.ts    # Better Auth -client
└── server/                  # Express-backend
    ├── server.ts            # Käynnistys
    ├── app.ts               # Reitit ja middlewaret
    └── auth.ts              # Better Auth -konfiguraatio
```

## Kehitys

Koodimuutokset päivittyvät ilman uudelleenkäynnistystä: clientin `src/` ja koko `server/` on liitetty kontteihin.

Jos lisäät npm-paketin, asenna se ensin koneella ja rakenna kontti uudelleen:
```bash
cd client        # tai server
npm install <paketti>
cd ..
docker compose up --build
```

Kaikki `/api/*`-reitit vaativat kirjautumisen, paitsi `/api/auth/*`. Kirjautunut käyttäjä löytyy reitin käsittelijästä muuttujasta `req.user` (`id` ja `role`). Serverin koodi on jaettu kerroksiin: `app.ts` (reitit) → `controllers/` (pyynnön tarkistus ja oikeudet) → `repositories/` (SQL).

### Tietokantamuutokset

Lisää uusi tiedosto `database-migrations/`-kansioon seuraavalla versionumerolla, esim. `V2__add_tasks.sql`. Älä muokkaa migraatioita, jotka on jo ajettu.

Julkaistun demon tietokantaan (Neon) migraatiot ajetaan käsin ennen uuden palvelinversion julkaisua. Yhteystiedot ovat `neon.env`-tiedostossa (mallina `neon.env.example`, ei gitissä):
```bash
docker run --rm --env-file neon.env -v ./database-migrations:/flyway/db/migration \
  flyway/flyway:11.10 -locations=filesystem:/flyway/db/migration info     # tilanne, ei muuta mitään
docker run --rm --env-file neon.env -v ./database-migrations:/flyway/db/migration \
  flyway/flyway:11.10 -locations=filesystem:/flyway/db/migration migrate  # ajaa uudet migraatiot
```

## Julkaisu

Demo: https://siivousvuorot-eosin.vercel.app (tunnukset yllä). Kaikki palvelut ovat ilmaisia, ja ne sijaitsevat Frankfurtissa.

```
selain ──► Vercel (client, staattiset tiedostot)
             │  /api/* välitetään palvelimelta palvelimelle
             ▼
           Render (server, Docker-image) ──► Neon (PostgreSQL)
```

- **Vercel** rakentaa `client/`-kansion (`npm run build`) ja tarjoilee tiedostot. [client/vercel.json](client/vercel.json) sisältää kaksi sääntöä:
  1. `/api/*` välitetään Renderiin. Tämä toimii kuten Viten proxy kehityksessä: selaimelle client ja API ovat samassa originissa, joten CORSia ei tarvita ja kirjautumiskeksi on ensimmäisen osapuolen keksi.
  2. Kaikki muut polut palauttavat `index.html`:n, jotta React Routerin sivut (esim. `/vuorot`) toimivat myös sivun päivityksen jälkeen. Olemassa olevat tiedostot (`/assets/...`) tarjoillaan ennen tätä sääntöä.
- **Render** rakentaa `server/Dockerfile`-tiedoston viimeisen stagen (`production`). Käynnistyksessä ajetaan ensin seed, joka luo vain puuttuvan demodatan, ja sitten palvelin. Terveystarkistus: `/api/auth/ok`. Ilmainen palvelu nukahtaa 15 minuutin käyttämättömyyden jälkeen, joten ensimmäinen pyyntö voi kestää noin minuutin.
- **Neon** on tietokanta. Sen migraatiot ajetaan käsin (ks. [Tietokantamuutokset](#tietokantamuutokset)).

Renderin ympäristömuuttujat (arvot ovat vain Renderin dashboardissa):

| Muuttuja | Sisältö |
|---|---|
| `DATABASE_URL` | Neonin yhteysosoite, `?sslmode=require` |
| `BETTER_AUTH_SECRET` | Oma, satunnainen salaisuus (ei sama kuin kehityksessä) |
| `BETTER_AUTH_URL` | Vercelin osoite. Better Auth hyväksyy kirjautumispyynnöt vain tästä originista. |

Lisäksi `DEMO_MODE=true`, koska demon voi avata milloin tahansa. Arvioija voi palauttaa datan työnjohtajan valikosta, ja vanhentunut data päivittyy automaattisesti, kun Render herää unesta ja käynnistää palvelimen.

**Uuden version julkaisu:**
1. Jos mukana on uusia migraatioita, aja ne ensin Neoniin.
2. `git push` main-haaraan. Vercel ja Render rakentavat ja julkaisevat automaattisesti.

## Testit

```bash
# Käyttöliittymä (Vitest + React Testing Library)
cd client
npm install
npm test

# Palvelimen puhdas logiikka, esim. toistuvien vuorojen päivät (Vitest, ei tarvitse tietokantaa)
cd server
npm install
npm test
```

## Hyödyllisiä komentoja

```bash
# Avaa psql tietokantaan
docker exec -it siivousvuorot_database psql -U username database

# Tarkista, vastaako tietokannan skeema Better Authin odotuksia (esim. päivityksen jälkeen)
docker compose exec server npx auth@latest generate

# Pysäytä kontit
docker compose down

# Pysäytä ja tyhjennä tietokanta kokonaan (poistaa nimetyn pgdata-volumen)
docker compose down -v
```

## Ongelmatilanteita

- **`failed to execute bake` buildissa:** aja `DOCKER_BUILDKIT=0 COMPOSE_DOCKER_CLI_BUILD=0 docker compose up --build` tai ota Docker Desktopin asetuksista pois "Use Compose Bake for building".
- **Server kaatuu virheeseen `SchemaMismatchError`:** tietokannan skeema ei vastaa asennettua Better Auth -versiota. Aja `docker compose exec server npx auth@latest generate`, katso mitä se ehdottaa, ja kirjoita muutos uudeksi migraatioksi.
