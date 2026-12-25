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
    mapTitle: 'Dschungel-Karte',
    miniGames: 'Minispiele',
    sausagesFor: 'Mit Würstchen zähmst du Dinos!',
    places: ['Dschungel', 'Picknick-Wald', 'Soßen-Strand', 'Bröselwüste', 'Tiefkühl-Berge', 'Ketchup-Vulkan', 'Disco-Dschungel', 'Wurstschloss'],
    level: (n: number) => `Level ${n}`,
    notYet: 'Dieser Weg ist noch zu. Besiege zuerst den Boss davor!',
    levelDone: 'Geschafft! Der Weg geht weiter!',
    score: (beaten: number, all: number, found: number, hidden: number) => `Würstchen: ${beaten} von ${all}     Schätze: ${found} von ${hidden}`,
    // What you look for in each level, and one of them
    things: [
      ['drei Knochen mit Schleife', 'Ein Knochen mit Schleife'], ['drei Stück Käse', 'Käse'], ['drei Muscheln', 'Eine Muschel'], ['drei Goldmünzen', 'Eine Goldmünze'],
      ['drei Eis am Stiel', 'Ein Eis'], ['drei Eimer Wasser', 'Ein Eimer Wasser'], ['drei Schallplatten', 'Eine Schallplatte'], ['drei goldene Schlüssel', 'Ein Schlüssel'],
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
    redGate: (things: string, found: number) => `Zu! Finde erst ${things}. Du hast ${found} von 3.`,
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
      'Auf dem Schild steht: „Baden verboten! Die Soße zieht noch.“',
      'Auf dem Schild steht: „Nächster Kühlschrank: 3000 km.“',
      'Auf dem Schild steht: „Mindestens haltbar bis: immer.“',
      'Auf dem Schild steht: „Ausbruch nur dienstags. Heute ist Dienstag.“',
      'Auf dem Schild steht: „Tanzfläche! Hier geht es um die Wurst.“',
      'Auf dem Schild steht: „Klingel kaputt. Bitte laut BUH rufen.“',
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
      frost: { tease: 'Bibber-bibber-bäh!', hello: 'Professor Frost: „Ich b-b-bin ganz c-c-cool!“', bye: '„Hat jemand eine Decke?“' },
      chili: { tease: 'Zu scharf für dich!', hello: 'Chili-Wurst: „Ich bin NICHT wütend! Ich gucke IMMER so!“', bye: '„Puh. Jetzt bin ich nur noch mild.“' },
      dj: { tease: 'Unz-unz-unz-unz!', hello: 'DJ Bockwurst: „Mein Lied hat nur einen Ton. Aber der ist LAUT!“', bye: '„Zugabe? Nein? Okay.“' },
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
    mapTitle: 'Карта джунглей',
    miniGames: 'Мини-игры',
    sausagesFor: 'Сосисками можно приручать динозавров!',
    places: ['Джунгли', 'Лес-пикник', 'Соусный пляж', 'Пустыня Крошек', 'Горы-морозилка', 'Вулкан Кетчуп', 'Диско-джунгли', 'Замок Короля'],
    level: (n) => `Уровень ${n}`,
    notYet: 'Дорога ещё закрыта. Сначала победи босса перед ней!',
    levelDone: 'Готово! Дорога открыта дальше!',
    score: (beaten, all, found, hidden) => `Сосиски: ${beaten} из ${all}     Клады: ${found} из ${hidden}`,
    things: [
      ['три косточки с бантиком', 'Косточка с бантиком'], ['три куска сыра', 'Сыр'], ['три ракушки', 'Ракушка'], ['три золотые монеты', 'Золотая монета'],
      ['три эскимо', 'Эскимо'], ['три ведра воды', 'Ведро воды'], ['три пластинки', 'Пластинка'], ['три золотых ключа', 'Золотой ключ'],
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
    redGate: (things, found) => `Закрыто! Сначала найди ${things}. Есть ${found} из 3.`,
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
      'На табличке: «Купаться нельзя! Соус ещё настаивается».',
      'На табличке: «До ближайшего холодильника 3000 км».',
      'На табличке: «Срок годности: вечность».',
      'На табличке: «Извержения только по вторникам. Сегодня вторник».',
      'На табличке: «Танцпол! Колбаситься разрешено».',
      'На табличке: «Звонок сломан. Громко кричите БУ!»',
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
      frost: { tease: 'Бр-бр-бе-е-е!', hello: 'Профессор Мороз: «Я с-с-совсем не з-з-замёрз!»', bye: '«Есть у кого-нибудь одеяло?»' },
      chili: { tease: 'Тебе слишком остро!', hello: 'Чили-сосиска: «Я НЕ злюсь! У меня ВСЕГДА такое лицо!»', bye: '«Уф. Теперь я совсем не острая».' },
      dj: { tease: 'Унц-унц-унц-унц!', hello: 'Диджей Сарделька: «В моей песне одна нота. Зато ГРОМКАЯ!»', bye: '«На бис? Нет? Ну ладно».' },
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
