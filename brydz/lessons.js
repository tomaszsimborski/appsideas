// Treść samouczka. Ręce zapisane są jako piki.kiery.kara.trefle, figury A K Q J T.
// Kroki: say (opowieść), quiz (wybór), tap (wskaż kartę), bid (wybierz odzywkę),
// count (policz punkty losowej ręki), play (małe zadanie przy stole), deal (pełne rozdanie z trenerem).
(function (root) {
  const RK = '23456789TJQKA', SU = { s: 3, h: 2, d: 1, c: 0 };
  const hand = t => t.split('.').flatMap((p, i) => [...p].map(r => (3 - i) * 13 + RK.indexOf(r)));
  const cd = t => SU[t[0]] * 13 + RK.indexOf(t[1]);              // 'sA' to as pik
  const yes = (t, f) => ({ t, ok: true, f }), no = (t, f) => ({ t, f });

  const LESSONS = [
    { id: 'lewa', title: 'Pary i lewy', sub: 'O co chodzi w tej grze', steps: [
      { k: 'say', show: { seats: 1 }, x: 'W brydża gra się w cztery osoby, w dwóch parach. Naprzeciwko Ciebie siedzi partner, czyli ja. Po bokach siedzą przeciwnicy.' },
      { k: 'say', show: { hand: 'AK53.T94.AQ.K762' }, x: 'Każdy dostaje 13 kart. Są cztery kolory: piki ♠, kiery ♥, kara ♦ i trefle ♣. Najwyższy jest as, potem król, dama, walet, dziesiątka i tak dalej do dwójki.' },
      { k: 'say', show: { trick: ['s6', 's9', 'sK', 's3'], from: 3, win: 1 }, x: 'Gracze po kolei, zgodnie z ruchem wskazówek zegara, kładą po jednej karcie. Te cztery karty to lewa. Bierze ją najwyższa karta w kolorze, od którego zaczęła się lewa. Tu lewę bierze król pik.' },
      { k: 'tap', trick: ['h5', 'hJ', 'hQ', 'h8'], from: 3, ok: ['hQ'], x: 'Zbyszek wychodzi w ♥5. Dotknij karty, która bierze tę lewę.', good: 'Tak, dama kier jest tu najwyższa.', bad: 'Poszukaj najwyższego kiera.' },
      { k: 'say', show: { trick: ['d7', 'dT', 'cA', 'd4'], from: 3, win: 1 }, x: 'Trzeba dokładać do koloru wyjścia, jeśli się go ma. Kto go nie ma, kładzie cokolwiek, ale taka karta lewy nie bierze. Krysia zrzuca asa trefl i nic z tego nie ma: lewa jest moja, za ♦10.' },
      { k: 'tap', trick: ['c9', 'c4', 'cK'], from: 3, hand: 'K86.Q632.AJ5.A72', ok: ['cA', 'c7', 'c2'], x: 'Teraz Twój ruch. Zbyszek wychodzi w trefle. Dotknij karty, którą wolno Ci położyć.', good: { cA: 'Świetnie: wolno, a do tego as bierze lewę.', '*': 'Wolno, bo to trefl. As trefl wziąłby jednak tę lewę.' }, bad: 'Masz trefle, więc musisz dołożyć trefla.' },
      { k: 'play', N: '32.A..', S: 'AK.3..', E: 'QJ.K..', W: 'T9.Q..', tr: 4, goal: 3, x: 'Czas zagrać. Grasz swoimi kartami i moimi na zmianę. Kto weźmie lewę, ten zaczyna następną. Weź wszystkie 3 lewy.', good: 'Trzy lewy! Jedną z nich bierze as leżący po mojej stronie.', bad: 'Twój ♠K też bierze lewę. Kiedy zagrasz kiera do mojego asa, wychodzisz już z mojej ręki.' },
    ] },
    { id: 'atu', title: 'Atuty', sub: 'Kolor, który bije inne', steps: [
      { k: 'say', show: { trick: ['dK', 'd5', 's2', 'd9'], from: 3, win: 1, atu: 3 }, x: 'Jeden kolor może być atutem. Kto nie ma koloru wyjścia, może przebić atutem, a najniższy atut bije nawet króla czy asa. Tu atutem są piki, więc ♠2 bierze lewę.' },
      { k: 'tap', trick: ['hA', 'h7', 'c3', 's4'], from: 0, atu: 3, ok: ['s4'], x: 'Atutem są piki. Kto bierze tę lewę?', good: 'Tak. Mały atut wystarcza na asa.', bad: 'Trefl nie jest kolorem wyjścia ani atutem. Szukaj pika.' },
      { k: 'tap', trick: ['c8', 'h5', 'cA', 'hJ'], from: 1, atu: 2, ok: ['hJ'], x: 'Atutem są kiery. Są tu dwa atuty. Który bierze?', good: 'Dobrze. Gdy leży kilka atutów, wygrywa najwyższy z nich.', bad: 'Atuty biją trefle, a z dwóch atutów lepszy jest wyższy.' },
      { k: 'quiz', o: [no('Zawsze, kiedy zechcę', 'Najpierw trzeba dołożyć do koloru, jeśli się go ma.'), yes('Gdy nie mam koloru wyjścia', 'Tak. Możesz wtedy przebić, ale nie musisz.'), no('Tylko w ostatniej lewie', 'Nie, w każdej lewie, w której brakuje Ci koloru wyjścia.')], x: 'Kiedy wolno przebić atutem?' },
      { k: 'play', N: '43...5', S: '.2.A.A', E: 'Q..Q.K', W: 'A..K.4', tr: 2, led: ['sA'], from: 3, goal: 3, x: 'Atutem są kiery. Zbyszek wychodzi asem pik, a Ty nie masz pików. Weź wszystkie 3 lewy.', good: 'Przebitka i dwa asy. O to chodzi w atutach.', bad: 'Nie wyrzucaj asa. Przebij ♠A swoim małym kierem.' },
      { k: 'say', x: 'Można też grać bez atutów. Nazywa się to BA. Wtedy liczy się tylko kolor wyjścia i nic nie da się przebić.' },
    ] },
    { id: 'kontrakt', title: 'Kontrakt', sub: 'Ile lew obiecujesz', steps: [
      { k: 'say', x: 'Przed grą jest licytacja. Obie pary mówią, ile lew wezmą i co będzie atutem. Najwyższa zapowiedź zostaje kontraktem.' },
      { k: 'say', x: 'Do liczby w odzywce zawsze dodajesz sześć. 1♠ znaczy: weźmiemy 6 + 1, czyli 7 lew, a atutem będą piki. 3BA to 9 lew bez atutów.' },
      { k: 'quiz', x: 'Ile lew trzeba wziąć, żeby wygrać 4♥?', o: [no('4', 'Do liczby z odzywki dodaj sześć.'), no('9', 'Prawie. 6 + 4 to 10.'), yes('10', 'Tak, 6 + 4 = 10.')] },
      { k: 'say', show: { ladder: 1 }, x: 'Każda odzywka musi być wyższa od poprzedniej. Na tym samym szczeblu miana rosną tak: trefle, kara, kiery, piki, a najwyżej BA. Po 1♠ możesz więc powiedzieć 1BA, ale na trefle trzeba już wejść na 2♣.' },
      { k: 'quiz', x: 'Ostatnia odzywka to 2♥. Która jest teraz dozwolona?', o: [no('2♦', 'Kara są niższe od kierów, trzeba by powiedzieć 3♦.'), yes('2♠', 'Tak, piki są wyższe od kierów.'), no('1BA', 'To niższy szczebel. Trzeba by 2BA.')] },
      { k: 'say', x: 'Kto nie chce licytować wyżej, mówi pas. Trzy pasy po kolei kończą licytację. Jeśli para nie weźmie tylu lew, ile obiecała, ma wpadkę i punkty dostają przeciwnicy.' },
      { k: 'quiz', x: 'Gramy 3BA i bierzemy 8 lew. Co się stało?', o: [no('Wygrywamy', 'Do 3BA trzeba 9 lew.'), yes('Wpadka bez jednej', 'Tak. Brakuje jednej lewy do dziewięciu.'), no('Wpadka bez trzech', 'Trzeba było 9 lew, a jest 8.')] },
    ] },
    { id: 'dziadek', title: 'Rozgrywający i dziadek', sub: 'Kto gra którą ręką', steps: [
      { k: 'say', show: { auction: [2, ['1♥', 'pas', '2♥', 'pas', '4♥', 'pas', 'pas', 'pas']] }, x: 'Rozgrywa ten z wygrywającej pary, kto pierwszy powiedział kolor kontraktu. Tutaj Ty mówisz 1♥, więc Ty rozgrywasz 4♥.' },
      { k: 'quiz', show: { auction: [0, ['1♠', 'pas', '2♠', 'pas', '4♠', 'pas', 'pas', 'pas']] }, x: 'Licytację zaczyna Halina. Kto rozgrywa 4♠?', o: [yes('Partner, czyli Halina', 'Tak, bo to partner pierwszy powiedział piki.'), no('Ty', 'Twoje 2♠ było drugie. Piki pierwszy powiedział partner.'), no('Krysia', 'Krysia tylko pasuje.')] },
      { k: 'say', show: { seats: 1 }, x: 'Pierwszą kartę, czyli wist, kładzie gracz po lewej ręce rozgrywającego. Dopiero potem partner rozgrywającego wykłada wszystkie karty na stół. Nazywa się go dziadkiem.' },
      { k: 'quiz', show: { seats: 1 }, x: 'Rozgrywasz Ty. Kto wistuje?', o: [yes('Zbyszek, z lewej', 'Tak, zawsze gracz po lewej ręce rozgrywającego.'), no('Krysia, z prawej', 'Wistuje strona lewa, nie prawa.'), no('Partner', 'Partner będzie dziadkiem i wyłoży karty.')] },
      { k: 'say', x: 'Rozgrywający gra kartami z obu rąk, swojej i dziadka. Obrońcy widzą swoje karty i stół. Karta ze stołu musi pójść z tej ręki, na którą wypada kolej.' },
      { k: 'play', N: 'A2.32..', S: '43.AK..', E: 'K5.QJ..', W: 'QJ.T9..', tr: 4, led: ['sQ'], from: 3, goal: 3, x: 'Grasz BA, Zbyszek wistuje damą pik. Grasz ze stołu, potem z ręki. Weź 3 lewy.', good: 'Dobrze: as ze stołu i dwie lewy kierowe z ręki.', bad: 'Połóż ze stołu asa pik, a potem zagraj kiera do swojej ręki.' },
    ] },
    { id: 'punkty', title: 'Siła ręki', sub: 'Punkty i skład', steps: [
      { k: 'say', x: 'Zanim coś powiesz, policz siłę ręki w punktach (PC): as 4, król 3, dama 2, walet 1. W całej talii jest 40 punktów, więc przeciętna ręka ma 10.' },
      { k: 'count', x: 'Ile punktów ma ta ręka?' }, { k: 'count', x: 'Jeszcze jedna. Ile tu jest punktów?' }, { k: 'count', x: 'I ostatnia. Ile teraz?' },
      { k: 'say', show: { hand: 'KJ5.A84.Q972.K63' }, x: 'Ważny jest też skład, czyli długości kolorów. Ta ręka ma układ 4-3-3-3. Jest zrównoważona: nie ma singla ani renonsu, a najwyżej jeden kolor ma dwie karty. Taka ręka lubi grę w BA.' },
      { k: 'quiz', show: { hand: 'AQJ764.3.KQ5.J82' }, x: 'Czy ta ręka jest zrównoważona?', o: [no('Tak', 'Policz kiery: jest tylko jeden, czyli singel.'), yes('Nie', 'Dobrze. Ma singla i sześć pików, więc woli grać w piki.')] },
      { k: 'say', x: 'Zapamiętaj dwie liczby. Około 25 punktów w parze wystarcza zwykle na dograną, czyli 3BA, 4♥ albo 4♠. Około 33 punktów wystarcza na szlemika, czyli 12 lew.' },
      { k: 'quiz', x: 'Masz 13 PC, a partner pokazuje co najmniej 12. Na co was stać?', o: [no('Na częściówkę', 'Razem macie co najmniej 25.'), yes('Na dograną', 'Tak, 13 + 12 = 25.'), no('Na szlemika', 'Do szlemika trzeba około 33.')] },
    ] },
    { id: 'otwarcie', title: 'Pierwsza odzywka', sub: 'Kiedy i czym otwierać', steps: [
      { k: 'say', x: 'Kto pierwszy powie coś innego niż pas, ten otwiera. Zwykle potrzeba na to 12 punktów, a z ładnym układem 11.' },
      { k: 'say', x: '1♥ i 1♠ obiecują co najmniej pięć kart w kolorze i 11–17 PC. 1BA to 15–17 PC i ręka zrównoważona.' },
      { k: 'bid', hand: 'AQJ64.K5.K83.742', ok: '1♠', opts: ['pas', '1♠', '1BA', '2♠'], x: 'Otwierasz. Co powiesz?', good: 'Tak: 13 PC i pięć pików.', bad: 'Policz punkty i poszukaj koloru z pięcioma kartami.' },
      { k: 'bid', hand: 'KQ5.A84.KQ72.J63', ok: '1BA', opts: ['pas', '1♦', '1BA', '3BA'], x: 'A z taką ręką?', good: 'Tak: 15 PC i układ 4-3-3-3.', bad: 'To ręka zrównoważona. Ile ma punktów?' },
      { k: 'bid', hand: 'K84.QJ752.Q6.J93', ok: 'pas', opts: ['pas', '1♥', '2♥', '1BA'], x: 'Pięć kierów, ale czy starczy siły?', good: 'Słusznie. Masz 9 PC, to za mało na otwarcie.', bad: 'Policz: król 3, dwie damy po 2, dwa walety po 1. To 9 PC. Słabe dwa wymaga za to sześciu kart.' },
      { k: 'say', x: 'Gdy nie masz pięciu kart w kierach ani pikach, zostają młodsze kolory. 1♦ to co najmniej cztery kara. 1♣ jest szczególne: to najczęściej 12–14 PC w ręce zrównoważonej, ale też każda ręka od 18 PC.' },
      { k: 'bid', hand: 'KJ5.AQ84.K7.8632', ok: '1♣', opts: ['pas', '1♣', '1♥', '1BA'], x: '13 PC, tylko cztery kiery. Co mówisz?', good: 'Tak. 1♣ mówi: mam 12–14 w składzie zrównoważonym albo coś silniejszego.', bad: 'Na 1♥ trzeba pięciu kart, a na 1BA 15 punktów.' },
      { k: 'bid', hand: 'A5.K4.AQJ63.J872', ok: '1♦', opts: ['1♣', '1♦', '1BA', '2♦'], x: 'A tutaj?', good: 'Tak: 15 PC, pięć kar, a skład nie jest zrównoważony.', bad: 'Najdłuższe są kara, a dwa kolory mają po dwie karty.' },
      { k: 'say', x: 'Jest też odzywka dla słabych: 2♦, 2♥ lub 2♠ to 6–10 PC i sześć kart w kolorze. Ma utrudnić życie przeciwnikom.' },
      { k: 'bid', hand: '75.KQJ964.83.T62', ok: '2♥', opts: ['pas', '1♥', '2♥', '3♥'], x: 'Co mówisz z taką ręką?', good: 'Tak: 6 PC i sześć ładnych kierów.', bad: 'Masz tylko 6 PC, ale za to sześć kierów.' },
    ] },
    { id: 'odpowiedz', title: 'Odpowiedź partnerowi', sub: 'Szukacie wspólnego koloru', steps: [
      { k: 'say', x: 'Najlepiej grać kolorem, w którym macie razem co najmniej osiem kart. To nazywa się fit. Gdy partner mówi 1♠, obiecuje pięć pików, więc wystarczą Ci trzy.' },
      { k: 'bid', hand: 'K84.J5.Q9732.K64', before: [0, ['1♠', 'pas']], ok: '2♠', opts: ['pas', '2♠', '3♠', '4♠'], x: 'Partner otwiera 1♠. Masz trzy piki. Co mówisz?', good: 'Tak: fit i 6–10 punktów.', bad: 'Masz fit i około 10 punktów. To prosty krok w górę.' },
      { k: 'bid', hand: '94.J8532.T64.Q73', before: [0, ['1♠', 'pas']], ok: 'pas', opts: ['pas', '1BA', '2♥', '2♠'], x: 'A teraz, znów po 1♠?', good: 'Tak. Poniżej 6 punktów pasujesz.', bad: 'Masz tylko 3 punkty.' },
      { k: 'bid', hand: 'KJ73.94.A852.Q64', before: [0, ['1♥', 'pas']], ok: '1♠', opts: ['pas', '1♠', '1BA', '2♥'], x: 'Partner mówi 1♥. Masz dwa kiery i cztery piki.', good: 'Tak. Pokazujesz piki, a partner musi mówić dalej.', bad: 'Fitu nie ma, ale możesz tanio pokazać swoje cztery piki.' },
      { k: 'bid', hand: 'Q84.K93.AJ72.Q65', before: [0, ['1BA', 'pas']], ok: '3BA', opts: ['pas', '2BA', '3BA', '6BA'], x: 'Partner mówi 1BA, czyli 15–17 PC. Dodaj swoje 12.', good: 'Tak: razem co najmniej 27, więc od razu dograna.', bad: '15 + 12 to 27, a do dogranej trzeba 25.' },
      { k: 'say', x: '1♣ partnera to pytanie o Twoją siłę, więc nie wolno spasować. Ze słabą ręką mówisz 1♦, nawet gdy nie masz kar. Od 7 punktów pokazujesz cztery kiery albo cztery piki.' },
      { k: 'bid', hand: '8653.T94.Q75.J82', before: [0, ['1♣', 'pas']], ok: '1♦', opts: ['pas', '1♦', '1♠', '1BA'], x: 'Partner mówi 1♣, a Ty masz 3 punkty.', good: 'Tak, 1♦ znaczy po prostu: mam słabą rękę.', bad: 'Pas odpada, a na piki trzeba 7 punktów.' },
      { k: 'bid', hand: 'A5.KT74.J863.Q92', before: [0, ['1♣', 'pas']], ok: '1♥', opts: ['pas', '1♦', '1♥', '1BA'], x: 'A teraz, po 1♣?', good: 'Tak: 10 punktów i cztery kiery.', bad: 'Masz ponad 7 punktów i czwórkę w kolorze starszym.' },
    ] },
    { id: 'ba', title: 'Rozgrywka bez atu', sub: 'Skąd wziąć lewy', steps: [
      { k: 'say', show: { two: ['A53.K72', 'K64.A95'] }, x: 'Zanim zagrasz pierwszą kartę ze stołu, policz pewne lewy. To te, które weźmiesz od razu, bez oddawania. Tu są cztery: as i król pik oraz as i król kier.' },
      { k: 'quiz', show: { two: ['AK4.32', 'Q53.A6'] }, x: 'Ile pewnych lew widzisz w tych rękach?', o: [no('3', 'Policz też damę pik, bo as i król są wasze.'), yes('4', 'Tak: ♠A, ♠K, ♠Q i ♥A.'), no('5', 'Króla kier nie macie.')] },
      { k: 'say', show: { two: ['.KQJ5', '.32'] }, x: 'Zwykle pewnych lew brakuje. Pierwszy sposób to wyrabianie: oddajesz jedną lewę na asa przeciwnika, a król, dama i walet stają się pewne.' },
      { k: 'play', N: '3..KQJ5.', S: 'A.A.32.A', E: 'KQJ..A9.', W: '.KQ.8.KQ', tr: 4, goal: 4, x: 'Weź 4 lewy z 5. Pomyśl, którym kolorem zacząć, zanim oddasz swoje asy.', good: 'Tak. Najpierw wyrabiasz kara, a asów pilnujesz na potem.', bad: 'Trzy asy to tylko trzy lewy. Zacznij od kar, póki asy zatrzymują przeciwników.' },
      { k: 'say', show: { two: ['.AQ', '.43'] }, x: 'Drugi sposób to impas. Masz asa i damę, a przeciwnik króla. Zagraj do damy. Jeśli król siedzi przed nią, dama weźmie lewę.' },
      { k: 'play', N: 'A.AQ..', S: '2.43..', E: 'Q.JT..', W: 'K.K9..', tr: 4, goal: 3, x: 'Weź wszystkie 3 lewy. Zbyszek ma króla kier.', good: 'Udany impas!', bad: 'Zagraj małego kiera z ręki. Gdy Zbyszek dołoży nisko, połóż damę.' },
      { k: 'say', x: 'Impas udaje się mniej więcej w połowie przypadków. Zawsze zagrywaj w stronę figury, którą chcesz wykorzystać.' },
    ] },
    { id: 'kolor', title: 'Rozgrywka w atu', sub: 'Atutowanie i przebitki', steps: [
      { k: 'say', x: 'Gdy grasz w kolor, przeciwnicy też mają kilka atutów i mogą nimi przebić Twoje asy. Dlatego często najpierw się atutuje, czyli gra atuty, aż im się skończą.' },
      { k: 'quiz', x: 'Macie razem osiem pików i to one są atutem. Ile pików mają przeciwnicy?', o: [no('4', 'W kolorze jest 13 kart.'), yes('5', 'Tak, 13 − 8 = 5. Tyle atutów trzeba ściągnąć.'), no('8', '13 − 8 daje mniej.')] },
      { k: 'play', N: '32.54..2', S: 'AK.AKQ..', E: '76.T9..J', W: '54.J..KQ', tr: 3, goal: 5, x: 'Atutem są piki. Weź wszystkie 5 lew.', good: 'Tak. Najpierw atuty, potem spokojnie kiery.', bad: 'Zbyszek ma mało kierów i przebija. Ściągnij najpierw atuty.' },
      { k: 'say', x: 'Jest ważny wyjątek. Gdy dziadek ma mało kart w jakimś kolorze, możesz przebić u niego swoje przegrywające karty. Zrób to, zanim atuty dziadka znikną.' },
      { k: 'play', N: '2.543..', S: 'AKQ...3', E: '5.AQ..Q', W: '4.K..AK', tr: 3, goal: 4, x: 'Atutem są piki. Masz przegrywającego trefla, a dziadek nie ma trefli. Weź wszystkie 4 lewy.', good: 'Mały atut dziadka wziął dodatkową lewę.', bad: 'Jeśli zagrasz atu, dziadek straci swoją dwójkę. Najpierw przebij trefla.' },
      { k: 'quiz', x: 'Kiedy odkładasz atutowanie na później?', o: [no('Nigdy', 'Czasem dziadek ma jeszcze coś do przebicia.'), yes('Gdy chcesz przebić coś u dziadka', 'Tak. Najpierw przebitki, potem atuty.'), no('Gdy mam same asy', 'Asy też można przebić, więc wtedy warto atutować.')] },
    ] },
    { id: 'obrona', title: 'Obrona', sub: 'Wist i współpraca', steps: [
      { k: 'say', x: 'Połowę rozdań spędzisz w obronie. Obrońcy też są parą i chcą, żeby kontrakt padł. Zaczyna się od wistu.' },
      { k: 'tap', hand: 'K4.QJT6.852.9743', ok: ['hQ'], x: 'Przeciwnicy grają 3BA, wistujesz Ty. Masz ładny sekwens, czyli figury po kolei. Wybierz kartę.', good: 'Tak. Z sekwensu wistuje się najwyższą.', bad: 'Poszukaj trzech kart po kolei i weź najwyższą z nich.' },
      { k: 'tap', hand: 'J4.K9752.Q83.T64', ok: ['h5'], x: 'Znów 3BA. Najdłuższe są kiery, ale bez sekwensu. Wtedy gra się czwartą kartę od góry. Która to?', good: 'Tak: K, 9, 7 i czwarta 5.', bad: 'Policz kiery od góry: K, 9, 7…' },
      { k: 'say', x: 'Przy grze w kolor dobry jest wist singlem, bo potem możesz przebić ten kolor. Pewny jest też wist asem, gdy masz również króla.' },
      { k: 'quiz', x: 'Rozgrywający wychodzi ze swojej ręki małą kartą, a Ty grasz jako drugi. Co zwykle robisz?', o: [yes('Dokładam nisko', 'Tak. Za Tobą gra jeszcze partner i on może wziąć lewę.'), no('Kładę najwyższą', 'Partner gra ostatni, więc szkoda figury.')] },
      { k: 'tap', trick: ['h3', 'h5'], from: 0, hand: 'Q72.KT4.J853.962', ok: ['hK'], x: 'Partner wistuje ♥3, a dziadek, czyli Krysia, dokłada ♥5. Grasz jako trzeci. Co kładziesz?', good: 'Tak. Trzecia ręka gra wysoko, żeby nie oddać tanio lewy.', bad: 'Partner liczy, że pomożesz. Trzecia ręka gra zwykle wysoko.' },
      { k: 'say', x: 'Dwie zasady na początek: druga ręka nisko, trzecia wysoko. A gdy bierzesz lewę, często warto odegrać kolor, w który wistował partner.' },
    ] },
    { id: 'wejscie', title: 'Gdy otwierają oni', sub: 'Wejście i kontra', steps: [
      { k: 'say', x: 'Gdy zaczną przeciwnicy, też możesz licytować. Wejście kolorem na szczeblu jednego to 8–17 PC i dobre pięć kart.' },
      { k: 'bid', hand: 'AQJ75.84.K63.952', before: [1, ['1♥']], ok: '1♠', opts: ['pas', '×', '1♠', '1BA'], x: 'Krysia otwiera 1♥. Co mówisz?', good: 'Tak: 10 PC i pięć ładnych pików.', bad: 'Masz dobre pięć pików i 10 PC.' },
      { k: 'say', x: 'Kontra ma dwa znaczenia. Na niskim szczeblu jest zwykle wywoławcza i mówi partnerowi: mam siłę na otwarcie i krótko w ich kolorze, wybierz swój.' },
      { k: 'bid', hand: 'KQ84.6.AJ73.K952', before: [1, ['1♥']], ok: '×', opts: ['pas', '×', '1♠', '2♦'], x: 'Znów 1♥ po prawej. Masz 13 PC i jednego kiera.', good: 'Tak. Partner wybierze któryś z pozostałych kolorów.', bad: 'Masz po cztery karty we wszystkich kolorach oprócz kierów. Pozwól wybrać partnerowi.' },
      { k: 'bid', hand: 'J74.Q952.K84.Q63', before: [1, ['1♠']], ok: 'pas', opts: ['pas', '×', '1BA', '2♥'], x: 'Krysia mówi 1♠. A teraz?', good: 'Słusznie. Pas to też dobra odzywka.', bad: 'Tylko 8 PC i żadnego długiego koloru.' },
      { k: 'quiz', x: 'A co znaczy kontra na wysoki kontrakt, na przykład 4♠?', o: [yes('Myślę, że go nie wygrają', 'Tak. Taka kontra jest karna i podnosi stawkę.'), no('Partnerze, wybierz kolor', 'Tak bywa na niskim szczeblu. Wysoko kontra jest zwykle karna.')] },
    ] },
    { id: 'zapis', title: 'Punkty za rozdanie', sub: 'Po co licytować dograną', steps: [
      { k: 'say', x: 'Za każdą lewę ponad sześć są punkty: 20 w ♣ i ♦, 30 w ♥ i ♠. W BA pierwsza daje 40, a każda następna 30.' },
      { k: 'quiz', x: 'Ile za same lewy daje wygrane 3BA?', o: [no('90', 'Pierwsza lewa w BA jest warta 40.'), yes('100', 'Tak: 40 + 30 + 30.'), no('120', '40 + 30 + 30 to mniej.')] },
      { k: 'say', x: 'Jeśli zapowiedziane lewy są warte co najmniej 100, to jest dograna i dostajesz dużą premię: 300, a po partii 500. Za mniejszy kontrakt premia to tylko 50.' },
      { k: 'quiz', x: 'Bierzecie 10 lew w piki. Co opłaca się zalicytować?', o: [no('2♠, bezpiecznie', 'Dostajecie wtedy 170, a za dograną 420.'), yes('4♠', 'Tak: 4 × 30 = 120 i premia 300, razem 420.')] },
      { k: 'say', x: 'Wpadka kosztuje 50 za każdą brakującą lewę, a po partii 100. Z kontrą dużo więcej. Dlatego ryzykuj dograną, gdy macie około 25 punktów, a poniżej tego graj nisko.' },
      { k: 'quiz', x: 'Macie razem 21 PC i fit w kierach. Jaki kontrakt jest rozsądny?', o: [yes('2♥', 'Tak, spokojna częściówka.'), no('4♥', 'Do dogranej brakuje około czterech punktów.'), no('6♥', 'Na szlemika trzeba około 33 PC.')] },
    ] },
    { id: 'rozdanie1', title: 'Całe rozdanie w piki', sub: 'Prawdziwy stół, z trenerem', steps: [
      { k: 'say', x: 'Pora usiąść do prawdziwego stołu. Zalicytuj i rozegraj całe rozdanie. Będę podpowiadać nad kartami, a przycisk „Pomóż” pokaże konkretny ruch.' },
      { k: 'deal', id: 'piki', x: 'To rozdanie nie wchodzi do zapisu, a Twoja zwykła gra poczeka. Możesz cofać ruchy, ile chcesz.' },
      { k: 'say', x: 'Po rozdaniu zajrzyj do „Zapytaj graczy”. Zapytaj tam, które Twoje zagrania kosztowały lewy.' },
    ] },
    { id: 'rozdanie2', title: 'Całe rozdanie bez atu', sub: 'Kontrakt 3BA, z trenerem', steps: [
      { k: 'say', x: 'Ostatnia lekcja. Tym razem zagrasz bez atutów. Zanim ruszysz, policz pewne lewy i sprawdź, czy wystarczy ich do dziewięciu.' },
      { k: 'deal', id: 'ba', x: 'Powodzenia! Jak poprzednio, to rozdanie jest poza zapisem.' },
      { k: 'say', x: 'Znasz już podstawy. Teraz wybierz „Bez końca” i spokojnych przeciwników w ustawieniach. Z każdym rozdaniem będzie łatwiej.' },
    ] },
  ];
  // [N, E, S, W], rozdaje S; boty przy prawidłowej licytacji pasują
  const DEALS = {
    piki: ['872.T643.AJT52.J', 'T.QJ952.86.86542', 'AKQJ95.8.Q93.KQ7', '643.AK7.K74.AT93'],
    ba: ['QJ6.Q875.QJT.A93', 'AK95.T42.6.JT765', '842.AK.AK983.Q82', 'T73.J963.7542.K4'],
  };
  const api = { LESSONS, DEALS, hand, cd };
  if (typeof module !== 'undefined') module.exports = api;
  root.Lessons = api;
})(typeof self !== 'undefined' ? self : globalThis);
