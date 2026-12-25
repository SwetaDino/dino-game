import { BOSS, DINOS, ISLAND } from './config';
import { usingRemote, usingWii } from './inputMode';
import type { DinoId } from './state';

// Everything the game says, in every language

export type Language = 'de' | 'ru';

const LANGUAGE_KEY = 'sweta-dino-language';

type DinoTexts = Record<DinoId, { name: string; ability: string }>;

const germanDinos: DinoTexts = {
  microraptor: { name: 'Microraptor', ability: 'Sturzflug' },
  velociraptor: { name: 'Velociraptor', ability: 'Blitzbisse' },
  deinonychus: { name: 'Deinonychus', ability: 'Sichelkralle' },
  babyGiganotosaurus: { name: 'Baby Giganotosaurus', ability: 'Wutanfall' },
  spinosaurus: { name: 'Spinosaurus', ability: 'Riesenwelle' },
  giganotosaurus: { name: 'Giganotosaurus', ability: 'Erdbeben' },
  tyrannosaurus: { name: 'Tyrannosaurus Rex', ability: 'Gebrüll' },
};

const russianDinos: DinoTexts = {
  microraptor: { name: 'Микрораптор', ability: 'Пике' },
  velociraptor: { name: 'Велоцираптор', ability: 'Укусы-молнии' },
  deinonychus: { name: 'Дейноних', ability: 'Коготь-серп' },
  babyGiganotosaurus: { name: 'Малыш гиганотозавр', ability: 'Приступ злости' },
  spinosaurus: { name: 'Спинозавр', ability: 'Огромная волна' },
  giganotosaurus: { name: 'Гиганотозавр', ability: 'Землетрясение' },
  tyrannosaurus: { name: 'Тираннозавр Рекс', ability: 'Рёв' },
};

const withArticle = (id: DinoId): string => `${id === 'babyGiganotosaurus' ? 'Das' : 'Der'} ${germanDinos[id].name}`;
const missingGerman = (missing: number): string => `Dir ${missing === 1 ? 'fehlt' : 'fehlen'} noch ${missing}`;

// Russian has three forms: 1 сосиска, 2 сосиски, 5 сосисок
function count(n: number, one: string, few: string, many: string): string {
  const [last, lastTwo] = [n % 10, n % 100];
  if (last === 1 && lastTwo !== 11) return `${n} ${one}`;
  return `${n} ${last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many}`;
}
const sausages = (n: number): string => count(n, 'сосиска', 'сосиски', 'сосисок');
// "wants 1 сосиску", the other forms stay the same
const sausagesWanted = (n: number): string => count(n, 'сосиску', 'сосиски', 'сосисок');

const de = {
  dinos: germanDinos,
  pageTitle: 'Dinos gegen böse Würstchen',
  turnDevice: 'Bitte dreh dein Gerät quer!',
  // Title
  title: ['DINOS', 'gegen böse Würstchen'],
  tapToStart: 'Tippe zum Starten!',
  play: 'Spielen',
  story: 'Geschichte',
  controls: 'Steuerung',
  credits: 'Idee und Zeichnungen:',
  startOver: 'Neu anfangen',
  startOverQuestion: (n: number) => `Wirklich von vorne anfangen?\nDeine ${n} Würstchen und alle Dinos sind dann weg!`,
  keep: 'Nein, behalten',
  wipe: 'Ja, alles löschen',
  // Story
  next: 'Weiter',
  skip: 'Überspringen',
  storyNight: 'Es ist Nacht auf der Dino-Insel. In den Nestern schlafen die Dino-Eier.',
  storyKing: 'Da schleicht der böse Wurstkönig heran. Er klaut die Eier aus allen Nestern!',
  storyEgg: 'Er versteckt sie bei seinen Bossen. Aber ein Ei rollt heimlich davon!',
  storyYou: 'Das bist du! Finde Dino-Freunde und hol die Eier zurück!',
  // Controls
  howToWalk: (keys: boolean) => `Laufen: Halte den Finger dorthin, wo du hinwillst.${keys ? ' Die Pfeiltasten gehen auch.' : ''} Der gelbe Pfeil hilft beim Suchen!`,
  howToFight: 'Kämpfen: Tippe kurz auf ein Würstchen! Unten wählst du Axt oder Dino, jeder Dino kämpft anders. Nach 8 Treffern leuchtet der Stern: Superkraft!',
  howToTame: 'Zähmen: Geh zu einem wilden Dino, nimm unten die Würstchen und füttere ihn! Beeren geben neue Energie.',
  letsGo: 'Los geht’s!',
  // Fight
  laugh: 'HAHAHA!',
  tooFar: 'Zu weit weg!',
  shieldHolds: 'Pling!',
  shieldBreaks: 'Knack!',
  shield: (hits: number) => `Brötchen-Schild: ${hits}`,
  bossGuards: `Der Hotdog-Ritter! Besiege ihn und gewinne ${BOSS.reward} Würstchen!`,
  gangAppears: `Eine Würstchen-Bande! Besiege alle ${ISLAND.gangSize}!`,
  whoFights: (id: DinoId) => `Wer kämpft? Tippe unten auf die Axt oder auf ${germanDinos[id].name}!`,
  tapSausages: 'Tippe auf die bösen Würstchen!',
  xxlComes: 'Achtung! Ein XXL-Würstchen!',
  takeAxe: 'Nimm zuerst die Axt!',
  shielded: (withDino: boolean) => `Er ist im Brötchen! ${withDino ? 'Nimm die Superkraft!' : 'Hau drauf!'}`,
  abilityLoads: (hits: number) => `Superkraft lädt: noch ${hits} Treffer!`,
  rage: 'Alle zittern! Doppelter Schaden!',
  enoughSausages: (cost: number) => `${cost} Würstchen! In den Levels warten hungrige Dinos!`,
  xxlBeaten: (n: number) => `XXL-Würstchen besiegt! +${n} Würstchen!`,
  gangBeaten: 'Die ganze Bande ist besiegt!',
  directions: { ahead: 'Geradeaus', left: 'Nach links', right: 'Nach rechts', back: 'Umdrehen' },
  eggRescued: 'Du hast ein Dino-Ei gerettet! Ab ins Nest!',
  bossBeaten: (heart: boolean) => `Der Hotdog-Ritter ist besiegt! +${BOSS.reward} Würstchen${heart ? ' und ein Energie-Herz für die Levels' : ''}!`,
  // Jungle and island
  bossNotYet: `Zähme zuerst ${BOSS.dinosNeeded} Dinos in den Levels, dann kommt der Boss!`,
  comesAlong: (id: DinoId) => `${germanDinos[id].name} kommt mit! Schaden: ${DINOS[id].damage}`,
  eggMoves: 'Im Ei bewegt sich etwas …',
  newFriend: (id: DinoId) => `${withArticle(id)} ist jetzt dein Freund und kämpft mit!`,
  nestEmpty: 'Dein Nest ist leer. Such dir in den Levels einen Dino-Freund!',
  castleClosed: `Das Schloss vom Hotdog-Ritter! Zähme zuerst ${BOSS.dinosNeeded} Dinos in den Levels.`,
  findSausages: 'Tippe, wohin du laufen willst. Finde die bösen Würstchen!',
  menuHint: 'Menü: Pfeile wählen, OK drückt, Zurück schließt.',
  // Jungle levels
  backToAdventure: 'Zurück zum Abenteuer',
  quest: {
    mapTitle: 'Weltkarte',
    miniGames: 'Minispiele',
    sausagesFor: 'Mit Würstchen zähmst du Dinos!',
    places: ['Dino-Dschungel', 'Oh-là-là-Wald', 'Olé-Olé-Strand', 'Krümel-Pharao', 'Sauna-Winter', 'Ketchup-Vulkan', 'Disco-Dschungel', 'Wurstschloss', 'Ninja-Garten', 'Pfannkuchen-Reich', 'Wurstenhausen', 'Bella Nudelia', 'Kopfüber-Land'],
    level: (n: number) => `Level ${n}`,
    notYet: 'Zu weit weg! Schaff zuerst ein Land direkt daneben!',
    wayFrom: (places: string) => `Hierher führt ein Ausgang aus: ${places}`,
    castleShut: (eggs: number) => `Der Wurstkönig macht erst auf, wenn ${eggs} Eier im Nest liegen!`,
    bossWord: 'BOSS',
    signpost: 'Hier siehst du, wohin es weitergeht. Aber erst den Boss besiegen und das Ei holen!',
    eggFirst: 'Ein Ausgang! Aber erst das Ei holen!',
    secretExit: 'Ein Geheimausgang! Wohin der wohl führt? Hol erst das Ei!',
    chooseExit: 'Such dir einen Ausgang aus! Jeder führt in ein Nachbarland.',
    goingTo: (place: string) => `Los geht’s! Nächster Halt: ${place}!`,
    levelDone: 'Geschafft! Der Weg geht weiter!',
    score: (beaten: number, all: number, found: number, hidden: number) => `Würstchen: ${beaten} von ${all}     Schätze: ${found} von ${hidden}`,
    // What you look for in each level, and one of them
    things: [
      ['drei Knochen mit Schleife', 'Ein Knochen mit Schleife'], ['drei Stück Käse', 'Käse'], ['drei Muscheln', 'Eine Muschel'], ['drei Goldmünzen', 'Eine Goldmünze'],
      ['drei Eis am Stiel', 'Ein Eis'], ['drei Eimer Wasser', 'Ein Eimer Wasser'], ['drei Schallplatten', 'Eine Schallplatte'], ['drei goldene Schlüssel', 'Ein Schlüssel'],
      ['drei Reisbällchen', 'Ein Reisbällchen'], ['drei Samoware', 'Ein Samowar'], ['drei Brezeln', 'Eine Brezel'], ['drei Stück Pizza', 'Ein Stück Pizza'], ['drei Bumerangs', 'Ein Bumerang'],
    ],
    start: (things: string) => `Finde ${things}! Damit geht das rote Tor auf.`,
    goesOn: 'Weiter geht’s!',
    hungry: (id: DinoId, wants: number) => `${withArticle(id)} hat Hunger auf ${wants} Würstchen! Nimm unten die Würstchen und füttere ihn!`,
    feedNow: 'Jetzt einmal auf den Dino drücken!',
    stillHungry: (id: DinoId, wants: number) => `${withArticle(id)} will noch ${wants} Würstchen! Er merkt sich, was er schon hatte.`,
    superWords: { dive: 'AAAAAH!', tantrum: ['ICH', 'WILL', 'NICHT!'], wave: 'BLUBB!', space: 'Huhu!', quake: 'RUMMS!', roar: 'ROOAAAR!' },
    nobodyHungry: 'Hier hat niemand Hunger. Such einen wilden Dino!',
    doNotHit: 'Nicht hauen! Er hat Hunger. Nimm die Würstchen!',
    thief: 'Meins! Du kriegst mich nicht!',
    whereToLook: 'Eins liegt auf der Wiese, eins hat ein Würstchen mit Maske, eins ist unter einem Kreuz vergraben!',
    hintLook: 'Schau dich gut um, es fehlt noch was!',
    hintThief: 'Eins hat ein Würstchen mit Maske geklaut!',
    hintDig: 'Eins ist vergraben. Such die Kreuze am Boden!',
    allFound: 'Alles gefunden! Lauf zum roten Tor!',
    digHere: 'Hier ist etwas vergraben! Hau auf das Kreuz!',
    dugThing: 'Ausgebuddelt! Das hast du gesucht!',
    junk: { sock: 'Eine alte Socke! Iiih!', duck: 'Eine Quietscheente! Quak!' },
    arrowHelps: 'Der gelbe Pfeil hilft dir beim Suchen!',
    axe: 'Axt',
    attacks: { single: 'schneller Biss', arc: 'trifft alle nebeneinander', stomp: 'stampft, trifft alle ringsum', wave: 'Welle, trifft alle vor dir' },
    wants: (id: DinoId, cost: number, missing: number) => `${withArticle(id)} will ${cost} Würstchen. ${missingGerman(missing)}!`,
    redGate: (things: string, found: number) => `Zu! Hier wohnt der Boss. Finde erst ${things}. Du hast ${found} von 3.`,
    rock: 'Der Felsen hat Risse. Ein starker Dino kann ihn zerbrechen!',
    rockBreaks: 'Krach! Ein Geheimversteck!',
    treasure: (n: number) => `Ein Schatz! +${n} Würstchen!`,
    yum: 'Mampf! Energie!',
    pawHits: ['ZACK!', 'PATSCH!', 'KRATZ!', 'BATZ!'],
    boo: 'BUH!',
    slip: 'Hoppla! Meine Füße!',
    givesUp: ['Ich geb auf!', 'Na gut, geh durch!', 'Mir ist schwindelig!', 'Ich muss nach Hause!', 'Du hast gewonnen!'],
    burp: 'RÜÜÜLPS! Oh, Entschuldigung!',
    hatLost: 'Mein Hut!!!',
    santaGift: (n: number) => `Weihnachtsmann: „Ho, ho, ho! Volle Energie und ${n} Würstchen für dich!“`,
    santaJokes: ['Weihnachtsmann: „Mein Schlitten steht im Halteverbot. Bin gleich weg!“', 'Weihnachtsmann: „Rudolf ist in der Sauna. Jetzt ist alles an ihm rot.“', 'Weihnachtsmann: „Einen Dino hat sich noch nie jemand gewünscht. Der passt durch keinen Kamin!“', 'Weihnachtsmann: „Wer hat meine Kekse gegessen? Oh. Das war ich.“'],
    wigLost: 'Meine Perücke!!!',
    pastaLost: 'Meine Pasta!!!',
    doctorWords: {
      boo: 'DR. WURST!',
      shouts: [
        'Ich bin eine Doktorwurst. Mit Doktortitel!',
        'Doktor der Wurstwissenschaften, bitte!',
        'Mund auf und A-a-a sagen!',
        'Der Nächste bitte!',
        'Vertrau mir, ich bin Doktorwurst!',
        'Diagnose: zu wenig Pfannkuchen!',
        'Geprüfte Qualität! Geprüft von mir!',
        'Ich verschreibe dir drei Pfannkuchen. Vor dem Essen, beim Essen und nach dem Essen!',
        'Hast du einen Termin? Der nächste ist in drei Jahren!',
        'Dein Puls ist normal. Für einen Dino!',
        'Zeig mal deine Zähne! Oh. Mach lieber wieder zu.',
        'Wo tut es weh? Bei mir überall, du haust ja!',
        'Meine Schrift kann keiner lesen. Ich auch nicht!',
        'Atmen! Nicht atmen! … Du darfst wieder atmen!',
        'Mein Doktortitel ist echt. Hab ich selbst gemalt!',
        'Ich bin Zipfelarzt!',
      ],
      teases: { tongue: ['Und jetzt du: A-a-a!', 'So sieht eine gesunde Zunge aus!'], silly: ['Das ist Krankengymnastik!', 'Tanzen auf Rezept!'], back: ['Jetzt kommt die Spritze! Ach nee, doch nicht!', 'Bitte hinten anstellen!'] },
      givesUp: ['Holt einen Arzt! Ach so, das bin ja ich!', 'Die Sprechstunde ist beendet!', 'Ich schreibe mich krank!', 'Ich brauche einen Pfannkuchen auf Rezept!'],
    },
    upsideDown: 'Jetzt steht alles kopf!',
    ninjaGone: 'PUFF!',
    ninjaBack: ['Hier bin ich!', 'Hinter dir! Äh, vor dir!', 'Ich bin ein Schatten!', 'Hihi, falsch geguckt!'],
    dollOpens: ['Überraschung! Innen bin noch eine!', 'Und noch eine! Ich bin die Kleinste!'],
    words: {
      picnic: { boo: 'OH LÀ LÀ!', shouts: ['Mein Baguette ist älter als du!', 'Bonjour! Und tschüss!', 'Hast du Käse dabei?', 'Ich bin kein Würstchen, ich bin Kunst!', 'Croissant oder Leben!'] },
      ice: { boo: 'HO HO BUH!', shouts: ['Mach die Tür zu, es zieht!', '100 Grad in der Sauna, ich bin gleich gar!', 'Ich bin ein Rentier. Ehrlich!', 'Warst du auch brav?', 'Wir Finnen reden nicht viel. Bäh!', 'Meine Zunge klebt am Eis feft!'] },
      beach: { boo: 'OLÉ!', shouts: ['Paella? Aber ohne mich!', 'Erst mal Siesta!', 'Die Garnele da kenne ich!', 'Hast du Sonnencreme? Ich brutzle schon!', 'Sand im Darm, wie doof!', 'Ich kann nicht schwimmen, nur ziehen!', 'Wo ist mein Handtuch?'] },
      desert: { boo: 'BUH-RAMIDE!', shouts: ['Ist das eine Fata Morgana oder ein Dino?', 'Ich bin 3000 Jahre haltbar!', 'Noch jemand Durst?', 'Kamele haben immer Vorfahrt!'] },
      volcano: { boo: 'HEISS!', shouts: ['Der Boden ist Soße!', 'Wer hat den Vulkan angelassen?', 'Ich schwitze Ketchup!', 'Feuerwehr! Ach so, das bin ja ich.'] },
      disco: { boo: 'WUMMS!', shouts: ['Stehst du auf der Gästeliste?', 'Ohne Tanz kein Durchgang!', 'Mein Bein hört nicht mehr auf!', 'Wer hat die Musik leiser gemacht?'] },
      castle: { boo: 'HALT!', shouts: ['Passwort? Es heißt „Senf“. Mist!', 'Der König schläft! Nein, ich auch!', 'Mein Helm ist eigentlich ein Kochtopf!', 'Heute kochen wir … ups, nicht uns!'] },
      japan: { boo: 'HI-JA!', shouts: ['Du siehst mich gar nicht!', 'Ninjas lachen nie! Hihi!', 'Hast du meine Stäbchen gesehen?', 'Ich bin kein Sushi!', 'Autsch, mein Rücken! Zu viel Karate!'] },
      russia: { boo: 'KUCKUCK!', shouts: ['Ohne Mütze wirst du krank!', 'Meine Mütze ist größer als ich!', 'Bären? Die wohnen nebenan!', 'Oma sagt, du bist zu dünn!', 'Tee? Mit Marmelade?'] },
      germany: { boo: 'MAHLZEIT!', shouts: ['Ordnung muss sein!', 'Hier ist Parken verboten!', 'Hast du das Pfand dabei?', 'Um 13 Uhr ist Mittagsruhe!', 'Erst mal lüften!', 'Das haben wir schon immer so gemacht!', 'Mit Pommes oder ohne?'] },
      italy: { boo: 'MAMMA MIA!', shouts: ['Ananas auf Pizza? Niemals!', 'O sole mi-i-i-o!', 'Die Spaghetti sind reif!', 'Bitte einsteigen, die Gondel wartet nicht!', 'Nudeln schneidet man nicht!', 'Ich rede mit den Händen. Oh, die sind kurz!'] },
      australia: { boo: 'HOPPLA!', shouts: ['Du stehst ja falsch herum!', 'Mir ist das Blut in den Zipfel gestiegen!', 'Psst, der Koala schläft! Seit Dienstag.', 'Mein Bumerang kommt gleich wieder. Glaube ich.', 'Ich surfe nur auf Soße!', 'Heute ist hier schon morgen!'] },
    },
    endMissing: 'Wurstkönig: „Schon gut! Hier ist mein Ei. Die anderen haben meine Bosse, schau auf die Karte!“',
    hatBack: 'Uff. Wieder schick!',
    mustDance: 'Mein Lieblingslied!!!',
    teases: {
      tongue: ['Bäh-bäh-bäh!', 'Bläääh!', 'Ätsch!'],
      silly: ['Na-na-na-na-na!', 'Tralala!', 'Wackelwurst!'],
      back: ['Fang mich doch!', 'Popowackeln!', 'Hihi!'],
    },
    shouts: ['Hast du einen Ausweis?', 'Ich bin vegan!', 'Erst Pfoten waschen!', 'Hier ist Einbahnstraße!', 'Du bist zu spät!', 'Senf dazu?', 'Meine Mama ist größer!', 'Sag das Zauberwort!', 'Ich hab Pause!'],
    signs: [
      'Auf dem Schild steht: „Achtung! Die Büsche gucken zurück.“',
      'Auf dem Schild steht: „Picknick fällt aus. Das Essen ist weggelaufen.“',
      'Auf dem Schild steht: „Siesta von 9 bis 18 Uhr. Danach Mittagsschlaf.“',
      'Auf dem Schild steht: „Nächster Kühlschrank: 3000 km.“',
      'Auf dem Schild steht: „Mindestens haltbar bis: immer.“',
      'Auf dem Schild steht: „Ausbruch nur dienstags. Heute ist Dienstag.“',
      'Auf dem Schild steht: „Tanzfläche! Hier geht es um die Wurst.“',
      'Auf dem Schild steht: „Klingel kaputt. Bitte laut BUH rufen.“',
      'Auf dem Schild steht: „Psst! Hier wohnen unsichtbare Ninjas. Bitte nicht draufsetzen.“',
      'Auf dem Schild steht: „Vorsicht, Oma! Niemand geht hier hungrig weg.“',
      'Auf dem Schild steht: „Dieses Schild ist Montag bis Freitag von 9 bis 12 Uhr lesbar.“',
      'Auf dem Schild steht: „Nudeln bitte nicht pflücken, sie sind noch nicht al dente.“',
      'Auf dem Schild steht: „Bitte festhalten! Hier ist unten oben.“',
    ],
    carryHome: 'Das Ei kommt nach Hause!',
    eggHome: (home: number, all: number) => (home === all ? 'Alle Eier sind wieder im Nest!' : `Eier im Nest: ${home} von ${all}`),
    eggsMissing: (home: number, all: number) => `Im Nest: ${home} von ${all} Eiern. ${home < all ? 'Hol auch die anderen zurück!' : 'Alle sind da!'}`,
    end: [
      'Wurstkönig: „Schon gut, schon gut! Ihr habt alle Eier wieder!“',
      '„Warum hast du sie geklaut?“, fragt dein Dino.',
      'Wurstkönig: „Weil bei Eiern alle an Frühstück denken … und dann an MICH!“',
      'Dein Dino: „Wir frühstücken doch nur Beeren.“  Wurstkönig: „Oh.“',
      'Und so gab es das erste Fest, bei dem niemand gegessen wurde. Ende!',
    ],
    dancer: 'Yo! Dieses Würstchen will nur tanzen!',
    inTheWay: 'Das Würstchen lässt dich nicht durch!',
    ownEyes: 'Du bist der Dino!',
    beside: 'Dein Dino läuft neben dir!',
    heartHelps: 'Dein Energie-Herz hilft! Volle Energie!',
    tired: 'Puh, müde! Such etwas zu essen!',
    eggGuarded: 'Der Boss bewacht das Ei!',
    bosses: {
      knight: { tease: 'Rostig? Selber rostig!', hello: 'Der Hotdog-Ritter: „Halt! Wer ohne Senf ist, kommt nicht durch!“', bye: '„Meine Rüstung ist nur Brötchen!“' },
      frenchdog: { tease: 'Bläh, mon ami!', hello: 'Der Frenchdog: „Oh là là! Du störst meine Mittagspause!“', bye: '„Sacrebleu! Mein Baguette ist krumm!“' },
      octopus: { tease: 'Sechs Beine, kein Problem!', hello: 'Käpt’n Oktowurst: „Ich habe sechs Beine und keins hat Lust zu gehen!“', bye: '„Jetzt habe ich einen Knoten drin!“' },
      mummy: { tease: 'Tanz der Mumie!', hello: 'Pharao Wurst-im-Schlafrock: „Wer weckt mich nach 3000 Jahren?“', bye: '„Noch fünf Minuten, bitte …“' },
      frost: { tease: 'Bibber-bibber-bäh!', hello: 'Makkara Wurstinen: „Ich k-k-komme gerade aus der S-s-sauna! Wer hat die T-t-tür offen gelassen?“', bye: '„Ich gehe zurück in die Sauna. Da ist es wenigstens still.“' },
      chili: { tease: 'Zu scharf für dich!', hello: 'Chili-Wurst: „Ich bin NICHT wütend! Ich gucke IMMER so!“', bye: '„Puh. Jetzt bin ich nur noch mild.“' },
      dj: { tease: 'Unz-unz-unz-unz!', hello: 'DJ Bockwurst: „Mein Lied hat nur einen Ton. Aber der ist LAUT!“', bye: '„Zugabe? Nein? Okay.“' },
      sumo: { tease: 'Mein Bauch hat gewonnen!', hello: 'Sumo-Wurst: „Ich habe heute 40 Schüsseln Reis gegessen. Oder waren es 50?“', bye: '„Jetzt brauche ich ein Nickerchen. Und Reis.“' },
      matryoshka: { tease: 'Wir sind zu dritt! Bäh!', hello: 'Matrjoschka Wurstowna: „Mich gibt es dreimal! Zieh dir lieber eine Mütze an!“', bye: '„Wer räumt uns jetzt wieder ineinander?“' },
      mayor: { tease: 'Bäh! Mit Stempel!', hello: 'Herr Oberwurst: „Halt! Haben Sie einen Termin? Und Formular W-U-R-S-T?“', bye: '„Das steht so nicht im Formular!“' },
      mama: { tease: 'Bäh! Und jetzt iss auf!', hello: 'Mamma Salami: „Du bist ja ganz dünn! Keiner geht, bevor der Teller leer ist!“', bye: '„Na gut. Aber nimm dir was zu essen mit!“' },
      kangaroo: { tease: 'Hopp, hopp, bäh!', hello: 'Känguwurst: „Ich boxe, er hüpft! Oder andersherum?“', bye: '„Mir ist schlecht vom Hüpfen. Zurück in den Beutel!“' },
      king: { tease: 'Königliches Bäh!', hello: 'Der Wurstkönig: „Meine Eier! Na gut, eure Eier. Aber jetzt meine!“', bye: '„Autsch! Nicht auf die Krone!“' },
    },
    bossBeaten: 'Der Boss ist besiegt! Hol dir das Ei!',
  },
  // The picture of the Wii Remote
  wiiButtons: {
    title: 'So spielst du mit der Wii-Fernbedienung. Halte sie senkrecht!',
    cross: 'Laufen und auswählen',
    a: 'Hauen, füttern, drücken',
    b: 'Superkraft (Taste hinten)',
    menu: '+  Menü',
    home: 'Haus: zurück',
    minus: '−  nächster Dino',
    swing: 'Schwingen:\nAxthieb!',
  },
};

const ru: typeof de = {
  dinos: russianDinos,
  pageTitle: 'Дино против злых сосисок',
  turnDevice: 'Поверни устройство боком!',
  title: ['ДИНО', 'против злых сосисок'],
  tapToStart: 'Нажми, чтобы начать!',
  play: 'Играть',
  story: 'История',
  controls: 'Управление',
  credits: 'Идея и рисунки:',
  startOver: 'Начать заново',
  startOverQuestion: (n) => `Точно начать с самого начала?\nВсе динозавры и сосиски (${n}) пропадут!`,
  keep: 'Нет, оставить',
  wipe: 'Да, стереть всё',
  next: 'Дальше',
  skip: 'Пропустить',
  storyNight: 'Ночь на острове динозавров. В гнёздах спят яйца.',
  storyKing: 'Но вот крадётся злой Король Сосисок. Он ворует яйца из всех гнёзд!',
  storyEgg: 'Он прячет их у своих боссов. Но одно яйцо тихонько укатилось!',
  storyYou: 'Это ты! Найди друзей-динозавров и верни яйца!',
  howToWalk: (keys) => `Ходьба: держи палец там, куда хочешь идти.${keys ? ' Можно и стрелками на клавиатуре.' : ''} Жёлтая стрелка помогает искать!`,
  howToFight: 'Бой: коротко нажми на сосиску! Внизу выбирай топор или динозавра, все дерутся по-разному. После 8 ударов загорится звезда: суперсила!',
  howToTame: 'Приручение: подойди к дикому динозавру, возьми внизу сосиски и покорми его! Ягоды возвращают энергию.',
  letsGo: 'Поехали!',
  laugh: 'ХА-ХА-ХА!',
  tooFar: 'Далеко!',
  shieldHolds: 'Дзынь!',
  shieldBreaks: 'Хрусь!',
  shield: (hits) => `Щит из булки: ${hits}`,
  bossGuards: `Хотдог-рыцарь! Победи его и получи ${sausagesWanted(BOSS.reward)}!`,
  gangAppears: `Банда сосисок! Победи всех, их ${ISLAND.gangSize}!`,
  whoFights: () => 'Кто дерётся? Выбери внизу топор или динозавра!',
  tapSausages: 'Нажимай на злые сосиски!',
  xxlComes: 'Осторожно! XXL-сосиска!',
  takeAxe: 'Сначала возьми топор!',
  shielded: (withDino) => `Он спрятался в булку! ${withDino ? 'Включи суперсилу!' : 'Бей по ней!'}`,
  abilityLoads: (hits) => `Суперсила заряжается: ещё ${count(hits, 'удар', 'удара', 'ударов')}!`,
  rage: 'Все дрожат! Двойной урон!',
  enoughSausages: (cost) => `Уже ${sausages(cost)}! На уровнях ждут голодные динозавры!`,
  xxlBeaten: (n) => `XXL-сосиска побеждена! +${sausages(n)}!`,
  gangBeaten: 'Вся банда побеждена!',
  directions: { ahead: 'Вперёд', left: 'Налево', right: 'Направо', back: 'Назад' },
  eggRescued: 'Яйцо спасено! Несём его в гнездо!',
  bossBeaten: (heart) => `Хотдог-рыцарь побеждён! +${sausages(BOSS.reward)}${heart ? ' и сердечко энергии для уровней' : ''}!`,
  bossNotYet: `Сначала приручи на уровнях динозавров, нужно ${BOSS.dinosNeeded}. Тогда придёт босс!`,
  comesAlong: (id) => `${russianDinos[id].name} идёт с тобой! Урон: ${DINOS[id].damage}`,
  eggMoves: 'В яйце кто-то шевелится…',
  newFriend: (id) => `${russianDinos[id].name} теперь твой друг и дерётся вместе с тобой!`,
  nestEmpty: 'Гнездо пустое. Найди на уровнях друга-динозавра!',
  castleClosed: `Замок Хотдог-рыцаря! Сначала приручи на уровнях динозавров, нужно ${BOSS.dinosNeeded}.`,
  findSausages: 'Нажми туда, куда хочешь идти. Найди злые сосиски!',
  menuHint: 'Меню: стрелки выбирают, OK нажимает, «Назад» закрывает.',
  backToAdventure: 'Назад к приключению',
  quest: {
    mapTitle: 'Карта мира',
    miniGames: 'Мини-игры',
    sausagesFor: 'Сосисками можно приручать динозавров!',
    places: ['Дино-джунгли', 'Лес О-ля-ля', 'Пляж Оле-Оле', 'Крошки Фараошки', 'Финская зима', 'Вулкан Кетчуп', 'Диско-джунгли', 'Замок Короля', 'Сад Ниндзя', 'Блинное царство', 'Город Колбасбург', 'Макаронный рай', 'Вверх тормашками'],
    level: (n) => `Уровень ${n}`,
    notYet: 'Слишком далеко! Сначала пройди страну по соседству!',
    wayFrom: (places) => `Выход сюда ищи здесь: ${places}`,
    castleShut: (eggs) => `Король откроет замок, когда в гнезде будет яиц: ${eggs}!`,
    bossWord: 'БОСС',
    signpost: 'Тут видно, куда можно пойти дальше. Но сначала победи босса и забери яйцо!',
    eggFirst: 'Это выход! Но сначала забери яйцо!',
    secretExit: 'Тайный выход! Куда же он ведёт? Сначала забери яйцо!',
    chooseExit: 'Выбирай выход! Они ведут в соседние страны.',
    goingTo: (place) => `Поехали! Следующая остановка: ${place}!`,
    levelDone: 'Готово! Дорога открыта дальше!',
    score: (beaten, all, found, hidden) => `Сосиски: ${beaten} из ${all}     Клады: ${found} из ${hidden}`,
    things: [
      ['три косточки с бантиком', 'Косточка с бантиком'], ['три куска сыра', 'Сыр'], ['три ракушки', 'Ракушка'], ['три золотые монеты', 'Золотая монета'],
      ['три эскимо', 'Эскимо'], ['три ведра воды', 'Ведро воды'], ['три пластинки', 'Пластинка'], ['три золотых ключа', 'Золотой ключ'],
      ['три рисовых колобка', 'Рисовый колобок'], ['три самовара', 'Самовар'], ['три кренделя', 'Крендель'], ['три куска пиццы', 'Кусок пиццы'], ['три бумеранга', 'Бумеранг'],
    ],
    start: (things) => `Найди ${things}! Тогда откроются красные ворота.`,
    goesOn: 'Продолжаем!',
    hungry: (id, wants) => `${russianDinos[id].name} хочет ${sausagesWanted(wants)}! Возьми внизу сосиски и корми!`,
    feedNow: 'Теперь один раз нажми на динозавра!',
    stillHungry: (id, wants) => `${russianDinos[id].name} хочет ещё ${sausagesWanted(wants)}! Съеденное не пропадёт.`,
    superWords: { dive: 'А-А-А-А!', tantrum: ['НЕ!', 'ХО!', 'ЧУ!'], wave: 'БУЛЬ!', space: 'Приветик!', quake: 'БА-БАХ!', roar: 'РРРААААР!' },
    nobodyHungry: 'Тут никто не голодный. Найди дикого динозавра!',
    doNotHit: 'Не бей! Он просто голодный. Возьми сосиски!',
    thief: 'Моё! Не догонишь!',
    whereToLook: 'Одна вещь лежит на поляне, одна у сосиски в маске, одна закопана под крестиком!',
    hintLook: 'Посмотри вокруг, ещё не всё нашлось!',
    hintThief: 'Одну вещь утащила сосиска в маске!',
    hintDig: 'Одна вещь закопана. Ищи крестики на земле!',
    allFound: 'Всё нашлось! Беги к красным воротам!',
    digHere: 'Тут что-то закопано! Бей по крестику!',
    dugThing: 'Откопали! Это то, что нужно!',
    junk: { sock: 'Старый носок! Фу-у-у!', duck: 'Резиновая уточка! Кря!' },
    arrowHelps: 'Жёлтая стрелка поможет искать!',
    axe: 'Топор',
    attacks: { single: 'быстрый укус', arc: 'бьёт всех, кто рядом', stomp: 'топает и бьёт всех вокруг', wave: 'волна по всем впереди' },
    wants: (id, cost, missing) => `${russianDinos[id].name} хочет ${sausagesWanted(cost)}. Не хватает ещё ${missing}!`,
    redGate: (things, found) => `Закрыто! Тут живёт босс. Сначала найди ${things}. Есть ${found} из 3.`,
    rock: 'Скала треснула. Её разобьёт сильный динозавр!',
    rockBreaks: 'Бабах! Тайник!',
    treasure: (n) => `Клад! +${sausages(n)}!`,
    yum: 'Ням-ням! Энергия!',
    pawHits: ['ЦАП!', 'БАЦ!', 'ШЛЁП!', 'ЦАРАП!'],
    boo: 'БУ!',
    slip: 'Ой! Мои ноги!',
    givesUp: ['Сдаюсь!', 'Ладно, проходи!', 'Голова кружится!', 'Мне пора домой!', 'Твоя взяла!'],
    burp: 'БЭЭЭРП! Ой, извините!',
    hatLost: 'Моя шапка!!!',
    santaGift: (n: number) => `Санта: «Хо-хо-хо! Вот тебе полная энергия и сосиски: ${n} штук!»`,
    santaJokes: ['Санта: «Я сани не там припарковал. Сейчас уеду!»', 'Санта: «Рудольф в сауне. Теперь у него красный не только нос».', 'Санта: «Динозавра под ёлку ещё никто не просил. Он в трубу не пролезает!»', 'Санта: «Кто съел моё печенье? Ой. Это я».'],
    wigLost: 'Мой парик!!!',
    pastaLost: 'Моя паста!!!',
    doctorWords: {
      boo: 'Я ДОКТОРСКАЯ!',
      shouts: [
        'Я не простая сосиска, я докторская!',
        'Доктор колбасных наук, между прочим!',
        'Откройте рот, скажите А-а-а!',
        'Следующий!',
        'Доверься мне, я докторская!',
        'Диагноз: нехватка блинов!',
        'Я сделана строго по ГОСТу!',
        'Шутки тоже по ГОСТу. Смеяться три секунды!',
        'Выписываю три блина: до еды, во время еды и после еды!',
        'А вы записаны? Ближайшая запись через три года!',
        'Пульс нормальный. Для динозавра!',
        'Покажи зубы! Ой. Закрой обратно.',
        'Где болит? У меня везде, ты же дерёшься!',
        'Мой почерк никто не понимает. Даже я!',
        'Дышите! Не дышите! …Ой, забыла. Дышите!',
        'Диплом настоящий! Сама рисовала!',
        'Кто последний к доктору? Ты за бабушкой!',
        'Без шапки? Сейчас всё бабушке расскажу!',
      ],
      teases: { tongue: ['А теперь ты: А-а-а!', 'Вот как выглядит здоровый язык!'], silly: ['Это лечебная физкультура!', 'Танцы по рецепту!'], back: ['Сейчас будет укол! Шучу!', 'В очередь, в очередь!'] },
      givesUp: ['Позовите доктора! Ой, это же я!', 'Приём окончен!', 'Ухожу на больничный!', 'Мне срочно нужен блин по рецепту!'],
    },
    upsideDown: 'Теперь всё вверх ногами!',
    ninjaGone: 'ПУФ!',
    ninjaBack: ['А я тут!', 'Я сзади! Ой, спереди!', 'Я просто тень!', 'Хи-хи, не туда смотришь!'],
    dollOpens: ['Сюрприз! Внутри ещё одна я!', 'И ещё одна! Я самая маленькая!'],
    words: {
      picnic: { boo: 'О-ЛЯ-ЛЯ!', shouts: ['Мой багет старше тебя!', 'Бонжур! И до свидания!', 'А сыр у тебя есть?', 'Я не сосиска, я искусство!', 'Круассан или жизнь!'] },
      ice: { boo: 'ХО-ХО-БУ!', shouts: ['Дверь закрой, дует!', 'В сауне сто градусов, я почти сварилась!', 'Я олень. Честное слово!', 'А ты хорошо себя вёл?', 'Мы, финны, молчаливые. Бе-е-е!', 'Яжык прилип к льдине!'] },
      beach: { boo: 'ОЛЕ!', shouts: ['Паэлья? Только без меня!', 'Сначала сиеста!', 'С этой креветкой я знаком!', 'Есть крем от солнца? Я уже поджарилась!', 'Песок попал в сосиску!', 'Я не плаваю, я варюсь!', 'Где моё полотенце?'] },
      desert: { boo: 'БУ-РАМИДА!', shouts: ['Это мираж или динозавр?', 'Срок годности — 3000 лет!', 'Кто-нибудь хочет пить?', 'Верблюдам надо уступать дорогу!'] },
      volcano: { boo: 'ГОРЯЧО!', shouts: ['Пол — это соус!', 'Кто забыл выключить вулкан?', 'Я потею кетчупом!', 'Вызовите пожарных! Ой, это же я.'] },
      disco: { boo: 'БУМЦ!', shouts: ['Ты есть в списке гостей?', 'Без танца не пропущу!', 'Нога сама танцует, спасите!', 'Кто сделал музыку тише?'] },
      castle: { boo: 'СТОЙ!', shouts: ['Пароль? Пароль «горчица». Ой!', 'Король спит! И я тоже!', 'Вообще-то мой шлем — кастрюля!', 'Сегодня варим… ой, только не нас!'] },
      japan: { boo: 'КИ-Я-Я!', shouts: ['Ты меня не видишь!', 'Ниндзя не смеются! Хи-хи!', 'Ты не видел мои палочки?', 'Я не суши!', 'Ой, спина! Перетренировалась!'] },
      russia: { boo: 'КУ-КУ!', shouts: ['Без шапки простудишься!', 'Моя шапка больше меня!', 'Медведи? Они живут по соседству!', 'Бабушка сказала, ты худенький!', 'Чай будешь? С вареньем?', 'Посидим на дорожку?'] },
      germany: { boo: 'МАЛЬЦАЙТ!', shouts: ['Порядок должен быть!', 'Здесь парковаться нельзя!', 'Ты бутылки сдал?', 'С часу до трёх тихий час!', 'Сначала надо проветрить!', 'Мы всегда так делали!', 'С картошкой или без?'] },
      italy: { boo: 'МАММА МИЯ!', shouts: ['Ананас на пицце? Никогда!', 'О соле ми-и-и-о!', 'Спагетти уже созрели!', 'Садитесь, гондола ждать не будет!', 'Макароны ножом не режут!', 'Я говорю руками. Ой, они короткие!'] },
      australia: { boo: 'ОП-ЛЯ!', shouts: ['Это ты вверх ногами, а не я!', 'Держись крепче, а то упадёшь в небо!', 'Тише, коала спит! Со вторника.', 'Мой бумеранг сейчас вернётся. Наверное.', 'Я катаюсь только на соусе!', 'У нас тут уже завтра!'] },
    },
    endMissing: 'Король Сосисок: «Ладно! Вот моё яйцо. А остальные у моих боссов, смотри на карте!»',
    hatBack: 'Уф. Снова красавчик!',
    mustDance: 'Моя любимая песня!!!',
    teases: {
      tongue: ['Бе-бе-бе!', 'Бэээ!', 'Бе-е-е, не достанешь!'],
      silly: ['Ля-ля-ля-ля-ля!', 'Тыц-тыц-тыц!', 'Танец сосиски!'],
      back: ['А ну-ка догони!', 'Попа-танец!', 'Хи-хи!'],
    },
    shouts: ['А пропуск есть?', 'Я вообще-то веган!', 'Сначала помой лапы!', 'Тут одностороннее движение!', 'Ты опоздал!', 'Кетчуп или горчица?', 'Моя мама больше!', 'Скажи волшебное слово!', 'У меня перерыв!'],
    signs: [
      'На табличке: «Осторожно! Кусты смотрят на вас».',
      'На табличке: «Пикник отменён. Еда сбежала».',
      'На табличке: «Сиеста с 9 до 18. Потом тихий час».',
      'На табличке: «До ближайшего холодильника 3000 км».',
      'На табличке: «Срок годности: вечность».',
      'На табличке: «Извержения только по вторникам. Сегодня вторник».',
      'На табличке: «Танцпол! Колбаситься разрешено».',
      'На табличке: «Звонок сломан. Громко кричите БУ!»',
      'На табличке: «Тс-с! Тут живут невидимые ниндзя. Просьба на них не садиться».',
      'На табличке: «Осторожно, бабушка! Голодным отсюда не уходил никто».',
      'На табличке: «Эту табличку можно читать с понедельника по пятницу, с 9 до 12».',
      'На табличке: «Макароны с деревьев не рвать, они ещё не доварились».',
      'На табличке: «Держитесь крепче! Тут низ сверху».',
    ],
    carryHome: 'Несём яйцо домой!',
    eggHome: (home, all) => (home === all ? 'Все яйца снова в гнезде!' : `Яиц в гнезде: ${home} из ${all}`),
    eggsMissing: (home, all) => `В гнезде яиц: ${home} из ${all}. ${home < all ? 'Верни и остальные!' : 'Все дома!'}`,
    end: [
      'Король Сосисок: «Ладно, ладно! Все яйца снова у вас!»',
      '«А зачем ты их украл?» — спрашивает динозавр.',
      'Король Сосисок: «Все видят яйца и думают про завтрак… а потом и про МЕНЯ!»',
      'Динозавр: «Так мы на завтрак едим только ягоды».  Король: «Ой».',
      'Так начался первый праздник, на котором никого не съели. Конец!',
    ],
    dancer: 'Йоу! Эта сосиска хочет только танцевать!',
    inTheWay: 'Сосиска не даёт пройти!',
    ownEyes: 'Теперь ты динозавр!',
    beside: 'Динозавр бежит рядом!',
    heartHelps: 'Сердечко помогло! Энергия снова полная!',
    tired: 'Уф, устал! Найди еду!',
    eggGuarded: 'Яйцо охраняет босс!',
    bosses: {
      knight: { tease: 'Сам ты булка!', hello: 'Хотдог-рыцарь: «Стой! Без горчицы вход запрещён!»', bye: '«Мои доспехи — просто булка!»' },
      frenchdog: { tease: 'Бе-бе, мон ами!', hello: 'Френчдог: «О-ля-ля! У меня обеденный перерыв!»', bye: '«Сакребле! Мой багет погнулся!»' },
      octopus: { tease: 'Шесть ног, а я танцую!', hello: 'Капитан Осьмисосиска: «У меня шесть ног, и всем лень идти!»', bye: '«Ой, я завязался узлом!»' },
      mummy: { tease: 'Танец мумии!', hello: 'Фараон Сосиска-в-тесте: «Кто разбудил меня через 3000 лет?»', bye: '«Ещё пять минуточек…»' },
      frost: { tease: 'Бр-бр-бе-е-е!', hello: 'Маккара Сосискинен: «Я т-т-только что из с-с-сауны! Кто оставил д-д-дверь открытой?»', bye: '«Пойду обратно в сауну. Там хотя бы тихо».' },
      chili: { tease: 'Тебе слишком остро!', hello: 'Чили-сосиска: «Я НЕ злюсь! У меня ВСЕГДА такое лицо!»', bye: '«Уф. Теперь я совсем не острая».' },
      dj: { tease: 'Унц-унц-унц-унц!', hello: 'Диджей Сарделька: «В моей песне одна нота. Зато ГРОМКАЯ!»', bye: '«На бис? Нет? Ну ладно».' },
      sumo: { tease: 'Мой живот победил!', hello: 'Сумо-сосиска: «Я сегодня съел 40 мисок риса. Или 50?»', bye: '«Теперь мне надо поспать. И риса».' },
      matryoshka: { tease: 'Нас трое! Бе-е-е!', hello: 'Матрёшка Колбасовна: «Меня тут трое! И надень шапку!»', bye: '«А кто нас теперь обратно сложит?»' },
      mayor: { tease: 'Бе-е-е! С печатью!', hello: 'Герр Обервурст: «Стоп! Вы записаны? А где справка о том, что вы динозавр?»', bye: '«Но этого нет в инструкции!»' },
      mama: { tease: 'Бе-е-е! А теперь доедай!', hello: 'Мама Салями: «Какой ты худенький! Никто не уйдёт, пока тарелка не пустая!»', bye: '«Ну ладно. Но возьми с собой покушать!»' },
      kangaroo: { tease: 'Прыг-скок, бе-е-е!', hello: 'Кенгубаса: «Я боксирую, он прыгает! Или наоборот?»', bye: '«Меня укачало. Спрячусь обратно в сумку!»' },
      king: { tease: 'Королевское БЕ-Е-Е!', hello: 'Король Сосисок: «Мои яйца! Ладно, ваши. Но теперь мои!»', bye: '«Ай! Только не по короне!»' },
    },
    bossBeaten: 'Босс побеждён! Забирай яйцо!',
  },
  wiiButtons: {
    title: 'Так играют с Wii Remote. Держи его вертикально!',
    cross: 'Ходить и выбирать',
    a: 'Бить, кормить, нажимать',
    b: 'Суперсила (сзади)',
    menu: '+  меню',
    home: 'Домик: назад',
    minus: '−  другой динозавр',
    swing: 'Взмах:\nудар топором!',
  },
};

// Said instead when you play with a remote control or a gamepad
const REMOTE: Record<Language, Partial<typeof de>> = {
  de: {
    tapToStart: 'Drücke OK!',
    howToWalk: () => 'Laufen: mit den Pfeilen. Der gelbe Pfeil hilft beim Suchen! Zurück bringt dich zur Karte.',
    howToFight: 'Kämpfen: Lauf auf ein Würstchen zu und drücke OK! Halte OK gedrückt, dann wählst du Dino, Axt oder den Stern für die Superkraft.',
    howToTame: 'Zähmen: Geh zu einem wilden Dino, nimm unten die Würstchen und füttere ihn! Beeren geben neue Energie.',
    whoFights: (id) => `Wer kämpft? Wähle unten die Axt oder ${germanDinos[id].name}!`,
    tapSausages: 'Drücke OK und hau die bösen Würstchen!',
    findSausages: 'Lauf mit den Pfeilen. Finde die bösen Würstchen!',
  },
  ru: {
    tapToStart: 'Нажми OK!',
    howToWalk: () => 'Ходьба: стрелками. Жёлтая стрелка помогает искать! «Назад»: на карту.',
    howToFight: 'Бой: подойди к сосиске и нажми OK! Держи OK подольше, и выберешь динозавра, топор или звезду с суперсилой.',
    howToTame: 'Приручение: подойди к дикому динозавру, возьми внизу сосиски и покорми его! Ягоды возвращают энергию.',
    tapSausages: 'Нажимай OK и бей злые сосиски!',
    findSausages: 'Иди стрелками. Найди злые сосиски!',
  },
};

// Said instead when you play with a Wii Remote
const WII: Record<Language, Partial<typeof de>> = {
  de: {
    tapToStart: 'Drücke A!',
    howToWalk: () => 'Laufen: mit dem Steuerkreuz. Der gelbe Pfeil hilft beim Suchen! Mit + öffnest du das Menü mit allen Knöpfen.',
    howToFight: 'Kämpfen: Lauf auf ein Würstchen zu und drücke A oder schwing die Axt! −: nächster Dino, B: Superkraft.',
    howToTame: 'Zähmen: Geh zu einem wilden Dino, nimm unten die Würstchen und füttere ihn! Beeren geben neue Energie.',
    whoFights: () => 'Wer kämpft? Mit − wechselst du zwischen Axt und Dino!',
    tapSausages: 'Drücke A oder schwing die Axt!',
    findSausages: 'Lauf mit dem Steuerkreuz. Finde die bösen Würstchen!',
    menuHint: 'Menü: Das Steuerkreuz wählt, A drückt, + schließt.',
  },
  ru: {
    tapToStart: 'Нажми A!',
    howToWalk: () => 'Ходьба: крестовиной. Жёлтая стрелка помогает искать! Кнопка + открывает меню со всеми кнопками.',
    howToFight: 'Бой: подойди к сосиске и нажми A или взмахни топором! −: следующий динозавр, B: суперсила.',
    howToTame: 'Приручение: подойди к дикому динозавру, возьми внизу сосиски и покорми его! Ягоды возвращают энергию.',
    whoFights: () => 'Кто дерётся? Кнопка − меняет топор и динозавра!',
    tapSausages: 'Нажимай A или взмахни топором!',
    findSausages: 'Иди крестовиной. Найди злые сосиски!',
    menuHint: 'Меню: крестовина выбирает, A нажимает, + закрывает.',
  },
};

const TEXTS = { de, ru };
const REMOTE_TEXTS = { de: { ...de, ...REMOTE.de }, ru: { ...ru, ...REMOTE.ru } };
const WII_TEXTS = { de: { ...REMOTE_TEXTS.de, ...WII.de }, ru: { ...REMOTE_TEXTS.ru, ...WII.ru } };

let language: Language = readLanguage();

function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'de' || saved === 'ru') return saved;
  } catch {
    // Without storage the language of the device decides
  }
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'de';
}

// The texts in the chosen language
export function t(): typeof de {
  if (usingWii()) return WII_TEXTS[language];
  return (usingRemote() ? REMOTE_TEXTS : TEXTS)[language];
}

export function getLanguage(): Language {
  return language;
}

export function setLanguage(value: Language): void {
  language = value;
  try {
    localStorage.setItem(LANGUAGE_KEY, value);
  } catch {
    // The choice then only lasts until the page is closed
  }
  translatePage();
}

// The texts outside of the game picture
export function translatePage(): void {
  document.documentElement.lang = language;
  document.title = t().pageTitle;
  const rotate = document.getElementById('rotate');
  if (rotate) rotate.textContent = t().turnDevice;
}
