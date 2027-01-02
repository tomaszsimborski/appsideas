# Tomkowe pomysły

Tutaj eksploruję swoje pomysły. Każdy pomysł to osobny, samodzielny produkt
we własnym folderze. Strona główna (`index.html`) pokazuje je jako kafle z
podglądem, a kliknięcie kafla otwiera dany produkt.

**Na żywo:** <https://tomaszsimborski.github.io/appsideas/>
(GitHub Pages z gałęzi `Main`). Możesz też otworzyć `index.html` w Chrome
prosto z dysku.

## Pomysły

| Pomysł | Folder | Opis |
|---|---|---|
| Studio Kreatywne | [`studio/`](studio/) | Wejście do gier i publicznych aplikacji: spadające literki przechodzą w menu z ilustracjami. Nowa pozycja to jeden kafel w `studio/index.html` i obrazek 1280×800 w `studio/img/`. Bez kafla na stronie głównej. |
| Warsztat utworów | [`warsztat/`](warsztat/) | Centrum dowodzenia dla zespołu: utwory ze statusami (Motyw → Nagrane), docelowe tempo z metronomem, tekst / akordy / notatki, foldery z nagraniami z prób, riffami, inspiracjami ze Spotify i szkicami z DAW. Odtwarzacz pokazuje warstwy tekstowe, żeby śpiewać albo pisać do nagrania. |
| Licznik zdrowia Hero Realms | [`hero-life/`](hero-life/) | Licznik punktów życia dla dwóch graczy w stylu Authority, w barwach Hero Realms: ekran dzielony na pół, miecz (obrażenia) i serce (leczenie), wybór startowego zdrowia, imion, miejsc i kolorów, ekran zwycięzcy. |
| Wolne sale prób | [`sale-prob/`](sale-prob/) | Sprawdza grafiki 17 sal prób we Wrocławiu (Dźwiękówa, Plug&Play, Próbówka, Melodyka, Proste i Krzywe) i pokazuje, które są wolne w wybranym terminie. Grafiki pobiera GitHub Action uruchamiany ręcznie. |
| Beatbox to Drum Grid | [`beatbox-grid/`](beatbox-grid/) | Zamienia beatbox („tu” stopa, „ta” werbel, „ts” hi-hat) na siatkę perkusyjną, z metronomem i odliczaniem. |

## Jak dodać nowy pomysł

1. Utwórz folder, np. `moj-pomysl/`, z samodzielną aplikacją: własny
   `index.html` i to, czego potrzebuje. Bez wspólnego kodu między pomysłami,
   żeby każdy mógł żyć swoim życiem.
2. Dodaj podgląd na kafel: `moj-pomysl/preview.svg` (albo `.png`/`.jpg`) w
   proporcjach 16:10, np. 640×400.
3. Dodaj wpis na początku listy w [`ideas.js`](ideas.js): tytuł, opis, link,
   podgląd, tagi i datę.
4. W aplikacji dodaj link powrotny `<a href="../index.html">← Tomkowe pomysły</a>`.
5. Dopisz wiersz do tabeli powyżej.
