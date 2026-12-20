/* KapiSandLab – zadania. Każde uczy jednego pomysłu; gwiazdki zależą tylko od liczby zużytych pikseli.
   budget: [limit, najwyżej na 2 gwiazdki, najwyżej na 3 gwiazdki]
   goals: { s, z?, min?, max? } | { order:[od góry], each } | { temp:[od,do], s, z, min } | { capyIn:z } | { bath:1 } | { taps:1 } ; hold – ile kroków cel musi trwać (60 = 1 s) */
(function (root) {
'use strict';
const KS = root.KS;
KS.CHAPTERS = [
  ['Ciecze i gęstość|Liquids and density', 'water'], ['Ogień i ciepło|Fire and heat', 'fire'], ['Reakcje chemiczne|Chemical reactions', 'acid'], ['Życie|Life', 'plant'], ['Zagadki|Riddles', 'hydrogen']
];
/* próbka X zachowuje się jak znana substancja, ale wygląda inaczej */
const disguise = (id, as, name) => ({
  subs: [Object.assign(KS.clone(KS.SUBSTANCES.find(s => s.id === as)), { id, name, color: '#e58fd0', info: 'Nieznana próbka. Sprawdź, jak się zachowuje.|An unknown sample. Find out how it behaves.' })],
  rules: KS.REACTIONS.filter(r => r.a === as || r.b === as).map(r => { const c = KS.clone(r), m = v => v === as ? id : v; c.id = id + ':' + r.id; c.a = m(r.a); c.b = m(r.b); c.to = r.to.map(m); c.secret = true; return c; })
});

KS.LEVELS = [
/* ---------------- 1. Ciecze ---------------- */
{ id: 'tub', ch: 0, title: 'Pierwsza kropla|First drops', jars: ['water'], budget: [1100, 760, 590],
  goal: 'Nalej wodę do naczynia, aż sięgnie kreski.|Pour water into the vessel until it reaches the line.',
  build: [['cup', 'glass', 58, 58, 44, 40]], mark: [60, 82, 40], goals: [{ s: 'water', z: [60, 58, 40, 38], min: 540 }], hold: 30,
  hints: ['Przytrzymaj przycisk myszy albo palec nad naczyniem.|Hold the mouse button or your finger above the vessel.', 'Mniejszy pędzel mniej rozlewa.|A smaller brush spills less.'],
  lesson: 'Ciecz nie ma własnego kształtu. Przyjmuje kształt naczynia, a jej powierzchnia sama się wyrównuje.|A liquid has no shape of its own. It takes the shape of its container and its surface levels out.' },
{ id: 'lift', ch: 0, title: 'Winda dla oleju|A lift for oil', jars: ['water'], budget: [1200, 900, 740],
  goal: 'Przenieś olej do prawego naczynia. Masz tylko wodę.|Move the oil into the right-hand vessel. All you have is water.',
  build: [['rect', 'glass', 44, 48, 2, 50], ['rect', 'glass', 44, 96, 40, 2], ['rect', 'glass', 82, 68, 2, 30], ['cup', 'glass', 84, 74, 34, 24], ['rect', 'oil', 46, 80, 36, 16]],
  allow: [[44, 2, 40, 44]], goals: [{ s: 'oil', z: [86, 60, 30, 36], min: 220 }], hold: 30,
  hints: ['Co się stanie z olejem, gdy pod spodem pojawi się woda?|What happens to the oil when water gets underneath it?', 'Lej wodę do lewego naczynia. Olej wypłynie na wierzch i przeleje się przez niższą ściankę.|Pour water into the left vessel. The oil floats up and spills over the lower wall.'],
  lesson: 'Olej ma mniejszą gęstość niż woda (około 0,9 g/cm³), więc woda go wypiera w górę. Tak działa też wypór, który unosi statki.|Oil is less dense than water (about 0.9 g/cm³), so water pushes it up. The same buoyancy keeps ships afloat.' },
{ id: 'dam', ch: 0, title: 'Sól na sucho|Keep the salt dry', jars: ['rock', 'sand'], budget: [260, 110, 60],
  goal: 'Zbuduj tamę, zanim woda dopłynie do soli. Wytrzymaj, aż kran się zakręci.|Build a dam before the water reaches the salt. Hold out until the tap runs dry.',
  build: [['line', 'soil', 0, 86, 60, 96, 14], ['rect', 'soil', 0, 96, 160, 4], ['rect', 'salt', 136, 90, 14, 6], ['rect', 'iron', 0, 20, 12, 3], ['rect', 'iron', 12, 20, 3, 6]],
  emitters: [{ s: 'water', x: 13, y: 27, every: 2, left: 420, delay: 200 }, { s: 'water', x: 14, y: 27, every: 2, left: 420, delay: 200 }],
  allow: [[62, 40, 56, 60]], goals: [{ taps: 1 }, { s: 'salt', min: 72 }], fail: [{ s: 'salt', min: 62 }], hold: 240,
  hints: ['Woda rozlewa się równo, więc tama nie musi być gruba, tylko wystarczająco wysoka.|Water spreads out evenly, so the dam only needs to be high enough, not thick.', 'Skała nie osypuje się jak piasek. Wystarczy cienka pionowa ścianka.|Rock does not slump like sand. A thin vertical wall is enough.'],
  lesson: 'Nacisk wody zależy od jej głębokości. Prawdziwe tamy są u podstawy szersze, bo tam woda napiera najmocniej.|Water pressure depends on depth. Real dams are wider at the base, where the water pushes hardest.' },
{ id: 'layers', ch: 0, title: 'Koktajl gęstości|Density cocktail', jars: ['water', 'salt', 'oil'], budget: [800, 480, 330],
  goal: 'Ułóż w cylindrze trzy warstwy: olej, pod nim woda, na dnie solanka.|Make three layers in the cylinder: oil, then water, with brine at the bottom.',
  build: [['cup', 'glass', 66, 34, 28, 64]], allow: [[66, 4, 28, 92]], goals: [{ order: ['oil', 'water', 'brine'], z: [68, 34, 24, 62], each: 55 }], hold: 90,
  hints: ['Solanki nie ma na półce. Z czego ją zrobisz?|There is no brine on the shelf. What can you make it from?', 'Najpierw woda, potem szczypta soli z góry, na koniec olej. Za dużo soli zamieni całą wodę w solankę.|Water first, then a pinch of salt from above, then oil. Too much salt turns all the water into brine.'],
  lesson: 'Ciecze układają się według gęstości: najcięższa na dole. W Morzu Martwym solanka jest tak gęsta, że człowiek sam się na niej unosi.|Liquids stack by density with the heaviest at the bottom. The Dead Sea is so dense that people float on it.' },
/* ---------------- 2. Ciepło ---------------- */
{ id: 'forest', ch: 1, title: 'Pożar w lesie|Forest fire', jars: ['water', 'sand'], budget: [900, 500, 340],
  goal: 'Ugaś pożar i ocal drzewa.|Put out the fire and save the trees.',
  build: [['rect', 'soil', 0, 92, 160, 8], ['rect', 'plant', 0, 84, 160, 8], ['tree', 'plant', 22, 92], ['tree', 'plant', 50, 92], ['tree', 'plant', 78, 92], ['tree', 'plant', 106, 92], ['tree', 'plant', 134, 92], ['disc', 'fire', 3, 84, 3]],
  goals: [{ s: 'fire', max: 0 }, { s: 'plant', min: 1300 }], fail: [{ s: 'plant', min: 900 }], hold: 60,
  hints: ['Zatrzymaj grę spacją i dobrze wyceluj. Malować można też na pauzie.|Pause with Space and aim carefully. You can paint while paused.', 'Najważniejsze to nie dopuścić ognia do kolejnego drzewa.|What matters most is keeping the fire from reaching the next tree.'],
  lesson: 'Ogień potrzebuje trzech rzeczy: paliwa, tlenu i ciepła. Woda zabiera ciepło, piasek odcina tlen, a przerwa między drzewami to brak paliwa.|Fire needs fuel, oxygen and heat. Water removes heat, sand cuts off oxygen, and a gap between trees removes fuel.' },
{ id: 'spring', ch: 1, title: 'Przyjdź, wiosno|Come, spring', jars: ['lava', 'salt'], budget: [120, 50, 26],
  goal: 'Stop lód, żeby woda spłynęła do nasion i wyrosła roślina.|Melt the ice so that water runs down to the seeds and a plant grows.',
  build: [['rect', 'soil', 0, 90, 160, 10], ['rect', 'cooler', 60, 52, 40, 2], ['rect', 'ice', 60, 34, 40, 18], ['rect', 'cooler', 62, 43, 36, 1], ['rect', 'seed', 40, 88, 18, 2], ['rect', 'seed', 102, 88, 18, 2]],
  allow: [[50, 4, 60, 48]], goals: [{ s: 'plant', min: 110 }], hold: 30,
  hints: ['Kropla lawy ma 1200°C. Nie trzeba jej dużo.|A drop of lava is at 1200°C. You do not need much.', 'Sól też topi lód, ale solanka nie podleje nasion.|Salt melts ice too, but brine will not water the seeds.'],
  lesson: 'Topnienie to przemiana fizyczna: woda pozostaje wodą, zmienia się tylko jej stan skupienia. Energia z lawy rozbija kryształ lodu.|Melting is a physical change: water stays water and only its state changes. Energy from the lava breaks up the ice crystal.' },
{ id: 'still', ch: 1, title: 'Słodka woda z morza|Fresh water from the sea', jars: ['heater'], budget: [120, 60, 30],
  goal: 'Zbierz słodką wodę w prawym naczyniu. Podgrzej solankę.|Collect fresh water in the right-hand vessel. Heat the brine.',
  build: [['cup', 'glass', 22, 56, 40, 22], ['rect', 'brine', 24, 62, 36, 14], ['line', 'rock', 20, 40, 83, 12, 2], ['rect', 'glass', 20, 40, 2, 38], ['rect', 'cooler', 86, 10, 34, 3], ['rect', 'glass', 120, 10, 2, 88], ['rect', 'glass', 62, 56, 2, 42], ['line', 'glass', 63, 56, 78, 72, 2], ['cup', 'glass', 78, 72, 44, 26]],
  allow: [[20, 78, 44, 14]], goals: [{ s: 'water', z: [80, 60, 40, 36], min: 50 }], hold: 30,
  hints: ['Grzałka działa przez szkło. Przyłóż ją do dna naczynia.|The heater works through glass. Place it against the bottom of the vessel.', 'Im szersza grzałka przy samym dnie, tym szybciej leci para. Grubość nic nie daje.|A wider heater touching the bottom makes steam faster. Making it thicker does not help.'],
  lesson: 'To destylacja: woda wyparowuje, sól zostaje, a para skrapla się na zimnym. W ten sposób odsala się wodę morską.|This is distillation: water evaporates, salt stays behind, and steam condenses on the cold surface. Sea water is desalinated this way.' },
{ id: 'glassworks', ch: 1, title: 'Huta szkła|Glassworks', jars: ['lava'], budget: [320, 130, 75],
  goal: 'Wytop szkło z piasku. Uważaj na drewniane rusztowanie.|Make glass from sand. Mind the wooden scaffolding.',
  build: [['rect', 'rock', 50, 78, 60, 3], ['rect', 'rock', 50, 62, 3, 16], ['rect', 'rock', 107, 62, 3, 16], ['rect', 'sand', 53, 70, 54, 8], ['rect', 'wood', 40, 56, 4, 44], ['rect', 'wood', 116, 56, 4, 44]],
  goals: [{ s: 'glass', min: 45 }, { s: 'wood', min: 300 }], fail: [{ s: 'wood', min: 260 }], hold: 30,
  hints: ['Szkło powstaje tylko tam, gdzie lawa dotyka piasku.|Glass forms only where lava touches sand.', 'Rozprowadź lawę cienko po całej powierzchni małym pędzlem.|Spread the lava thinly over the whole surface with a small brush.'],
  lesson: 'Szkło to głównie stopiony piasek kwarcowy. W hucie dodaje się sodę, żeby topił się w niższej temperaturze.|Glass is mostly molten quartz sand. Glassworks add soda so that it melts at a lower temperature.' },
/* ---------------- 3. Chemia ---------------- */
{ id: 'gate', ch: 2, title: 'Uwolnij kapibarę|Free the capybara', jars: ['acid', 'base'], budget: [200, 95, 65], capy: [24, 84],
  goal: 'Rozpuść żelazną bramę i wypuść kapibarę na trawę.|Dissolve the iron gate and let the capybara out to the grass.',
  build: [['rect', 'rock', 0, 95, 160, 5], ['rect', 'lime', 46, 95, 46, 3], ['rect', 'rock', 0, 68, 64, 13], ['rect', 'rock', 72, 68, 12, 13], ['rect', 'glass', 64, 44, 2, 37], ['rect', 'glass', 70, 44, 2, 37], ['rect', 'iron', 67, 81, 2, 14], ['rect', 'plant', 118, 92, 34, 3]],
  allow: [[66, 4, 4, 62]], goals: [{ capyIn: [100, 60, 60, 40] }], hold: 10,
  hints: ['Lej kwas przez szklany komin, prosto na bramę.|Pour acid down the glass chimney, straight onto the gate.', 'Kapibara boi się kwasu. Jeśli jakiś zostanie na ziemi, zobojętnij go zasadą.|The capybara fears acid. If any stays on the floor, neutralise it with base.'],
  lesson: 'Żelazo reaguje z kwasem i wydziela wodór. Szkło nie reaguje, dlatego kwasy trzyma się w szklanych butelkach.|Iron reacts with acid and gives off hydrogen. Glass does not react, which is why acids are kept in glass bottles.' },
{ id: 'neutral', ch: 2, title: 'Na zero|Down to zero', jars: ['base', 'acid'], budget: [460, 290, 250],
  goal: 'Zobojętnij kwas. Na końcu nie może zostać ani kwas, ani zasada.|Neutralise the acid. Neither acid nor base may be left at the end.',
  build: [['cup', 'glass', 50, 60, 60, 38], ['rect', 'acid', 52, 92, 56, 4]], allow: [[50, 4, 60, 90]],
  goals: [{ s: 'acid', max: 4 }, { s: 'base', max: 4 }, { s: 'brine', min: 60 }], hold: 60,
  hints: ['Jeden piksel zasady zobojętnia jeden piksel kwasu.|One pixel of base neutralises one pixel of acid.', 'Pod koniec dolewaj po jednym pikselu. Gdy przesadzisz, popraw kwasem.|Near the end add one pixel at a time. If you overshoot, correct it with acid.'],
  lesson: 'Właśnie wykonałeś miareczkowanie: chemik dolewa zasadę kropla po kropli i z jej ilości odczytuje, ile było kwasu.|That was a titration: a chemist adds base drop by drop and works out from its amount how much acid there was.' },
{ id: 'wreck', ch: 2, title: 'Stary wrak|The old wreck', jars: ['water', 'salt'], budget: [1100, 750, 560],
  goal: 'Przyspiesz rdzewienie wraku.|Make the wreck rust faster.',
  build: [['cup', 'glass', 34, 66, 92, 32], ['line', 'iron', 52, 80, 62, 92, 3], ['rect', 'iron', 62, 91, 36, 3], ['line', 'iron', 97, 92, 108, 80, 3], ['rect', 'iron', 78, 72, 2, 19], ['rect', 'iron', 66, 82, 28, 2]],
  allow: [[34, 4, 92, 92]], goals: [{ s: 'rust', min: 110 }], hold: 20,
  hints: ['Porównaj, jak szybko rdzewieje żelazo w wodzie i w solance.|Compare how fast iron rusts in water and in brine.', 'Posyp dno solą, potem dolej wody.|Sprinkle salt on the bottom, then add water.'],
  lesson: 'Rdza to uwodnione tlenki żelaza. Sól przyspiesza korozję, dlatego samochody zimą i statki na morzu wymagają ochrony.|Rust is hydrated iron oxide. Salt speeds up corrosion, so cars in winter and ships at sea need protection.' },
{ id: 'hydro', ch: 2, title: 'Woda z ognia|Water from fire', jars: ['hydrogen', 'fire'], budget: [700, 320, 210],
  goal: 'Zbierz wodę, nie mając wody. Spal wodór pod kloszem.|Collect water without having any. Burn hydrogen under the dome.',
  build: [['rect', 'glass', 46, 20, 68, 2], ['rect', 'glass', 46, 22, 2, 76], ['rect', 'glass', 112, 22, 2, 76], ['rect', 'glass', 46, 96, 68, 2], ['rect', 'cooler', 56, 22, 48, 1]],
  allow: [[48, 23, 64, 73]], goals: [{ s: 'water', z: [48, 60, 64, 36], min: 45 }], hold: 30,
  hints: ['Wodór zbiera się pod samym sufitem.|Hydrogen gathers right under the ceiling.', 'Najpierw wpuść sporo wodoru, dopiero potem jedną iskrę.|Let in plenty of hydrogen first, then add a single spark.'],
  lesson: 'Nazwa „wodór” znaczy „rodzący wodę”. Spalanie wodoru daje tylko wodę, dlatego mówi się o nim jak o czystym paliwie.|“Hydrogen” means “water-maker”. Burning it gives nothing but water, which is why it is called a clean fuel.' },
/* ---------------- 4. Życie ---------------- */
{ id: 'garden', ch: 3, title: 'Ogródek na parapecie|Window garden', jars: ['seed', 'water'], budget: [600, 330, 240],
  goal: 'Wyhoduj bujną roślinę.|Grow a lush plant.',
  build: [['cup', 'wood', 54, 80, 52, 18, 3], ['rect', 'soil', 57, 86, 46, 9]], allow: [[54, 4, 52, 92]], goals: [{ s: 'plant', min: 190 }], hold: 20,
  hints: ['Kilka nasion wystarczy. Potem liczy się woda.|A few seeds are enough. After that, water is what counts.', 'Podlewaj tak, żeby woda stała przy łodygach, a nie wylewała się z doniczki.|Water so that it stays around the stems and does not spill out of the box.'],
  lesson: 'Nasiono ma własny zapas pokarmu na start. Później roślina buduje się z wody i dwutlenku węgla, a nie z ziemi.|A seed carries its own food to get started. Later a plant is built from water and carbon dioxide, not from soil.' },
{ id: 'lungs', ch: 3, title: 'Zielone płuca|Green lungs', jars: ['seed', 'water'], budget: [500, 260, 170],
  goal: 'W szklanej kuli jest sam CO₂. Niech rośliny zmienią go w tlen.|The glass dome is full of CO₂. Let plants turn it into oxygen.',
  build: [['rect', 'glass', 42, 40, 76, 2], ['rect', 'glass', 42, 40, 2, 58], ['rect', 'glass', 116, 40, 2, 58], ['rect', 'glass', 42, 96, 76, 2], ['rect', 'co2', 44, 42, 72, 54], ['rect', 'soil', 44, 90, 72, 6]],
  allow: [[44, 42, 72, 54]], goals: [{ s: 'oxygen', min: 900 }], hold: 20,
  hints: ['Im więcej liści dotyka gazu, tym szybciej powstaje tlen.|The more leaves touch the gas, the faster oxygen forms.', 'Rozsiej nasiona szeroko zamiast w jednym miejscu.|Scatter the seeds widely instead of in one spot.'],
  lesson: 'Fotosynteza zużywa CO₂ i wodę, a oddaje tlen. Około połowy tlenu na Ziemi wytwarzają glony i plankton w oceanach.|Photosynthesis uses CO₂ and water and releases oxygen. About half of Earth’s oxygen production comes from algae and plankton.' },
{ id: 'balance', ch: 3, title: 'Równowaga|Balance', jars: ['snail', 'hedgehog', 'seed'], budget: [40, 18, 10],
  goal: 'Wpuść ślimaki tak, żeby przez 20 sekund żyły i nie zjadły całej łąki.|Let snails in so that they survive for 20 seconds without eating the whole meadow.',
  build: [['rect', 'glass', 20, 36, 2, 62], ['rect', 'glass', 138, 36, 2, 62], ['rect', 'glass', 20, 96, 120, 2], ['rect', 'soil', 22, 88, 116, 8], ['rect', 'plant', 24, 84, 112, 4], ['rect', 'plant', 40, 74, 3, 10], ['rect', 'plant', 76, 72, 3, 12], ['rect', 'plant', 112, 74, 3, 10]],
  emitters: [{ s: 'water', x: 35, y: 30, every: 16, left: 99999 }, { s: 'water', x: 60, y: 30, every: 16, left: 99999 }, { s: 'water', x: 98, y: 30, every: 16, left: 99999 }, { s: 'water', x: 124, y: 30, every: 16, left: 99999 }],
  allow: [[22, 20, 116, 70]], goals: [{ s: 'snail', min: 3, max: 60 }, { s: 'plant', min: 120 }], hold: 1200,
  hints: ['Zacznij od kilku ślimaków. Same się rozmnożą.|Start with a few snails. They will multiply by themselves.', 'Gdy ślimaków jest za dużo, pomoże jeden jeż.|When there are too many snails, one hedgehog helps.'],
  lesson: 'Liczba zwierząt w przyrodzie faluje: dużo pokarmu to więcej roślinożerców, a więcej roślinożerców to mniej pokarmu. Zobacz to na wykresie.|Animal numbers rise and fall in waves: more food means more herbivores, and more herbivores mean less food. Look at the chart.' },
{ id: 'onsen', ch: 3, title: 'Gorące źródło|Hot spring', jars: ['lava', 'ice', 'water'], budget: [400, 120, 60], capy: [72, 60],
  goal: 'Przygotuj kapibarze kąpiel: od 36 do 44°C. Niech posiedzi w niej 4 sekundy.|Run a bath for the capybara at 36 to 44°C and let it soak for 4 seconds.',
  build: [['rect', 'rock', 0, 92, 160, 8], ['rect', 'rock', 0, 70, 52, 22], ['rect', 'rock', 108, 70, 52, 22], ['rect', 'rock', 52, 88, 56, 4], ['rect', 'water', 52, 77, 56, 11], ['rect', 'plant', 10, 66, 22, 4], ['rect', 'plant', 130, 66, 20, 4]],
  allow: [[50, 4, 60, 88]], goals: [{ bath: 240 }], hold: 1,
  hints: ['Włącz termowizję i wrzucaj lawę po kropelce, z dala od kapibary.|Turn on thermal view and add lava drop by drop, away from the capybara.', 'Poczekaj, aż ciepło się rozejdzie. Za gorąco? Dorzuć lodu.|Wait for the heat to spread. Too hot? Add ice.'],
  lesson: 'Ciepło płynie od cieplejszego do zimniejszego, aż temperatury się wyrównają. Kapibary naprawdę kąpią się w gorących źródłach, na przykład w japońskich ogrodach zoologicznych.|Heat flows from hot to cold until temperatures even out. Capybaras really do bathe in hot springs, for example in Japanese zoos.' },
/* ---------------- 5. Zagadki ---------------- */
Object.assign({ id: 'samplex', ch: 4, title: 'Próbka X|Sample X', jars: ['x', 'water', 'ice', 'fire', 'acid'], budget: [9999, 9999, 9999],
  goal: 'Zbadaj nieznany proszek i odpowiedz, czym jest.|Investigate the unknown powder and say what it is.',
  build: [['cup', 'glass', 14, 66, 38, 32], ['cup', 'glass', 61, 66, 38, 32], ['cup', 'glass', 108, 66, 38, 32]],
  quiz: { q: 'Czym jest próbka X?|What is sample X?', a: ['Piasek|Sand', 'Sól|Salt', 'Popiół|Ash', 'Nasiona|Seeds'], ok: 1 },
  hints: ['Wrzuć próbkę do wody i najedź na to, co powstało.|Drop the sample into water and hover over what forms.', 'Sprawdź też, co robi z lodem.|Check what it does to ice as well.'],
  lesson: 'Nie trzeba próbować smaku. Substancję poznaje się po właściwościach: rozpuszczalności, gęstości, reakcjach.|There is no need to taste it. Substances are identified by their properties: solubility, density and reactions.' }, disguise('x', 'salt', 'Próbka X|Sample X')),
Object.assign({ id: 'sampley', ch: 4, title: 'Próbka Y|Sample Y', jars: ['y', 'fire', 'wood', 'water', 'plant'], budget: [9999, 9999, 9999],
  goal: 'W zbiorniku jest nieznany gaz. Dowiedz się, jaki.|The tank holds an unknown gas. Find out which one.',
  build: [['cup', 'glass', 30, 62, 44, 36], ['rect', 'y', 32, 78, 40, 18], ['cup', 'glass', 88, 62, 44, 36]],
  quiz: { q: 'Jaki to gaz?|Which gas is it?', a: ['Wodór|Hydrogen', 'Tlen|Oxygen', 'CO₂|CO₂', 'Para wodna|Steam'], ok: 2 },
  hints: ['Wypuść trochę gazu nad zbiornikiem. Unosi się czy opada?|Release some gas above the tank. Does it rise or sink?', 'Włóż do zbiornika ogień i porównaj z drugim naczyniem.|Put fire in the tank and compare it with the other vessel.'],
  lesson: 'Tak samo bada się gazy w szkole: płonące łuczywo w wodorze daje trzask, w tlenie rozbłyska, a w CO₂ gaśnie.|Gases are tested like this at school: a burning splint pops in hydrogen, flares up in oxygen and goes out in CO₂.' }, disguise('y', 'co2', 'Próbka Y|Sample Y')),
{ id: 'alchemy', ch: 4, title: 'Złoto kapibary|Capybara gold', jars: ['kapiryt', 'bulgot', 'mruk', 'fire', 'water'], budget: [900, 420, 220],
  goal: 'Na planecie Kapi działają inne reguły. Odkryj, jak zrobić złoto.|Planet Capy has its own rules. Discover how to make gold.',
  build: [['cup', 'glass', 26, 60, 48, 38], ['cup', 'glass', 86, 60, 48, 38]], goals: [{ s: 'gold', min: 50 }], hold: 20,
  subs: [
    { id: 'kapiryt', name: 'Kapiryt|Capyrite', color: '#e08a5a', state: 'powder', density: 1.8, k: 0.2, group: 'powder', info: 'Proszek z planety Kapi.|A powder from planet Capy.' },
    { id: 'bulgot', name: 'Bulgot|Gloop', color: '#62d6a4', state: 'liquid', density: 1.2, k: 0.4, flow: 4, group: 'liquid', info: 'Ciecz z planety Kapi.|A liquid from planet Capy.' },
    { id: 'mruk', name: 'Mruk|Purrium', color: '#9c8cf0', state: 'powder', density: 1.4, k: 0.2, group: 'powder', info: 'Proszek z planety Kapi.|A powder from planet Capy.' },
    { id: 'ciasto', name: 'Różowy syrop|Pink syrup', color: '#ff8fb8', state: 'liquid', density: 1.3, k: 0.3, flow: 3, group: 'liquid', info: 'Nowa substancja! Co dalej?|A new substance! What next?' },
    { id: 'gold', name: 'Złoto kapibary|Capybara gold', color: '#ffd23f', state: 'powder', density: 5, k: 0.9, group: 'powder', info: 'Błyszczy.|Shiny.' }],
  rules: [
    { id: 'kapi1', a: 'mruk', b: 'bulgot', to: ['ciasto', 'ciasto'], chance: 0.08, secret: true, title: 'Mruk + Bulgot|Purrium + Gloop', note: 'Mruk i Bulgot łączą się w różowy syrop.|Purrium and Gloop combine into pink syrup.' },
    { id: 'kapi2', a: 'ciasto', b: 'kapiryt', to: ['gold', 'gold'], chance: 0.25, secret: true, title: 'Syrop + Kapiryt|Syrup + Capyrite', note: 'Syrop i Kapiryt dają złoto kapibary.|Syrup and Capyrite give capybara gold.' },
    { id: 'kapi3', a: 'kapiryt', b: 'bulgot', to: ['smoke', 'bulgot'], chance: 0.05, secret: true, title: 'Kapiryt + Bulgot|Capyrite + Gloop', note: 'Bulgot niszczy Kapiryt. Trzeba zadbać o kolejność.|Gloop destroys Capyrite. The order matters.' }],
  hints: ['Sprawdzaj po dwie substancje naraz, w osobnych naczyniach.|Test two substances at a time in separate vessels.', 'Najpierw połącz Mruk z Bulgotem tak, żeby Bulgot się skończył. Potem dodaj trzeci składnik.|First combine Purrium and Gloop until the Gloop is used up. Then add the third ingredient.'],
  lesson: 'Zmieniałeś jedną rzecz naraz i patrzyłeś na skutek. To metoda badawcza, której używa każdy naukowiec.|You changed one thing at a time and watched the result. Every scientist uses this method.' }
];

/* ---- sprawdzanie celów ---- */
KS.levelWorld = L => ({ subs: KS.SUBSTANCES.concat(L.subs || []), rules: KS.REACTIONS.concat(L.rules || []) });
KS.startLevel = (L, seed) => {
  const w = KS.levelWorld(L), sim = new KS.Sim(KS.W, KS.H, w.subs, w.rules, seed || 77); sim.build(L.build || []); sim.emitters = KS.clone(L.emitters || []);
  return { sim, capy: L.capy ? new KS.Capy(L.capy[0], L.capy[1]) : null };
};
KS.goalState = (g, sim, capy) => {
  if (g.taps) { const left = sim.emitters.reduce((a, e) => a + e.left, 0); return { ok: left <= 0, val: left, kind: 'taps' }; }
  if (g.capyIn) { const z = g.capyIn, ok = !!capy && capy.x >= z[0] && capy.x < z[0] + z[2] && capy.y >= z[1]; return { ok, val: ok ? 1 : 0, kind: 'capy' }; }
  if (g.bath) { const v = capy ? capy.bath : 0; return { ok: v >= g.bath, val: v, part: v / g.bath, kind: 'bath', temp: capy && capy.temp }; }
  if (g.order) {
    const m = g.order.map(id => sim.mean(id, g.z)), each = m.map((a, i) => a.n >= g.each && (!i || a.y > m[i - 1].y));
    return { ok: each.every(Boolean), each, n: m.map(a => a.n), kind: 'order', part: m.reduce((a, b) => a + Math.min(1, b.n / g.each), 0) / m.length };
  }
  const v = sim.idx[g.s] == null ? 0 : sim.counts(g.z)[sim.idx[g.s]], ok = (g.min == null || v >= g.min) && (g.max == null || v <= g.max);
  return { ok, val: v, kind: 'count', part: g.min ? Math.min(1, v / g.min) : ok ? 1 : 0 };
};
KS.stars = (L, spent) => spent <= L.budget[2] ? 3 : spent <= L.budget[1] ? 2 : 1;
})(typeof window !== 'undefined' ? window : globalThis);
