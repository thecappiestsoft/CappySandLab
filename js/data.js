/* KapiSandLab – substancje i reguły. Teksty: 'polski|english'. Wszystko tutaj można też zmienić w edytorze reguł. */
(function (root) {
'use strict';
const KS = root.KS = root.KS || {};
KS.W = 160; KS.H = 100; KS.AMBIENT = 20;

/* state: solid | powder | liquid | gas | life ; k – przewodzenie ciepła 0..1 ; t – temperatura początkowa
   hot/cold: [próg °C, w co się zmienia] ; hold – stała temperatura ; life – czas życia w krokach */
KS.SUBSTANCES = [
  { id: 'air', name: 'Powietrze|Air', color: '#17332e', state: 'gas', density: 0.0012, k: 0.04, group: '' },
  { id: 'water', name: 'Woda|Water', color: '#3f9be8', state: 'liquid', density: 1, k: 0.6, flow: 5, hot: [100, 'steam'], cold: [-1, 'ice'], group: 'liquid', info: 'Wrze w 100°C, zamarza w 0°C.|Boils at 100°C, freezes at 0°C.' },
  { id: 'brine', name: 'Solanka|Brine', color: '#36c5c0', state: 'liquid', density: 1.1, k: 0.6, flow: 5, hot: [103, 'steam'], leave: 'salt', group: 'liquid', info: 'Woda z solą. Jest gęstsza od zwykłej wody.|Salty water. Denser than fresh water.' },
  { id: 'oil', name: 'Olej|Oil', color: '#c98f1d', state: 'liquid', density: 0.9, k: 0.25, flow: 3, group: 'liquid', info: 'Lżejszy od wody i łatwopalny.|Lighter than water and flammable.' },
  { id: 'acid', name: 'Kwas|Acid', color: '#b9e62e', state: 'liquid', density: 1.05, k: 0.6, flow: 4, group: 'liquid', info: 'Kwas solny. Rozpuszcza żelazo i wapień, szkła nie rusza.|Hydrochloric acid. Dissolves iron and limestone, but not glass.' },
  { id: 'base', name: 'Zasada|Base', color: '#a98bff', state: 'liquid', density: 1.08, k: 0.6, flow: 4, group: 'liquid', info: 'Zasada sodowa. Zobojętnia kwas.|Sodium hydroxide solution. Neutralises acid.' },
  { id: 'sand', name: 'Piasek|Sand', color: '#efcf7c', state: 'powder', density: 1.9, k: 0.2, group: 'powder', info: 'Tonie w wodzie, dusi ogień, w żarze zmienia się w szkło.|Sinks in water, smothers fire, turns to glass in great heat.' },
  { id: 'soil', name: 'Ziemia|Soil', color: '#7a5238', state: 'powder', density: 1.7, k: 0.2, group: 'powder', info: 'Podłoże dla roślin.|Ground for plants.' },
  { id: 'salt', name: 'Sól|Salt', color: '#f6f1f4', state: 'powder', density: 2.1, k: 0.2, group: 'powder', info: 'Rozpuszcza się w wodzie i topi lód.|Dissolves in water and melts ice.' },
  { id: 'seed', name: 'Nasiona|Seeds', color: '#ffac4d', state: 'powder', density: 1.15, k: 0.2, group: 'life', info: 'Kiełkują, gdy dotkną wody.|Sprout when they touch water.' },
  { id: 'ash', name: 'Popiół|Ash', color: '#a9a5a0', state: 'powder', density: 1.2, k: 0.1, group: 'powder', info: 'To, co zostaje po spaleniu.|What is left after burning.' },
  { id: 'rust', name: 'Rdza|Rust', color: '#c2592b', state: 'powder', density: 3, k: 0.2, group: 'powder', info: 'Krucha, skorodowane żelazo.|Brittle, corroded iron.' },
  { id: 'iron', name: 'Żelazo|Iron', color: '#8ea3b8', state: 'solid', density: 7.9, k: 1, group: 'solid', info: 'Bardzo dobrze przewodzi ciepło. Rdzewieje.|Conducts heat very well. Rusts.' },
  { id: 'rock', name: 'Skała|Rock', color: '#757384', state: 'solid', density: 2.7, k: 0.08, hot: [1120, 'lava'], group: 'solid', info: 'Zastygła lawa. Odporna na kwas.|Solidified lava. Resists acid.' },
  { id: 'lime', name: 'Wapień|Limestone', color: '#ddd5bd', state: 'solid', density: 2.6, k: 0.3, group: 'solid', info: 'Skała z muszli. W kwasie wydziela CO₂.|Rock made of shells. Releases CO₂ in acid.' },
  { id: 'glass', name: 'Szkło|Glass', color: '#b4dfe0', state: 'solid', density: 2.5, k: 0.5, group: 'solid', info: 'Nie reaguje z kwasem, dlatego robi się z niego probówki.|Does not react with acid, so test tubes are made of it.' },
  { id: 'wood', name: 'Drewno|Wood', color: '#a8703f', state: 'solid', density: 0.7, k: 0.12, group: 'solid', info: 'Pali się powoli i zostawia popiół.|Burns slowly and leaves ash.' },
  { id: 'ice', name: 'Lód|Ice', color: '#bfeaff', state: 'solid', density: 0.92, k: 0.5, t: -12, hot: [1, 'water'], group: 'solid', info: 'Woda poniżej 0°C.|Water below 0°C.' },
  { id: 'steam', name: 'Para|Steam', color: '#d5e6ee', state: 'gas', density: 0.0006, k: 0.002, t: 125, cold: [70, 'water'], group: 'gas', info: 'Woda w stanie gazowym. Skrapla się na zimnym.|Water as a gas. Condenses on cold surfaces.' },
  { id: 'hydrogen', name: 'Wodór|Hydrogen', color: '#ff9fc6', state: 'gas', density: 0.0001, k: 0.1, group: 'gas', info: 'Najlżejszy gaz. Spala się do wody.|The lightest gas. Burns to form water.' },
  { id: 'oxygen', name: 'Tlen|Oxygen', color: '#8fb6ff', state: 'gas', density: 0.0014, k: 0.05, group: 'gas', info: 'Podtrzymuje spalanie i oddychanie.|Supports burning and breathing.' },
  { id: 'co2', name: 'CO₂|CO₂', color: '#8a93a6', state: 'gas', density: 0.0019, k: 0.05, group: 'gas', info: 'Cięższy od powietrza. Gasi ogień, karmi rośliny.|Heavier than air. Puts out fire, feeds plants.' },
  { id: 'smoke', name: 'Dym|Smoke', color: '#55605f', state: 'gas', density: 0.0009, k: 0.05, life: 160, group: 'gas', info: 'Drobinki z niepełnego spalania.|Tiny particles from incomplete burning.' },
  { id: 'fire', name: 'Ogień|Fire', color: '#ff7a2f', state: 'gas', density: 0.0005, k: 0.3, t: 750, hold: 750, life: 38, group: 'heat', info: 'Potrzebuje paliwa, tlenu i ciepła.|Needs fuel, oxygen and heat.' },
  { id: 'lava', name: 'Lawa|Lava', color: '#ff4d2e', state: 'liquid', density: 2.6, k: 0.15, t: 1200, flow: 1, cold: [700, 'rock'], group: 'heat', info: 'Stopiona skała, około 1200°C.|Molten rock, about 1200°C.' },
  { id: 'heater', name: 'Grzałka|Heater', color: '#ff8f77', state: 'solid', density: 5, k: 1, t: 400, hold: 400, group: 'heat', info: 'Zawsze ma 400°C.|Always at 400°C.' },
  { id: 'cooler', name: 'Chłodnica|Cooler', color: '#5fd3f5', state: 'solid', density: 5, k: 1, t: -30, hold: -30, group: 'heat', info: 'Zawsze ma −30°C.|Always at −30°C.' },
  { id: 'plant', name: 'Roślina|Plant', color: '#57bf54', state: 'solid', density: 0.8, k: 0.15, grows: true, group: 'life', info: 'Pije wodę i rośnie. Z CO₂ robi tlen.|Drinks water and grows. Turns CO₂ into oxygen.' },
  { id: 'snail', name: 'Ślimak|Snail', color: '#ffd0a1', state: 'life', density: 1.3, k: 0.2, energy: 900, food: 45, brood: 1300, speed: 0.12, group: 'life', info: 'Roślinożerca. Głodny ginie, najedzony się rozmnaża.|Herbivore. Dies when hungry, multiplies when full.' },
  { id: 'hedgehog', name: 'Jeż|Hedgehog', color: '#d779e0', state: 'life', density: 1.3, k: 0.2, energy: 900, food: 420, brood: 1500, speed: 0.3, group: 'life', info: 'Drapieżnik. Zjada ślimaki.|Predator. Eats snails.' }
];
KS.GROUPS = { liquid: 'Ciecze|Liquids', powder: 'Sypkie|Powders', solid: 'Ciała stałe|Solids', gas: 'Gazy|Gases', heat: 'Ciepło i zimno|Heat and cold', life: 'Życie|Life' };
KS.STATES = { solid: 'ciało stałe|solid', powder: 'sypkie ciało stałe|powdered solid', liquid: 'ciecz|liquid', gas: 'gaz|gas', life: 'żywe stworzenie|living creature' };

const R = (a, b, ra, rb, chance, title, note, extra) => Object.assign({ id: a + '+' + b, a, b, to: [ra, rb], chance, title, note }, extra);
KS.REACTIONS = [
  R('salt', 'water', 'brine', 'brine', 0.12, 'Rozpuszczanie|Dissolving', 'Woda rozrywa kryształki soli na drobne jony. Sól nie znika: gdy woda wyparuje, wróci.|Water pulls salt crystals apart into tiny ions. The salt is still there: it returns when the water evaporates.'),
  R('salt', 'ice', 'brine', 'brine', 0.04, 'Sól na lodzie|Salt on ice', 'Słona woda zamarza w niższej temperaturze niż czysta, dlatego zimą sypie się sól na drogi.|Salty water freezes at a lower temperature than fresh water, which is why roads are salted in winter.'),
  R('acid', 'base', 'brine', 'water', 0.5, 'Zobojętnianie|Neutralisation', 'HCl + NaOH → NaCl + H₂O. Kwas i zasada dają sól i wodę, a mieszanina się ogrzewa.|HCl + NaOH → NaCl + H₂O. An acid and a base give salt and water, and the mixture warms up.', { heat: 12 }),
  R('acid', 'iron', 'hydrogen', 'brine', 0.2, 'Kwas i metal|Acid and metal', 'Fe + 2HCl → FeCl₂ + H₂. Ucieka wodór, a w wodzie zostaje sól żelaza (w modelu: solanka).|Fe + 2HCl → FeCl₂ + H₂. Hydrogen escapes and an iron salt stays in the water (brine in this model).'),
  R('acid', 'lime', 'co2', 'brine', 0.08, 'Kwas i wapień|Acid and limestone', 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂. Tak geolog rozpoznaje wapień: skała syczy.|CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂. This is how geologists spot limestone: it fizzes.'),
  R('acid', 'rust', 'water', 'brine', 0.06, 'Odrdzewianie|Rust removal', 'Kwas reaguje z tlenkami żelaza, więc potrafi usunąć rdzę.|Acid reacts with iron oxides, so it can remove rust.'),
  R('acid', 'plant', 'water', 'air', 0.04, 'Kwas niszczy roślinę|Acid harms plants', 'Kwas uszkadza komórki roślin. Podobnie, choć wolniej, działają kwaśne deszcze.|Acid damages plant cells. Acid rain does the same, only more slowly.'),
  R('acid', 'wood', 'water', 'ash', 0.01, 'Kwas i drewno|Acid and wood', 'Kwas powoli rozkłada włókna drewna.|Acid slowly breaks down wood fibres.'),
  R('iron', 'water', 'rust', 'water', 0.0012, 'Rdzewienie|Rusting', 'Żelazo, woda i tlen z powietrza tworzą rdzę. To powolne utlenianie, czyli korozja.|Iron, water and oxygen from the air form rust. This slow oxidation is called corrosion.'),
  R('iron', 'brine', 'rust', 'brine', 0.008, 'Rdza morska|Sea rust', 'Sól przyspiesza korozję, bo słona woda lepiej przewodzi prąd. Dlatego statki szybko rdzewieją.|Salt speeds up corrosion because salty water conducts electricity better. That is why ships rust quickly.'),
  R('fire', 'water', 'air', 'steam', 0.45, 'Gaszenie wodą|Water puts out fire', 'Woda odbiera ogniowi ciepło i zamienia się w parę.|Water takes heat away from the fire and turns into steam.'),
  R('fire', 'brine', 'air', 'steam', 0.45, 'Gaszenie solanką|Brine puts out fire', 'Słona woda też chłodzi ogień.|Salty water cools fire too.'),
  R('fire', 'sand', 'smoke', 'sand', 0.15, 'Gaszenie piaskiem|Sand smothers fire', 'Piasek odcina ogień od tlenu.|Sand cuts the fire off from oxygen.'),
  R('fire', 'co2', 'smoke', 'co2', 0.5, 'Gaśnica śniegowa|CO₂ extinguisher', 'CO₂ wypiera tlen, a bez tlenu nic się nie pali.|CO₂ pushes oxygen away, and nothing burns without oxygen.'),
  R('fire', 'oxygen', 'fire', 'fire', 0.5, 'Tlen podsyca ogień|Oxygen feeds fire', 'W czystym tlenie wszystko pali się dużo gwałtowniej.|Everything burns far more fiercely in pure oxygen.'),
  R('fire', 'hydrogen', 'fire', 'steam', 0.7, 'Spalanie wodoru|Burning hydrogen', '2H₂ + O₂ → 2H₂O. Jedynym produktem jest woda.|2H₂ + O₂ → 2H₂O. Water is the only product.', { heat: 60 }),
  R('fire', 'plant', 'fire', 'fire', 0.09, 'Spalanie rośliny|Burning plants', 'Sucha roślina to paliwo. Ogień przeskakuje z liścia na liść.|A dry plant is fuel. Fire jumps from leaf to leaf.'),
  R('fire', 'wood', 'fire', 'fire', 0.12, 'Spalanie drewna|Burning wood', 'Drewno rozkłada się od ciepła na palne gazy, i to one świecą jako płomień.|Heat breaks wood down into flammable gases, and those glow as the flame.'),
  R('wood', 'fire', 'ash', 'fire', 0.01, 'Popiół|Ash', 'Składniki mineralne drewna nie palą się i zostają jako popiół.|The minerals in wood do not burn and remain as ash.'),
  R('fire', 'oil', 'fire', 'fire', 0.11, 'Spalanie oleju|Burning oil', 'Olej pływa po wodzie i pali się dalej, więc nigdy nie gaś go wodą.|Oil floats on water and keeps burning, so never use water on an oil fire.'),
  R('fire', 'seed', 'fire', 'ash', 0.1, 'Spalone nasiona|Burnt seeds', 'Wysoka temperatura niszczy zarodek w nasieniu.|High temperature destroys the embryo inside a seed.'),
  R('lava', 'water', 'rock', 'steam', 0.3, 'Lawa w wodzie|Lava meets water', 'Lawa gwałtownie stygnie w skałę, a woda wrze. Tak rosną wyspy wulkaniczne.|Lava cools quickly into rock while the water boils. Volcanic islands grow this way.'),
  R('lava', 'brine', 'rock', 'steam', 0.3, 'Lawa w morzu|Lava meets the sea', 'Morska woda też zamienia lawę w skałę.|Sea water turns lava into rock too.'),
  R('lava', 'sand', 'lava', 'glass', 0.25, 'Wytapianie szkła|Making glass', 'Stopiony i szybko ostudzony piasek kwarcowy staje się szkłem.|Quartz sand that melts and cools quickly becomes glass.'),
  R('lava', 'plant', 'lava', 'fire', 0.3, 'Lawa pali roślinę|Lava burns plants', 'Lawa ma ponad 1000°C, więc zapala rośliny przez samo dotknięcie.|Lava is over 1000°C, so it ignites plants on contact.'),
  R('lava', 'wood', 'lava', 'fire', 0.15, 'Lawa pali drewno|Lava burns wood', 'Drewno zapala się już w około 300°C.|Wood catches fire at around 300°C.'),
  R('lava', 'oil', 'lava', 'fire', 0.3, 'Lawa pali olej|Lava burns oil', 'Opary oleju zapalają się od żaru.|Oil vapour ignites in the heat.'),
  R('lava', 'hydrogen', 'lava', 'fire', 0.4, 'Lawa i wodór|Lava and hydrogen', 'Wodorowi wystarczy iskra albo gorąca powierzchnia.|Hydrogen only needs a spark or a hot surface.'),
  R('seed', 'water', 'plant', 'water', 0.03, 'Kiełkowanie|Germination', 'Woda budzi nasiono: pęcznieje i wypuszcza kiełek.|Water wakes the seed: it swells and sends out a shoot.'),
  R('plant', 'water', 'plant', 'plant', 0.05, 'Wzrost rośliny|Plant growth', 'Roślina pobiera wodę i buduje z niej nowe komórki.|The plant takes in water and builds new cells.'),
  R('plant', 'co2', 'plant', 'oxygen', 0.05, 'Fotosynteza|Photosynthesis', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. W świetle roślina zmienia CO₂ i wodę w cukier i tlen.|6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. In light, plants turn CO₂ and water into sugar and oxygen.'),
  R('snail', 'plant', 'snail', 'co2', 0.09, 'Ślimak je roślinę|Snail eats a plant', 'Roślinożerca czerpie energię z roślin i wydycha CO₂.|A herbivore gets energy from plants and breathes out CO₂.'),
  R('hedgehog', 'snail', 'hedgehog', 'co2', 0.4, 'Jeż je ślimaka|Hedgehog eats a snail', 'Drapieżnik pilnuje, żeby roślinożerców nie było za dużo.|A predator keeps the number of herbivores in check.'),
  R('fire', 'snail', 'fire', 'ash', 0.2, 'Ogień i zwierzęta|Fire and animals', 'Pożar zabiera zwierzętom dom i pokarm.|Wildfires take away animals’ homes and food.'),
  R('salt', 'snail', 'salt', 'soil', 0.02, 'Ślimak nie lubi soli|Snails dislike salt', 'Sól wyciąga wodę z ciała ślimaka (osmoza).|Salt draws water out of a snail’s body (osmosis).')
];
/* Przemiany stanu skupienia – opis do zeszytu i lupy. Klucz: substancja>wynik */
KS.PHASES = {
  'water>steam': ['Wrzenie|Boiling', 'W 100°C woda zmienia się w parę w całej objętości.|At 100°C water turns into steam throughout its volume.'],
  'water>ice': ['Krzepnięcie|Freezing', 'Poniżej 0°C cząsteczki wody układają się w kryształ.|Below 0°C water molecules settle into a crystal.'],
  'ice>water': ['Topnienie|Melting', 'Powyżej 0°C kryształ lodu się rozpada i robi się ciecz.|Above 0°C the ice crystal breaks up into liquid.'],
  'steam>water': ['Skraplanie|Condensation', 'Ochłodzona para wraca do postaci cieczy. Tak powstają chmury i rosa.|Cooled steam becomes liquid again. Clouds and dew form this way.'],
  'brine>steam': ['Odparowanie solanki|Evaporating brine', 'Woda odlatuje jako para, a sól zostaje. Tak działa warzelnia soli i destylacja.|The water leaves as steam and the salt stays. Salt works and distillation use this.'],
  'lava>rock': ['Zastyganie lawy|Lava solidifies', 'Stygnąca lawa staje się skałą magmową, na przykład bazaltem.|Cooling lava becomes igneous rock such as basalt.'],
  'rock>lava': ['Topnienie skały|Melting rock', 'Skała topi się dopiero w okolicach 1000°C.|Rock only melts at around 1000°C.']
};
KS.lang = 'pl';
KS.L = s => { s = String(s == null ? '' : s); const i = s.indexOf('|'); return i < 0 ? s : KS.lang === 'en' ? s.slice(i + 1) : s.slice(0, i); };
KS.clone = o => JSON.parse(JSON.stringify(o));
})(typeof window !== 'undefined' ? window : globalThis);
