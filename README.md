# 🦫 CappySandLab

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappySandLab na CappySoft.pl](https://cappysoft.pl/2026/12/20/cappysandlab/)

**Piaskownica pikseli, w której chemia i fizyka dzieją się na tablicy.** Malujesz wodą, lawą, kwasem albo nasionami, a piksele same spływają, płoną, rdzewieją i rosną. Gra edukacyjna dla klas 6–8 i szkół średnich. Działa w przeglądarce, bez instalacji, konta i internetu, po polsku i po angielsku.

👉 **Uruchom:** [app.cappysoft.pl/CappySandLab](https://app.cappysoft.pl/CappySandLab/) albo otwórz `index.html` lub jednoplikową wersję `dist/CappySandLab.html`.

## Co jest w środku

- **Piaskownica**: 65 substancji, 59 reakcji i 32 przemiany pod wpływem ciepła, ognia, prądu lub wybuchu, temperatura na całej tablicy, 8 gotowych scenek, kapibara, ślimaki, jeże, ryby, pszczoły i dżdżownice.
- **29 zadań** w sześciu działach: ciecze i gęstość, ogień i ciepło, reakcje chemiczne, życie, prąd i wybuchy, zagadki. Gwiazdki zależą od liczby zużytych pikseli, nie od pośpiechu. Czas rusza dopiero z pierwszym ruchem, a każdy ruch można cofnąć.
- **Zeszyt odkryć**: każda nowa reakcja na tablicy dopisuje się razem z krótkim wyjaśnieniem i równaniem.
- **Pod lupą**: właściwości wskazanego piksela i reguła, która właśnie zadziałała. Do tego termowizja i wykres ilości substancji w czasie z eksportem CSV.
- **Reguły świata**: edytor reakcji ułożony jak zdanie („Gdy A dotknie B…”) z próbą na żywo oraz edytor substancji.
- **Rysunek z CappyPixela**: import PNG z przypisaniem kolorów do substancji.
- **Zapis** do pliku albo do linku. Cały świat mieści się w adresie, nic nie trafia na serwer.

## Dla nauczyciela

1. Ułóż planszę w piaskownicy.
2. W zakładce **Reguły → Zadanie dla klasy** wpisz polecenie, cel, limit pikseli i wybierz słoiki.
3. Wyślij klasie link.

Reguła z zaznaczonym „Ukryj przed uczniami” zamienia zadanie w zagadkę: uczniowie odkrywają ją doświadczeniami i sprawdzają swoją odpowiedź.

To model uproszczony, nie instrukcja doświadczeń. Piksele nie mają prawdziwej masy ani ciśnienia, a reakcje biegną szybciej niż w rzeczywistości.

## Cała klasa z telefonami (dodatek)

W zakładce **Klasa** otwórz pokój, pokaż kod QR i wybierz jedno z 29 zadań. Każdy telefon dostaje własną tablicę. Wspólny ekran pokazuje, ile osób ma rozwiązanie i na ile gwiazdek, bez nazwisk i bez rankingu. Przycisk **Zakończ i omów** odsłania wyjaśnienie oraz do sześciu różnych rozwiązań. Własne zadanie wyślesz z zakładki **Reguły → Zadanie dla klasy**.

Pokój wymaga internetu, ale nie kont ani nazwisk: pseudonimy są losowane. Po odświeżeniu strony wspólny ekran i telefony wracają do pokoju. Bez pokoju gra działa jak dotąd, także bez sieci. Kod: `js/room.js`, `css/room.css` i `js/kapi-room.js` (kopia modułu CappyRoom, nie zmieniać tutaj). Testy: `node tools/room-test.js` (potrzebny Chrome lub Edge).

## Klawisze

| Klawisz | Działanie |
| --- | --- |
| Spacja, `.` | start lub pauza, jeden krok |
| `Z`, `R` | cofnij, od nowa |
| `[` `]`, kółko myszy | wielkość pędzla |
| `1`–`9` | słoiki |
| `E` `L` `T` `K` `M` | gąbka, lupa, termowizja, kapibara, dźwięk |
| strzałki i Enter | malowanie bez myszy (po kliknięciu tablicy) |

## Budowa

Czysty HTML, CSS i JavaScript, bez bibliotek.

| Plik | Zawartość |
| --- | --- |
| `js/data.js` | substancje, reakcje i ich opisy |
| `js/engine.js` | silnik: automat komórkowy 160×100, ciepło, reakcje, kapibara (bez DOM) |
| `js/levels.js` | zadania i sprawdzanie celów |
| `js/render.js`, `js/sound.js` | rysowanie i dźwięki tworzone w locie |
| `js/io.js` | plik, link, import PNG, sprawdzanie danych z zewnątrz |
| `js/app.js`, `js/pages.js` | gra, strony i okna |
| `tools/test.js` | testy silnika i automatyczne przejście zadań na 3 gwiazdki |
| `tools/bundle.js`, `tools/icon.js` | wersja w jednym pliku, ikona |

```
node tools/test.js
node tools/bundle.js
```

Teksty mają postać `'polski|english'`. Nowe zadanie to jeden wpis w `KS.LEVELS` i rozwiązanie w `tools/test.js`.

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappySandLab/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Licencja

[MIT](LICENSE). Przy tworzeniu kodu pomagała sztuczna inteligencja.

© 2026 [CappySoft.pl](https://cappysoft.pl)
