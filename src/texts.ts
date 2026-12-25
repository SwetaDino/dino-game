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
  storyNight: 'Es ist Nacht auf der Dino-Insel. Im Nest schlafen vier Dino-Eier.',
  storyKing: 'Da schleicht der böse Wurstkönig heran. Er klaut die Eier!',
  storyEgg: 'Er rennt zu seinen Schlössern. Aber ein Ei rollt heimlich davon!',
  storyYou: 'Das bist du! Finde Dino-Freunde und hol die Eier zurück!',
  // Controls
  howToWalk: (keys: boolean) => `Laufen: Halte den Finger dorthin, wo du hinwillst.${keys ? ' Die Pfeiltasten gehen auch.' : ''} Der gelbe Pfeil zeigt dir den Weg!`,
  howToFight: 'Kämpfen: Wähle Axt oder Dino und tippe auf die Würstchen. Nach 8 Treffern leuchtet links die Superkraft!',
  howToTame: 'Zähmen: Wähle die Würstchen und füttere damit wilde Dinos. Dann sind sie deine Freunde!',
  letsGo: 'Los geht’s!',
  // Fight
  laugh: 'HAHAHA!',
  tooFar: 'Zu weit weg!',
  shieldHolds: 'Pling!',
  shieldBreaks: 'Knack!',
  shield: (hits: number) => `Brötchen-Schild: ${hits}`,
  bossGuards: 'Der Hotdog-Ritter bewacht ein gestohlenes Dino-Ei!',
  gangAppears: `Eine Würstchen-Bande! Besiege alle ${ISLAND.gangSize}!`,
  whoFights: (id: DinoId) => `Wer kämpft? Tippe unten auf die Axt oder auf ${germanDinos[id].name}!`,
  tapSausages: 'Tippe auf die bösen Würstchen!',
  xxlComes: 'Achtung! Ein XXL-Würstchen!',
  takeAxe: 'Nimm zuerst die Axt!',
  shielded: (withDino: boolean) => `Er ist im Brötchen! ${withDino ? 'Nimm die Superkraft!' : 'Hau drauf!'}`,
  abilityLoads: (hits: number) => `Superkraft lädt: noch ${hits} Treffer!`,
  rage: 'Alle zittern! Doppelter Schaden!',
  enoughSausages: (cost: number) => `${cost} Würstchen! Im Dschungel wartet ein neuer Dino!`,
  xxlBeaten: (n: number) => `XXL-Würstchen besiegt! +${n} Würstchen!`,
  gangBeaten: 'Die ganze Bande ist besiegt!',
  eggRescued: 'Gewonnen! Du hast ein Dino-Ei gerettet!',
  bossBeaten: `Der Hotdog-Ritter ist besiegt! +${BOSS.reward} Würstchen!`,
  // Jungle and island
  bossNotYet: `Zähme zuerst ${BOSS.dinosNeeded} Dinos, dann kommt der Boss!`,
  comesAlong: (id: DinoId) => `${germanDinos[id].name} kommt mit! Schaden: ${DINOS[id].damage}`,
  eggMoves: 'Im Ei bewegt sich etwas …',
  allTamed: 'Super! Du hast alle Dinos gezähmt!',
  wildArrives: (id: DinoId) => `${withArticle(id)} kommt vorbei und hat Hunger!`,
  doNotHit: 'Nicht hauen! Nimm die Würstchen.',
  wantsMore: (id: DinoId, missing: number) => `${withArticle(id)} will ${DINOS[id].cost} Würstchen. ${missingGerman(missing)}!`,
  newFriend: (id: DinoId) => `${withArticle(id)} ist jetzt dein Freund und kämpft mit!`,
  nestEmpty: 'Dein Nest ist leer. Such dir einen Dino-Freund!',
  eggHome: 'Das Ei ist wieder zu Hause! Super gemacht!',
  castleClosed: `Das Schloss vom Hotdog-Ritter! Zähme zuerst ${BOSS.dinosNeeded} Dinos.`,
  hungry: (id: DinoId, missing: number) => `${withArticle(id)} hat Hunger! ${missingGerman(missing)} Würstchen.`,
  bringEgg: 'Bring das Ei zurück ins Nest!',
  dinoWaits: (id: DinoId) => `Genug Würstchen! ${withArticle(id)} wartet auf dich.`,
  eggInCastle: 'Im Schloss vom Hotdog-Ritter ist ein Dino-Ei!',
  findSausages: 'Tippe, wohin du laufen willst. Finde die bösen Würstchen!',
  allFriends: 'Alle Dinos sind deine Freunde!',
  menuHint: 'Menü: Pfeile wählen, OK drückt, Zurück schließt.',
  // The picture of the Wii Remote
  wiiButtons: {
    title: 'So spielst du mit der Wii-Fernbedienung. Halte sie senkrecht!',
    cross: 'Laufen und auswählen',
    a: 'Hauen, füttern, drücken',
    b: 'Superkraft (Taste hinten)',
    menu: '+ oder −: Menü',
    home: 'Haus: zurück',
    two: 'Axt oder Dino',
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
  storyNight: 'Ночь на острове динозавров. В гнезде спят четыре яйца.',
  storyKing: 'Но вот крадётся злой Король Сосисок. Он ворует яйца!',
  storyEgg: 'Он убегает в свои замки. Но одно яйцо тихонько укатилось!',
  storyYou: 'Это ты! Найди друзей-динозавров и верни яйца!',
  howToWalk: (keys) => `Ходьба: держи палец там, куда хочешь идти.${keys ? ' Можно и стрелками на клавиатуре.' : ''} Жёлтая стрелка покажет путь!`,
  howToFight: 'Бой: выбери топор или динозавра и нажимай на сосиски. После 8 ударов слева загорится суперсила!',
  howToTame: 'Приручение: выбери сосиски и накорми дикого динозавра. Тогда он станет твоим другом!',
  letsGo: 'Поехали!',
  laugh: 'ХА-ХА-ХА!',
  tooFar: 'Далеко!',
  shieldHolds: 'Дзынь!',
  shieldBreaks: 'Хрусь!',
  shield: (hits) => `Щит из булки: ${hits}`,
  bossGuards: 'Хотдог-рыцарь охраняет украденное яйцо!',
  gangAppears: `Банда сосисок! Победи всех, их ${ISLAND.gangSize}!`,
  whoFights: () => 'Кто дерётся? Выбери внизу топор или динозавра!',
  tapSausages: 'Нажимай на злые сосиски!',
  xxlComes: 'Осторожно! XXL-сосиска!',
  takeAxe: 'Сначала возьми топор!',
  shielded: (withDino) => `Он спрятался в булку! ${withDino ? 'Включи суперсилу!' : 'Бей по ней!'}`,
  abilityLoads: (hits) => `Суперсила заряжается: ещё ${count(hits, 'удар', 'удара', 'ударов')}!`,
  rage: 'Все дрожат! Двойной урон!',
  enoughSausages: (cost) => `Уже ${sausages(cost)}! В джунглях ждёт новый динозавр!`,
  xxlBeaten: (n) => `XXL-сосиска побеждена! +${sausages(n)}!`,
  gangBeaten: 'Вся банда побеждена!',
  eggRescued: 'Победа! Яйцо динозавра спасено!',
  bossBeaten: `Хотдог-рыцарь побеждён! +${sausages(BOSS.reward)}!`,
  bossNotYet: `Сначала приручи динозавров, нужно ${BOSS.dinosNeeded}. Тогда придёт босс!`,
  comesAlong: (id) => `${russianDinos[id].name} идёт с тобой! Урон: ${DINOS[id].damage}`,
  eggMoves: 'В яйце кто-то шевелится…',
  allTamed: 'Ура! Все динозавры приручены!',
  wildArrives: (id) => `Пришёл ${russianDinos[id].name}. Он голодный!`,
  doNotHit: 'Не бей его! Возьми сосиски.',
  wantsMore: (id, missing) => `${russianDinos[id].name} хочет ${sausagesWanted(DINOS[id].cost)}. Не хватает ещё ${missing}!`,
  newFriend: (id) => `${russianDinos[id].name} теперь твой друг и дерётся вместе с тобой!`,
  nestEmpty: 'Гнездо пустое. Найди себе друга-динозавра!',
  eggHome: 'Яйцо снова дома! Молодец!',
  castleClosed: `Замок Хотдог-рыцаря! Сначала приручи динозавров, нужно ${BOSS.dinosNeeded}.`,
  hungry: (id, missing) => `${russianDinos[id].name} голодный! Сосисок не хватает: ${missing}.`,
  bringEgg: 'Отнеси яйцо в гнездо!',
  dinoWaits: (id) => `Сосисок хватает! ${russianDinos[id].name} ждёт тебя.`,
  eggInCastle: 'В замке Хотдог-рыцаря лежит яйцо динозавра!',
  findSausages: 'Нажми туда, куда хочешь идти. Найди злые сосиски!',
  allFriends: 'Все динозавры теперь твои друзья!',
  menuHint: 'Меню: стрелки выбирают, OK нажимает, «Назад» закрывает.',
  wiiButtons: {
    title: 'Так играют с Wii Remote. Держи его вертикально!',
    cross: 'Ходить и выбирать',
    a: 'Бить, кормить, нажимать',
    b: 'Суперсила (сзади)',
    menu: '+ или −: меню',
    home: 'Домик: назад',
    two: 'Топор или динозавр',
    swing: 'Взмах:\nудар топором!',
  },
};

// Said instead when you play with a remote control or a gamepad
const REMOTE: Record<Language, Partial<typeof de>> = {
  de: {
    tapToStart: 'Drücke OK!',
    howToWalk: () => 'Laufen: mit den Pfeilen. Der gelbe Pfeil zeigt dir den Weg! Mit OK kommst du zu deinen Dinos, mit Zurück zum Titel.',
    howToFight: 'Kämpfen: Pfeile wählen ein Würstchen, OK haut drauf! Unten wählst du Axt, Dino und nach 8 Treffern die Superkraft.',
    howToTame: 'Zähmen: Wähle unten rechts die Würstchen und drücke OK. Dann drücke OK beim wilden Dino!',
    whoFights: (id) => `Wer kämpft? Wähle unten die Axt oder ${germanDinos[id].name}!`,
    tapSausages: 'Drücke OK und hau die bösen Würstchen!',
    findSausages: 'Lauf mit den Pfeilen. Finde die bösen Würstchen!',
  },
  ru: {
    tapToStart: 'Нажми OK!',
    howToWalk: () => 'Ходьба: стрелками. Жёлтая стрелка покажет путь! OK: выбрать динозавра, «Назад»: на заставку.',
    howToFight: 'Бой: стрелками выбери сосиску и бей кнопкой OK! Внизу можно выбрать топор, динозавра, а после 8 ударов и суперсилу.',
    howToTame: 'Приручение: выбери внизу справа сосиски и нажми OK. Потом нажми OK на диком динозавре!',
    tapSausages: 'Нажимай OK и бей злые сосиски!',
    findSausages: 'Иди стрелками. Найди злые сосиски!',
  },
};

// Said instead when you play with a Wii Remote
const WII: Record<Language, Partial<typeof de>> = {
  de: {
    tapToStart: 'Drücke A!',
    howToWalk: () => 'Laufen: mit dem Steuerkreuz. Der gelbe Pfeil zeigt dir den Weg! Mit + öffnest du das Menü mit allen Knöpfen.',
    howToFight: 'Kämpfen: Das Steuerkreuz wählt ein Würstchen. Drücke A oder schwing die Axt! 2: Axt oder Dino, B: Superkraft.',
    howToTame: 'Zähmen: Drücke 2, bis die Würstchen gewählt sind. Dann drücke A beim wilden Dino!',
    whoFights: () => 'Wer kämpft? Mit 2 wechselst du zwischen Axt und Dino!',
    tapSausages: 'Drücke A oder schwing die Axt!',
    findSausages: 'Lauf mit dem Steuerkreuz. Finde die bösen Würstchen!',
    menuHint: 'Menü: Das Steuerkreuz wählt, A drückt, + schließt.',
  },
  ru: {
    tapToStart: 'Нажми A!',
    howToWalk: () => 'Ходьба: крестовиной. Жёлтая стрелка покажет путь! Кнопка + открывает меню со всеми кнопками.',
    howToFight: 'Бой: крестовиной выбери сосиску. Нажми A или взмахни топором! 2: топор или динозавр, B: суперсила.',
    howToTame: 'Приручение: нажимай 2, пока не выберешь сосиски. Потом нажми A на диком динозавре!',
    whoFights: () => 'Кто дерётся? Кнопка 2 меняет топор и динозавра!',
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
