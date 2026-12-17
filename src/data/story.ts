import { Lang } from '../i18n/translations';

export interface DialogueLine {
  speaker: string;
  portrait: 'portrait-dave' | 'portrait-margaret' | 'portrait-kross' | 'portrait-rosa';
  side: 'left' | 'right';
  text: string;
}

export type CutsceneMode =
  | 'intro'
  | 'preboss'
  | 'postboss'
  // World 2: VitaBean Plantation
  | 'w2intro'
  | 'w2preboss'
  | 'w2postboss';

/** Which world a cutscene belongs to (drives backdrop + preview sprites in CutsceneScene). */
export function cutsceneWorld(mode: CutsceneMode): 1 | 2 {
  return mode.startsWith('w2') ? 2 : 1;
}

const STORIES: Record<Lang, Record<CutsceneMode, DialogueLine[]>> = {
  en: {
    intro: [
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Monday, 8:12 AM. My coffee maker exploded, and zombies are tearing the city apart.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'HR just texted: "Apocalypse is NOT valid PTO. 9 AM standup is mandatory."',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Alright. Loaded my Heavy Staple-Cannon. Five bloody blocks to the espresso bar — no mercy.',
      },
    ],
    preboss: [
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'DAVE!! Your lawn was 0.4 INCHES too tall! So I merged the HOA with MegaCorp into THIS!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Is that a jet-powered chainsaw mower with a death-laser... on the corporate helipad?!',
      },
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'TIME TO SHRED THE PAYROLL AND EAT YOUR BRAAAINS!!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'I still haven\'t had coffee, Margaret. Shoot the barrels. Wreck the mech.',
      },
    ],
    postboss: [
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'NOOO! My 40-ton Chainsaw Harvester! I am filing... an apocalyptic... complaint!!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Consider my HOA dues paid in blood and staples. Now excuse me — I smell double espresso.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Wait... it\'s 9:01 AM. Oh well. The boss is literally in pieces.',
      },
    ],
    w2intro: [
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'At last — one sip of espresso... wait. This is DECAF. Who serves DECAF during an apocalypse?!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'The cup says "VitaBean Corp. — Project Eternal Bean". Cute slogan. My lawyer will hear about this.',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Dave, this is Rosa from the resistance. Put the cup down — VitaBean brewed that poison.',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Their caffeine-mutagen started the outbreak. Now they are mutating the last real coffee down south.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'So the zombie apocalypse is a marketing campaign? Classic Q4 thinking.',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Their plantation is a fortress of spores and slime. I will guide you by radio. Take Margaret\'s chopper.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Stealing my HOA president\'s helicopter. Petty theft is finally on my side.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'VitaBean Plantation, here I come. Give me back my caffeine — or I take everyone\'s heads.',
      },
    ],
    w2preboss: [
      {
        speaker: 'DR. KROSS (VITABEAN CEO)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Dave. You trashed my plantation, my roastery and my lab. Do you have any idea what that costs?',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'You turned people into zombie sludge and my espresso into decaf. Send the invoice to my HOA.',
      },
      {
        speaker: 'DR. KROSS (VITABEAN CEO)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'No matter. Behold the MOTHER PLANT — the last real coffee on Earth, mutated into a god.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'That is not a plant. That is a salad with anger issues and a god complex.',
      },
      {
        speaker: 'DR. KROSS (VITABEAN CEO)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Project Eternal Bean is complete! I will fuse with it and become... the VITABEAN HYDRA!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'You are merging with a houseplant. I have seen worse mergers. You are still fired.',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Alright, Hydra. Twelve years of accounting, one last bean. Let\'s close the books.',
      },
    ],
    w2postboss: [
      {
        speaker: 'DR. KROSS (VITABEAN CEO)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Noooo! My... quarterly... projections... Tell my shareholders... I loved... their money...',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'That\'s it, Dave! The Hydra is compost! You just saved the last real bean on Earth!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Good. I\'ll take it to go. Venti. Actually — make it a lifetime supply.',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'The whole resistance is coming. We\'re brewing a pot big enough for the entire city!',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Wait. This bean... it\'s REAL coffee. Smells like a Monday that finally goes my way.',
      },
      {
        speaker: 'ROSA (RADIO)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'First cup of freedom, Dave. So what\'s your plan now?',
      },
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Plan? I\'m filing the greatest expense report in human history. Then I\'m having a second cup.',
      },
    ],
  },
  de: {
    intro: [
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Montag, 08:12 Uhr. Meine Kaffeemaschine ist explodiert und draußen zerfleischen Zombies die Stadt.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Personalabteilung schreibt: „Apokalypse ist KEIN Urlaubsgrund. 9-Uhr-Meeting bleibt bestehen.“',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Na schön. Schwerer Tacker-Blaster ist geladen. Fünf blutige Blocks bis zum Kaffee — keine Gnade.',
      },
    ],
    preboss: [
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'DAVE!! Dein Rasen war 1 ZENTIMETER zu hoch! Also habe ich den Vorstand in DIESES MONSTER umgebaut!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Ist das ein Jet-Kettensägen-Mäher mit Todeslaser... auf dem Firmen-Landeplatz?!',
      },
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'ZEIT FÜR DIE FRISTLOSE KÜNDIGUNG! HER MIT DEINEM GEHIIIRN!!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Ich hatte immer noch keinen Kaffee, Margaret. Sprengfässer nutzen. Mech zerlegen.',
      },
    ],
    postboss: [
      {
        speaker: 'MARGARET (DOOM-MECH)',
        portrait: 'portrait-margaret',
        side: 'right',
        text: 'NEEEIN! Mein 40-Tonnen-Kettensägen-Mäher! Das gibt eine... apokalyptische... Abmahnung!!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Hausgeld in Blut und Tackernadeln bezahlt. Und jetzt her mit dem doppelten Espresso.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Moment... 09:01 Uhr. Egal. Der Chef liegt sowieso in Einzelteilen auf dem Dach.',
      },
    ],
    w2intro: [
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Endlich. Ein Schluck Espresso... Moment. Das ist ENTKOFFEINIERT. Wer serviert in der Apokalypse ENTKOFFEINIERTEN?!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Auf der Tasse steht „VitaBean Corp. — Projekt Ewige Bohne“. Süßer Slogan. Meine Anwältin wird sich freuen.',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Dave, hier ist Rosa vom Widerstand. Stell die Tasse weg — VitaBean hat das Zeug gebraut.',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Ihr Koffein-Mutagen hat die Seuche ausgelöst. Und jetzt züchten sie im Süden die letzte echte Bohne.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Die Zombie-Apokalypse ist also eine Marketingkampagne? Typisches Quartalsdenken.',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Ihre Plantage ist eine Festung aus Sporen und Schleim. Ich leite dich per Funk. Nimm Margarets Helikopter.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Ich klaue der Hausverwaltung ihren Helikopter. Kleinkriminalität ist endlich auf meiner Seite.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'VitaBean-Plantage, ich komme. Gebt mir mein Koffein zurück — oder ich nehme mir eure Köpfe.',
      },
    ],
    w2preboss: [
      {
        speaker: 'DR. KROSS (VITABEAN-CHEFIN)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Dave. Du hast meine Plantage, meine Rösterei und mein Labor zerlegt. Weißt du, was das kostet?',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Du machst aus Menschen Zombie-Schlick und aus meinem Espresso Wasser. Schick die Rechnung an die Hausverwaltung.',
      },
      {
        speaker: 'DR. KROSS (VITABEAN-CHEFIN)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Egal. Sieh dir die MUTTERPFLANZE an — der letzte echte Kaffee der Welt, zu einem Gott mutiert.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Das ist keine Pflanze. Das ist ein Salat mit Wutproblemen und Gottkomplex.',
      },
      {
        speaker: 'DR. KROSS (VITABEAN-CHEFIN)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Projekt Ewige Bohne ist vollendet! Ich verschmelze mit ihr und werde zur... VITABEAN-HYDRA!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Du fusionierst mit einer Topfpflanze. Ich habe schlechtere Übernahmen gesehen. Du bist trotzdem gefeuert.',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Also, Hydra. Zwölf Jahre Buchhaltung, eine letzte Bohne. Zeit, die Akte zu schließen.',
      },
    ],
    w2postboss: [
      {
        speaker: 'DR. KROSS (VITABEAN-CHEFIN)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Neeein! Meine... Quartalszahlen... Sagt meinen Aktionären... ich habe... ihr Geld... geliebt...',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Das war\'s, Dave! Die Hydra ist Kompost! Du hast die letzte echte Bohne der Welt gerettet!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Gut. Dann nehme ich sie mit. Groß. Nein — macht einen Jahresvorrat daraus.',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Der ganze Widerstand kommt. Wir kochen eine Kanne für die ganze Stadt!',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Moment. Diese Bohne... ist ECHTER Kaffee. Riecht nach einem Montag, der endlich mal gut ausgeht.',
      },
      {
        speaker: 'ROSA (FUNK)',
        portrait: 'portrait-rosa',
        side: 'right',
        text: 'Der erste Kaffee der Freiheit, Dave. Und wie geht es jetzt weiter?',
      },
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Wie es weitergeht? Ich reiche die beste Spesenabrechnung der Geschichte ein. Und dann: zweite Tasse.',
      },
    ],
  },
};

export function getStory(lang: Lang, mode: CutsceneMode): DialogueLine[] {
  return STORIES[lang][mode];
}
