// Baza roślin ozdobnych i prac dla klimatu Polski.
// Zadanie: [miesiące, opis, powtarzalne?]. Powtarzalne odhacza się co miesiąc,
// zwykłe raz w roku. Nowe zadania dopisuj NA KOŃCU listy: kolejność jest
// częścią klucza odhaczonych prac.
const CATALOG = [
  // --- krzewy ---
  { id: 'hortensja-bukietowa', name: 'Hortensja bukietowa', latin: 'Hydrangea paniculata', group: 'krzew', color: '#e9c3cf', light: 'słońce lub półcień', water: 'duże', bloom: [7, 8, 9], tasks: [
    [[3, 4], 'Przytnij mocno zeszłoroczne pędy. Kwitnie na tegorocznych, więc cięcie jej służy.'],
    [[4, 5], 'Podsyp nawozem do hortensji i uzupełnij ściółkę.'],
    [[6, 7, 8], 'Podlewaj obficie w czasie suszy, najlepiej rano i pod krzew.', 1] ] },
  { id: 'hortensja-ogrodowa', name: 'Hortensja ogrodowa', latin: 'Hydrangea macrophylla', group: 'krzew', color: '#7f9bd8', light: 'półcień', water: 'duże', bloom: [6, 7, 8, 9], tasks: [
    [[4, 5], 'Zdejmij okrycie i usuń tylko suche kwiatostany oraz przemarznięte końcówki. Nie tnij mocno, bo zwykle kwitnie na zeszłorocznych pędach.'],
    [[5], 'Miej pod ręką włókninę: majowe przymrozki niszczą pąki.'],
    [[6, 7, 8], 'Podlewaj regularnie, szybko więdnie w upał.', 1],
    [[11], 'Okryj krzew włókniną i usyp kopczyk u podstawy.'] ] },
  { id: 'hortensja-krzewiasta', name: 'Hortensja krzewiasta', latin: 'Hydrangea arborescens', group: 'krzew', color: '#e6ecd2', light: 'półcień lub słońce', water: 'duże', bloom: [6, 7, 8, 9], tasks: [
    [[3], 'Przytnij pędy nisko nad ziemią. Kwitnie na tegorocznych.'],
    [[5, 6], 'Załóż podporę, jeśli kwiatostany kładą się po deszczu.'],
    [[6, 7, 8], 'Podlewaj w czasie suszy.', 1] ] },
  { id: 'roza-rabatowa', name: 'Róża rabatowa lub krzewiasta', latin: 'Rosa', group: 'roza', color: '#d6456f', light: 'słońce', water: 'średnie', bloom: [6, 7, 8, 9, 10], tasks: [
    [[3, 4], 'Rozgarnij kopczyki i przytnij, gdy zakwitnie forsycja. Zacznij od pędów martwych i chorych. Róże kwitnące raz w roku tnij dopiero po kwitnieniu.'],
    [[4], 'Podsyp nawozem do róż lub kompostem.'],
    [[6, 7, 8, 9], 'Usuwaj przekwitłe kwiaty i obejrzyj liście: czarna plamistość, mszyce.', 1],
    [[6, 7], 'Nawieź drugi raz po pierwszym kwitnieniu. Później nie dawaj już azotu.'],
    [[11], 'Usyp kopczyk z ziemi lub kompostu wokół podstawy.'] ] },
  { id: 'roza-pnaca', name: 'Róża pnąca', latin: 'Rosa', group: 'pnacze', color: '#e58aa4', light: 'słońce', water: 'średnie', bloom: [6, 7, 8, 9], tasks: [
    [[3, 4], 'Usuń martwe pędy i skróć boczne. Długie pędy przywiąż możliwie poziomo, zakwitną obficiej.'],
    [[4], 'Podsyp nawozem do róż lub kompostem.'],
    [[7, 8], 'Odmiany kwitnące raz przytnij po kwitnieniu. U pozostałych usuń przekwitłe kwiaty.'],
    [[11], 'Usyp kopczyk, a pędy osłoń od mroźnego wiatru.'] ] },
  { id: 'lilak', name: 'Lilak (bez)', latin: 'Syringa vulgaris', group: 'krzew', color: '#a98bd0', light: 'słońce', water: 'małe', bloom: [5], tasks: [
    [[6], 'Wytnij przekwitłe kwiatostany od razu po kwitnieniu. Uważaj na pąki tuż pod nimi.'],
    [[6, 7, 8], 'Usuwaj odrosty korzeniowe.', 1] ] },
  { id: 'forsycja', name: 'Forsycja', latin: 'Forsythia', group: 'krzew', color: '#f0c419', light: 'słońce', water: 'małe', bloom: [3, 4], tasks: [
    [[4, 5], 'Przytnij zaraz po kwitnieniu i wytnij najstarsze pędy przy ziemi.'] ] },
  { id: 'tawula', name: 'Tawuła japońska', latin: 'Spiraea japonica', group: 'krzew', color: '#d9739b', light: 'słońce', water: 'małe', bloom: [6, 7, 8], tasks: [
    [[3], 'Przytnij nisko, kwitnie na tegorocznych pędach.'],
    [[7, 8], 'Zetnij przekwitłe kwiatostany, często powtarza kwitnienie.'] ] },
  { id: 'budleja', name: 'Budleja Dawida', latin: 'Buddleja davidii', group: 'krzew', color: '#8a5bb5', light: 'słońce', water: 'małe', bloom: [7, 8, 9], tasks: [
    [[4], 'Przytnij nisko, gdy miną silne mrozy.'],
    [[7, 8, 9], 'Ścinaj przekwitłe wiechy, zakwitnie dłużej i się nie rozsieje.', 1],
    [[11], 'Usyp kopczyk u podstawy krzewu.'] ] },
  { id: 'rozanecznik', name: 'Różanecznik i azalia', latin: 'Rhododendron', group: 'krzew', color: '#c95aa0', light: 'półcień', water: 'duże', bloom: [5, 6], tasks: [
    [[4], 'Podsyp nawozem do roślin kwasolubnych i uzupełnij ściółkę z kory sosnowej.'],
    [[6], 'Wyłam przekwitłe kwiatostany, uważając na młode pąki obok.'],
    [[7, 8], 'Podlewaj w suszę, najlepiej deszczówką.', 1],
    [[10, 11], 'Podlej obficie przed mrozami, jeśli jesień jest sucha. Dotyczy zwłaszcza odmian zimozielonych.'] ] },
  { id: 'bukszpan', name: 'Bukszpan', latin: 'Buxus sempervirens', group: 'krzew', color: '#6f9a4b', light: 'półcień lub słońce', water: 'średnie', bloom: [], tasks: [
    [[4, 5, 6, 7, 8, 9], 'Zajrzyj do środka krzewu i szukaj oprzędu oraz zielonych gąsienic ćmy bukszpanowej.', 1],
    [[5, 6], 'Uformuj w pochmurny dzień, żeby liści nie spaliło słońce.'],
    [[8], 'Wykonaj ostatnie lekkie cięcie w roku.'] ] },
  { id: 'wrzos', name: 'Wrzos', latin: 'Calluna vulgaris', group: 'bylina', color: '#a8558f', light: 'słońce', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[3, 4], 'Przytnij tuż poniżej zeszłorocznych kwiatów, nie wchodząc w stare drewno.'],
    [[11, 12], 'Okryj gałązkami iglastymi w razie mrozu bez śniegu.'] ] },

  // --- drzewa, iglaki, pnącza ---
  { id: 'magnolia', name: 'Magnolia', latin: 'Magnolia', group: 'drzewo', color: '#ecb9cb', light: 'słońce, miejsce osłonięte', water: 'średnie', bloom: [4, 5], tasks: [
    [[4], 'Osłoń młodą magnolię włókniną, gdy zapowiadają przymrozek w czasie kwitnienia.'],
    [[5], 'Odśwież ściółkę. Nie przekopuj ziemi pod drzewem, bo korzenie są płytko.'],
    [[7, 8], 'Jeśli cięcie jest konieczne, zrób je teraz i oszczędnie.'] ] },
  { id: 'klon-palmowy', name: 'Klon palmowy', latin: 'Acer palmatum', group: 'drzewo', color: '#a8323e', light: 'półcień', water: 'średnie', bloom: [], tasks: [
    [[7, 8], 'Tnij tylko, gdy trzeba, i właśnie latem. Wiosną mocno „płacze” sokiem.'],
    [[6, 7, 8], 'Podlewaj w upały, brązowe brzegi liści to zwykle objaw suszy i wiatru.', 1],
    [[11], 'Okryj podstawę, a młode drzewko owiń włókniną.'] ] },
  { id: 'tuja', name: 'Żywotnik (tuja)', latin: 'Thuja', group: 'iglak', color: '#4d7a4f', light: 'słońce', water: 'średnie', bloom: [], tasks: [
    [[4], 'Podsyp nawozem do iglaków.'],
    [[5, 6], 'Przytnij żywopłot. Najpierw sprawdź, czy nie ma w nim ptasich gniazd.'],
    [[8], 'Wykonaj drugie, lekkie cięcie żywopłotu.'],
    [[10, 11], 'Podlej obficie przed zimą, jeśli jesień jest sucha.'] ] },
  { id: 'cis', name: 'Cis', latin: 'Taxus', group: 'iglak', color: '#31583f', light: 'słońce, półcień lub cień', water: 'średnie', bloom: [], tasks: [
    [[6], 'Uformuj po przyroście wiosennym. Sprawdź wcześniej, czy nie ma gniazd.'],
    [[8], 'Wykonaj drugie, lekkie cięcie.'],
    [[10, 11], 'Podlej przed zimą, jeśli jesień jest sucha.'] ] },
  { id: 'powojnik-pozny', name: 'Powojnik kwitnący latem', latin: 'Clematis, 3. grupa cięcia', group: 'pnacze', color: '#6a4fb3', light: 'słońce, korzenie w cieniu', water: 'duże', bloom: [6, 7, 8, 9], tasks: [
    [[3], 'Przytnij wszystkie pędy około 30–50 cm nad ziemią. Inne grupy powojników tnie się słabiej.'],
    [[4, 5], 'Podwiązuj młode pędy do podpory i nawieź.'],
    [[6, 7, 8], 'Podlewaj i osłaniaj podstawę ściółką lub niską byliną.', 1] ] },
  { id: 'powojnik-wczesny', name: 'Powojnik wielkokwiatowy wczesny', latin: 'Clematis, 2. grupa cięcia', group: 'pnacze', color: '#b25fa8', light: 'słońce, korzenie w cieniu', water: 'duże', bloom: [5, 6, 8], tasks: [
    [[3], 'Usuń tylko martwe i słabe pędy, resztę skróć lekko nad silnymi pąkami.'],
    [[4, 5], 'Podwiązuj młode pędy i nawieź.'],
    [[6, 7], 'Skróć pędy, które przekwitły. Może zakwitnąć drugi raz.'] ] },

  // --- byliny ---
  { id: 'lawenda', name: 'Lawenda wąskolistna', latin: 'Lavandula angustifolia', group: 'bylina', color: '#7d74c9', light: 'słońce', water: 'małe', bloom: [6, 7, 8], tasks: [
    [[4], 'Przytnij lekko zielone końcówki, nie wchodząc w zdrewniałe pędy.'],
    [[8], 'Zetnij kwiatostany po kwitnieniu razem z kawałkiem zielonych pędów.'],
    [[11], 'Młode rośliny osłoń gałązkami iglastymi. Bardziej od mrozu szkodzi im mokra ziemia.'] ] },
  { id: 'jezowka', name: 'Jeżówka', latin: 'Echinacea', group: 'bylina', color: '#c9568c', light: 'słońce', water: 'średnie', bloom: [7, 8, 9], tasks: [
    [[3], 'Zetnij zeszłoroczne łodygi przy ziemi.'],
    [[7, 8], 'Usuń część przekwitłych kwiatów, wydłuży to kwitnienie.'],
    [[10], 'Zostaw suche kwiatostany na zimę: to ozdoba i pokarm dla ptaków.'] ] },
  { id: 'rudbekia', name: 'Rudbekia', latin: 'Rudbeckia', group: 'bylina', color: '#e8a917', light: 'słońce', water: 'średnie', bloom: [7, 8, 9, 10], tasks: [
    [[3], 'Zetnij zeszłoroczne łodygi.'],
    [[4], 'Podziel stare, przerzedzone kępy.'],
    [[7, 8, 9], 'Usuwaj przekwitłe kwiaty.', 1] ] },
  { id: 'szalwia', name: 'Szałwia omszona', latin: 'Salvia nemorosa', group: 'bylina', color: '#5b4fb0', light: 'słońce', water: 'małe', bloom: [5, 6, 7, 9], tasks: [
    [[3], 'Zetnij suche pędy przy ziemi.'],
    [[6, 7], 'Przytnij nisko po pierwszym kwitnieniu, zwykle zakwitnie ponownie.'] ] },
  { id: 'kocimietka', name: 'Kocimiętka', latin: 'Nepeta', group: 'bylina', color: '#8f94d6', light: 'słońce', water: 'małe', bloom: [5, 6, 7, 8, 9], tasks: [
    [[3], 'Zetnij suche pędy przy ziemi.'],
    [[6, 7], 'Przytnij o połowę po pierwszej fali kwiatów, szybko się odnowi.'] ] },
  { id: 'bodziszek', name: 'Bodziszek', latin: 'Geranium', group: 'bylina', color: '#7a6fd0', light: 'słońce lub półcień', water: 'średnie', bloom: [5, 6, 7], tasks: [
    [[3], 'Usuń zeszłoroczne liście.'],
    [[7], 'Przytnij po kwitnieniu, wypuści świeże liście.'] ] },
  { id: 'piwonia', name: 'Piwonia chińska', latin: 'Paeonia lactiflora', group: 'bylina', color: '#e07a9e', light: 'słońce', water: 'średnie', bloom: [5, 6], tasks: [
    [[4, 5], 'Załóż obręcz podporową, zanim kwiaty się rozwiną.'],
    [[6], 'Usuń przekwitłe kwiaty, ale zostaw liście.'],
    [[9], 'To najlepszy czas na sadzenie i dzielenie. Pąki sadź płytko, około 3–5 cm pod ziemią.'],
    [[10, 11], 'Zetnij zaschnięte liście przy ziemi i usuń je, ograniczy to szarą pleśń.'] ] },
  { id: 'funkia', name: 'Funkia (hosta)', latin: 'Hosta', group: 'bylina', color: '#b9a5d6', light: 'półcień lub cień', water: 'duże', bloom: [7, 8], tasks: [
    [[4, 5, 6], 'Sprawdzaj wieczorem, czy nie ma ślimaków, zwłaszcza na młodych liściach.', 1],
    [[4], 'Podziel zbyt duże kępy, gdy pokażą się kły.'],
    [[10, 11], 'Usuń zaschnięte liście, bo zimują pod nimi ślimaki.'] ] },
  { id: 'zurawka', name: 'Żurawka', latin: 'Heuchera', group: 'bylina', color: '#b4504f', light: 'półcień', water: 'średnie', bloom: [5, 6, 7], tasks: [
    [[3, 4], 'Usuń brzydkie liście i dociśnij rośliny wypchnięte przez mróz.'],
    [[7], 'Wytnij przekwitłe pędy.'] ] },
  { id: 'floks', name: 'Floks wiechowaty', latin: 'Phlox paniculata', group: 'bylina', color: '#dd6fa9', light: 'słońce lub półcień', water: 'duże', bloom: [7, 8, 9], tasks: [
    [[5], 'Wytnij najsłabsze pędy z gęstych kęp, ograniczy to mączniaka.'],
    [[7, 8], 'Podlewaj pod korzeń, nie po liściach.', 1],
    [[10, 11], 'Zetnij pędy. Porażone mączniakiem usuń z ogrodu.'] ] },
  { id: 'liliowiec', name: 'Liliowiec', latin: 'Hemerocallis', group: 'bylina', color: '#eb8a3c', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7, 8], tasks: [
    [[3], 'Usuń zeszłoroczne liście.'],
    [[6, 7, 8], 'Obrywaj przekwitłe kwiaty i wycinaj puste pędy.', 1],
    [[9], 'Podziel stare kępy, które słabiej kwitną.'] ] },
  { id: 'rozchodnik', name: 'Rozchodnik okazały', latin: 'Hylotelephium spectabile', group: 'bylina', color: '#c75c78', light: 'słońce', water: 'małe', bloom: [8, 9, 10], tasks: [
    [[3], 'Zetnij suche kwiatostany, u podstawy są już młode rozety.'],
    [[5, 6], 'Skróć pędy o jedną trzecią, jeśli kępa zwykle się rozkłada.'] ] },
  { id: 'aster', name: 'Aster bylinowy (marcinek)', latin: 'Symphyotrichum', group: 'bylina', color: '#8c6cc8', light: 'słońce', water: 'średnie', bloom: [9, 10], tasks: [
    [[4], 'Podziel kępy co 2–3 lata, będą lepiej kwitły.'],
    [[6], 'Uszczknij wierzchołki pędów, roślina się zagęści.'],
    [[3], 'Zetnij zeszłoroczne pędy.'] ] },
  { id: 'ciemiernik', name: 'Ciemiernik', latin: 'Helleborus', group: 'bylina', color: '#b98aa5', light: 'półcień', water: 'średnie', bloom: [2, 3, 4], tasks: [
    [[2], 'Wytnij stare, plamiste liście, odsłonisz pąki i ograniczysz choroby.'],
    [[9], 'Dobry czas na sadzenie. Wybierz mu stałe miejsce, bo nie lubi przesadzania.'] ] },

  // --- trawy ---
  { id: 'miskant', name: 'Miskant chiński', latin: 'Miscanthus sinensis', group: 'trawa', color: '#c9a78a', light: 'słońce', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[3], 'Zetnij nisko, zanim ruszą nowe źdźbła.'],
    [[4, 5], 'Teraz sadź i dziel kępy. Jesienne sadzenie jest ryzykowne.'],
    [[11], 'Zwiąż kępę na zimę, a młode rośliny okryj u podstawy.'] ] },
  { id: 'rozplenica', name: 'Rozplenica japońska', latin: 'Pennisetum alopecuroides', group: 'trawa', color: '#b58f7a', light: 'słońce', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[3, 4], 'Zetnij suche liście kilkanaście centymetrów nad ziemią. Nie martw się, że rusza późno.'],
    [[11], 'Zwiąż kępę i okryj podstawę ściółką.'] ] },
  { id: 'trzcinnik', name: 'Trzcinnik ostrokwiatowy', latin: 'Calamagrostis × acutiflora', group: 'trawa', color: '#cdb06f', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7, 8], tasks: [
    [[2, 3], 'Zetnij wcześnie, to jedna z pierwszych traw, które ruszają.'],
    [[4], 'Podziel zbyt duże kępy.'] ] },

  // --- cebulowe i bulwiaste ---
  { id: 'tulipan', name: 'Tulipan', latin: 'Tulipa', group: 'cebulowe', color: '#e2483d', light: 'słońce', water: 'średnie', bloom: [4, 5], tasks: [
    [[5], 'Usuń przekwitłe kwiaty, ale liście zostaw, aż zżółkną.'],
    [[6, 7], 'Wykop cebule odmian ogrodowych po zżółknięciu liści i przechowaj w suchym miejscu.'],
    [[10, 11], 'Posadź cebule na głębokość trzykrotnej wysokości cebuli.'] ] },
  { id: 'narcyz', name: 'Narcyz', latin: 'Narcissus', group: 'cebulowe', color: '#f3d13b', light: 'słońce lub półcień', water: 'średnie', bloom: [3, 4], tasks: [
    [[4, 5], 'Usuń przekwitłe kwiaty, a liście zostaw do zaschnięcia.'],
    [[9], 'Posadź cebule, żeby zdążyły się ukorzenić.'] ] },
  { id: 'krokus', name: 'Krokus', latin: 'Crocus', group: 'cebulowe', color: '#9364c4', light: 'słońce', water: 'małe', bloom: [2, 3], tasks: [
    [[9, 10], 'Posadź bulwy na głębokość około 5–8 cm.'],
    [[4], 'Nie koś trawnika z krokusami, dopóki ich liście nie zżółkną.'] ] },
  { id: 'czosnek', name: 'Czosnek ozdobny', latin: 'Allium', group: 'cebulowe', art: 'kula', color: '#9b5fc0', light: 'słońce', water: 'małe', bloom: [5, 6], tasks: [
    [[6, 7], 'Zostaw suche kule jako ozdobę albo zetnij, jeśli nie chcesz siewek.'],
    [[9, 10], 'Posadź cebule wśród bylin, które zasłonią żółknące liście.'] ] },
  { id: 'dalia', name: 'Dalia', latin: 'Dahlia', group: 'cebulowe', art: 'bylina', color: '#c2304f', light: 'słońce', water: 'duże', bloom: [7, 8, 9, 10], tasks: [
    [[1, 2], 'Sprawdź karpy w przechowalni. Wytnij gnijące, zaschnięte lekko zwilż.'],
    [[5], 'Posadź karpy do gruntu i od razu wbij paliki. Młode pędy chroń przed przymrozkiem.'],
    [[7, 8, 9], 'Ścinaj przekwitłe kwiaty i podlewaj.', 1],
    [[10, 11], 'Wykop karpy po pierwszym przymrozku, osusz i przechowaj w chłodzie bez mrozu.'] ] },

  // --- trawnik ---
  { id: 'trawnik', name: 'Trawnik', latin: '', group: 'trawnik', color: '#79a644', light: 'słońce lub półcień', water: 'duże', bloom: [], tasks: [
    [[4], 'Wygrab filc, wykonaj wertykulację i dosiej puste miejsca.'],
    [[4, 5], 'Podsyp nawozem wiosennym.'],
    [[4, 5, 6, 7, 8, 9, 10], 'Koś regularnie, za każdym razem najwyżej jedną trzecią wysokości. W upały zostaw wyższy.', 1],
    [[9, 10], 'Podsyp nawozem jesiennym z potasem, bez dużej ilości azotu.'],
    [[10, 11], 'Zgrab liście z trawnika i rozłóż je pod krzewami.'] ] },
];

// Prace niezależne od posadzonych roślin (indeks = miesiąc).
const GENERAL = {
  1: ['Obejrzyj zdjęcia z lata i zaplanuj zmiany na rabatach.', 'Strząśnij ciężki, mokry śnieg z iglaków i krzewów zimozielonych.'],
  2: ['Wyczyść budki lęgowe przed sezonem.', 'Naostrz i odkaź sekatory.'],
  3: ['Posprzątaj rabaty stopniowo, w cieplejsze dni. W łodygach zimują owady.', 'Rozłóż kompost na rabatach.'],
  4: ['Posadź i podziel byliny.', 'Wyrwij młode chwasty, zanim się rozsieją.'],
  5: ['Po połowie maja wystaw rośliny wrażliwe na mróz.', 'Wyściółkuj rabaty, póki ziemia jest wilgotna.'],
  6: ['Zrób zdjęcia rabat w pełni kwitnienia, przydadzą się zimą do planowania.', 'Podlewaj rzadziej, a obficie, najlepiej rano.'],
  7: ['Uzupełnij wodę w poidełku dla ptaków i owadów.', 'Zanotuj, które miejsca na rabatach są puste lub przesuszone.'],
  8: ['Zamów cebule kwiatów wiosennych.', 'Zbierz nasiona ulubionych roślin.'],
  9: ['Posadź byliny i krzewy z doniczek, ziemia jest jeszcze ciepła.', 'Zacznij sadzić cebule kwiatów wiosennych.'],
  10: ['Posadź drzewa i krzewy z odkrytym korzeniem, gdy zrzucą liście.', 'Zostaw w kącie stertę liści dla jeży.'],
  11: ['Zakręć i opróżnij instalację wodną w ogrodzie.', 'Schowaj donice, które nie są mrozoodporne.'],
  12: ['Dokarmiaj ptaki regularnie, jeśli już zaczniesz.', 'Wyczyść narzędzia i zabezpiecz je przed rdzą.'],
};

const CHANNELS = [
  { name: 'Marta Potoczek', url: 'https://www.youtube.com/@martapotoczek' },
  { name: 'AGA GARDEN', url: 'https://www.youtube.com/@AGAGARDEN' },
  { name: 'Witold Pelczar', url: 'https://www.youtube.com/@witold.pelczar' },
  { name: 'Hubert Lamański', url: 'https://www.youtube.com/@HubertLama%C5%84ski' },
  { name: 'Katarzyna Bellingham', url: 'https://www.youtube.com/@katarzynabellingham3991' },
];
