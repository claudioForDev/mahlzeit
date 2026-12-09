# Mahlzeit

Mahlzeit ist ein persönliches Rezeptbuch als Single Page Application: Rezepte erfassen, nach Menüart, Ernährung, Saison und Dauer filtern und sortieren, Favoriten speichern, Portionen umrechnen.

CAS Front-End Engineering, Projekt 2. Team: Claudio und Marisa.

- Live-Version: TODO (Firebase-Hosting-URL)
- Repository: https://github.com/claudioForDev/mahlzeit

Hinweis: Für den Bild-Upload verwenden wir Firebase Storage.

## Module

1. **User** – Nutzung anonym oder mit Konto, Registrierung, Login/Logout, Profil
2. **Security** – Rollen (Normaler User, Anonymer User), Firestore Security Rules
3. **Rezept CRUD** – erfassen, einsehen, editieren, löschen
4. **Filterung und Suche** – Suche nach Titel, Filter nach Menüart, Ernährung, Dauer und Saison, Sortierung nach Datum, alles serverseitig als Firestore-Abfrage mit Seitenaufteilung
5. **Favorisieren** – Rezepte markieren (auch anonym), eigener Favoriten-Bereich

## Installation

```bash
git clone https://github.com/claudioForDev/mahlzeit.git
cd mahlzeit
nvm use
npm install
cp .env.example .env   # Firebase-Config eintragen
npm run dev
```

### Firebase Config

```bash
VITE_FIREBASE_API_KEY=AIzaSyBCeDe3FtjH9r_2n4-hmfXMhYztAQJwWT8
VITE_FIREBASE_AUTH_DOMAIN=fee-rezept-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=fee-rezept-app
VITE_FIREBASE_STORAGE_BUCKET=fee-rezept-app.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=657210771975
VITE_FIREBASE_APP_ID=1:657210771975:web:610731ffc128b774b078a2
```

Voraussetzungen: Node 24 (siehe `.nvmrc`), Java (für den Firestore-Emulator) und die Firebase CLI (`npm install -g firebase-tools`).

### Lokale Entwicklung mit Emulatoren

Im Dev-Modus (`npm run dev`) verbindet sich die App automatisch mit den lokalen Firebase-Emulatoren statt mit dem echten Projekt (siehe `src/firebase.ts`). Die Emulatoren müssen deshalb **vor** dem Dev-Server laufen, sonst bleibt die App bei «Laden …» stehen.

In zwei Terminals starten:

```bash
# Terminal 1: Auth-, Firestore- und Storage-Emulator
npm run emulators

# Terminal 2: Vite Dev-Server
npm run dev
```

| Dienst      | Adresse               |
| ----------- | --------------------- |
| App         | http://localhost:5173 |
| Emulator UI | http://localhost:4000 |
| Auth        | localhost:9099        |
| Firestore   | localhost:8080        |
| Storage     | localhost:9199        |

In der **Emulator UI** sieht man die angelegten User, die Firestore-Dokumente und die hochgeladenen Bilder und kann sie bearbeiten oder löschen.

#### Testdaten

Es gibt zwei Ordner mit Emulator-Daten:

| Ordner           | Inhalt                                                                                            | Im Repo |
| ---------------- | ------------------------------------------------------------------------------------------------- | ------- |
| `emulator-seed/` | Startdaten: Test-User und 34 Beispielrezepte mit Bild (Quellen in `emulator-seed/BILDQUELLEN.md`) | ja      |
| `emulator-data/` | Lokale Arbeitsdaten                                                                               | nein    |

Nach einem frischen Clone startet man **einmal** mit den Startdaten:

```bash
npm run emulators:seed
```

Beim Beenden mit `Ctrl` + `C` werden die Daten nach `emulator-data/` exportiert. Ab dann reicht `npm run emulators`: Die Daten werden beim Start aus `emulator-data/` importiert und beim Beenden wieder dorthin exportiert. Wer wieder mit den Startdaten beginnen will, löscht `emulator-data/` und startet nochmals mit `npm run emulators:seed`.

Test-Login: `test@example.com` / `test1234`

Um die Startdaten zu aktualisieren, bei laufenden Emulatoren in einem zweiten Terminal ausführen und anschliessend committen:

```bash
npm run emulators:save-seed
```

Dabei darauf achten, dass keine echten E-Mail-Adressen oder persönlichen Daten in den Startdaten landen.

## Tests

`npm run test` (Unit-Tests für Domain-Logik).
...

## Deployment

Wir veröffentlichen die App mit **Firebase Hosting**, im selben Projekt wie Auth, Firestore und Storage.

```bash
npm run build
firebase deploy --only hosting,firestore:rules,firestore:indexes,storage
```
