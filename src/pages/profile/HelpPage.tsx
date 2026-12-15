import { Accordion } from '../../components/ui/Accordion/Accordion';
import { BackLink } from '../../components/ui/BackLink/BackLink';

const FAQ = [
  {
    question: 'Muss ich mich registrieren?',
    answer:
      'Nein. Du kannst alle Rezepte ohne Konto ansehen, Favoriten speichern und Notizen schreiben. Diese siehst du aber nur auf diesem Gerät und in diesem Browser. Wenn du dich neu registrierst, bleiben sie erhalten und du kannst auch eigene Rezepte erstellen. Meldest du dich bei einem bestehenden Konto an, werden sie nicht übernommen.',
  },
  {
    question: 'Wie speichere ich ein Rezept als Favorit?',
    answer:
      'Tippe beim Rezept auf das Herz. Das geht in der Übersicht und auf der Rezeptseite. Alle gespeicherten Rezepte findest du anschliessend unter «Favoriten» in der Navigation.',
  },
  {
    question: 'Wie erstelle ich ein eigenes Rezept?',
    answer:
      'Melde dich an und wähle in der Navigation «Erstellen». Dein Rezept braucht einen Titel, ein Bild, eine Speiseart und mindestens eine Zutat und einen Zubereitungsschritt. Alles andere ist freiwillig.',
  },
  {
    question: 'Wie bearbeite oder lösche ich mein Rezept?',
    answer:
      'Öffne dein Rezept unter «Profil» > «Meine Rezepte» und tippe auf «Bearbeiten». Ganz unten auf der Seite kannst du es auch löschen.',
  },
  {
    question: 'Kann ich die Zutaten für mehr Personen umrechnen?',
    answer:
      'Ja. Mit den Plus- und Minus-Knöpfen bei den Zutaten änderst du die Anzahl Portionen, die Mengen werden automatisch angepasst.',
  },
  {
    question: 'Wer sieht meine Notizen zu einem Rezept?',
    answer:
      'Nur du. Deine Notizen sind privat, andere Nutzerinnen und Nutzer sehen sie nicht.',
  },
  {
    question: 'Ich habe mein Passwort vergessen. Was nun?',
    answer:
      'Gib im Anmeldeformular deine E-Mail-Adresse ein und klicke auf «Passwort vergessen?». Du erhältst dann eine E-Mail mit einem Link zum Zurücksetzen.',
  },
  {
    question: 'Wie ändere ich meinen Namen oder mein Profilbild?',
    answer:
      'Unter «Profil» > «Profil bearbeiten» kannst du Name, Profilbild und Passwort ändern.',
  },
  {
    question: 'Kann ich mein Konto löschen?',
    answer:
      'Ja, unter «Profil bearbeiten» im Bereich «Konto». Zur Bestätigung musst du dein Passwort eingeben. Danach kannst du deine Favoriten und Notizen nicht mehr aufrufen. Deine Rezepte werden nicht automatisch mitgelöscht: Sie bleiben für andere sichtbar, aber ohne deinen Namen. Möchtest du das nicht, lösche zuerst deine Rezepte und erst danach dein Konto.',
  },
];

export function HelpPage() {
  return (
    <>
      <title>Hilfe & Support | mahlzeit</title>

      <BackLink fallback="/profil">Zurück</BackLink>

      <h1>Hilfe & Support</h1>

      {FAQ.map((item) => (
        <Accordion
          key={item.question}
          title={item.question}
          content={item.answer}
        />
      ))}
    </>
  );
}
