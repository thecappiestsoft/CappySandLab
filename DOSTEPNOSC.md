# Dostępność – CappySandLab

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 0 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony zmienia się razem z przełącznikiem PL/EN (3.1.1)
- [x] Link „Przejdź do treści”, `<main>`, nagłówek główny i tytuł strony z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Po przerysowaniu ekranu fokus klawiatury zostaje na miejscu, a po zmianie ekranu przechodzi na treść (2.4.3)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Szerokość 320 px (powiększenie 400%) i zwiększone odstępy tekstu bez przewijania strony w bok (1.4.10, 1.4.12)
- [x] Pędzel, soczewka, słoiki i symulacja działają z klawiatury: strzałki przesuwają celownik, Enter sypie (2.1.1)
- [x] Skróty literowe i cyfrowe można wyłączyć przyciskiem w stopce (2.1.4)
- [x] Symulację można zatrzymać i puścić krok po kroku (2.2.2)
- [x] Poziomy nie mają limitu czasu, można cofać ruchy (2.2.1, 3.3.4)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.
- [ ] Opis słowami tego, co dzieje się na planszy (1.1.1): po ruchu lub po zatrzymaniu, na przykład ile jest wody, piasku i pary.

## Znane ograniczenia

- Okno pokoju z kodem pochodzi ze wspólnego silnika CappyRoom i ma osobny przegląd.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
