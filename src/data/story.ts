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
  // World 2: VitaBean Plantation (story agent writes the full dialogue)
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
        text: 'This espresso is... DECAF?! Who did this?!',
      },
    ],
    w2preboss: [
      {
        speaker: 'DR. KROSS (VITABEAN CEO)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'You will never take the last real bean, Dave!',
      },
    ],
    w2postboss: [
      {
        speaker: 'DAVE (ACCOUNTING)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Finally. Real coffee.',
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
        text: 'Dieser Espresso ist... ENTKOFFEINIERT?! Wer war das?!',
      },
    ],
    w2preboss: [
      {
        speaker: 'DR. KROSS (VITABEAN-CHEFIN)',
        portrait: 'portrait-kross',
        side: 'right',
        text: 'Die letzte echte Bohne bekommst du nie, Dave!',
      },
    ],
    w2postboss: [
      {
        speaker: 'DAVE (BUCHHALTUNG)',
        portrait: 'portrait-dave',
        side: 'left',
        text: 'Endlich. Echter Kaffee.',
      },
    ],
  },
};

export function getStory(lang: Lang, mode: CutsceneMode): DialogueLine[] {
  return STORIES[lang][mode];
}
