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

// Ryciny z domeny publicznej (Wikimedia Commons): [autor lub wydawnictwo, rok, źródło, pokrewny gatunek na rycinie (jeśli inny)].
// Plik: ryciny/<id gatunku>.jpg
const RYCINY = {
  'hortensja-bukietowa': ["John Weathers", '1903', "https://commons.wikimedia.org/wiki/File:Beautiful_flowering_trees_and_shrubs_for_British_and_Irish_gardens_(1903)_(20350314192).jpg"],
  'hortensja-ogrodowa': ["Philipp Franz von Siebold", '1870', "https://commons.wikimedia.org/wiki/File:Hydrangea_macrophylla_SZ52.png"],
  'hortensja-krzewiasta': ["William Curtis", '1799', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_437_(Volume_13,_1799).png"],
  'roza-rabatowa': ["Pierre-Joseph Redouté, „Choix des plus belles fleurs”", '1827', "https://commons.wikimedia.org/wiki/File:Choix_des_plus_belles_fleurs_(Plate_137)_(7851518482).jpg"],
  'roza-pnaca': ["„Curtis’s Botanical Magazine”", '1807', "https://commons.wikimedia.org/wiki/File:Curtis%27s_botanical_magazine_(10596290166).jpg"],
  'lilak': ["Louis van Houtte", '', "https://commons.wikimedia.org/wiki/File:Flore_des_serres_v14_237a.jpg"],
  'forsycja': ["Philipp Franz von Siebold", '1870', "https://commons.wikimedia.org/wiki/File:Forsythia_suspensa_SZ3.png"],
  'tawula': ["„Curtis’s Botanical Magazine”", '1860', "https://commons.wikimedia.org/wiki/File:Curtis%27s_botanical_magazine_(Tab._5164)_(9444610994).jpg"],
  'budleja': ["„Addisonia”, New York Botanical Garden", '1917', "https://commons.wikimedia.org/wiki/File:Addisonia_(PLATE_045)_(8577484520).jpg"],
  'rozanecznik': ["Franz Schmidt", '1800', "https://commons.wikimedia.org/wiki/File:%C3%96sterreichs_allgemeine_baumzucht_(10421864606).jpg"],
  'bukszpan': ["", '', "https://commons.wikimedia.org/wiki/File:Illustration_Buxus_sempervirens0.jpg"],
  'wrzos': ["", '', "https://commons.wikimedia.org/wiki/File:Illustration_Calluna_vulgaris0.jpg"],
  'magnolia': ["William Curtis", '1797', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_390_(Volume_11,_1797).png"],
  'klon-palmowy': ["Ishizaki Yūshi", '', "https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.822_-_Acer_palmatum_-_Y%C5%ABshi_Ishizaki_-_Cock_Blomhoff_Collection_-_pencil_drawing_-_water_colour.jpg"],
  'tuja': ["François André Michaux", '1819', "https://commons.wikimedia.org/wiki/File:NAS-156_Thuja_occidentalis.png"],
  'cis': ["", '', "https://commons.wikimedia.org/wiki/File:Illustration_Taxus_baccata0.jpg"],
  'powojnik-pozny': ["Pierre-Joseph Redouté, „Choix des plus belles fleurs”", '1827', "https://commons.wikimedia.org/wiki/File:Choix_des_plus_belles_fleurs_(Plate_126)_(7851509702).jpg"],
  'powojnik-wczesny': ["„Paxton’s Flower Garden”", '1853', "https://commons.wikimedia.org/wiki/File:Paxton%27s_flower_garden_(Plate_94)_(9256197852).jpg"],
  'lawenda': ["", '', "https://commons.wikimedia.org/wiki/File:Illustration_Lavandula_angustifolia0.jpg"],
  'jezowka': ["Sydenham Edwards", '1787', "https://commons.wikimedia.org/wiki/File:Echinacea_purpurea-1787.jpg"],
  'rudbekia': ["Jan Kops", '', "https://commons.wikimedia.org/wiki/File:Rudbeckia_hirta_%E2%80%94_Flora_Batava_%E2%80%94_Volume_v21.png"],
  'szalwia': ["Jan Kops", '', "https://commons.wikimedia.org/wiki/File:Salvia_sylvestris_%E2%80%94_Flora_Batava_%E2%80%94_Volume_v20.jpg"],
  'kocimietka': ["Johann Georg Sturm", '1796', "https://commons.wikimedia.org/wiki/File:Nepeta_cataria_Sturm24cleaned.jpg"],
  'bodziszek': ["Jan Kops", '', "https://commons.wikimedia.org/wiki/File:Geranium_pratense_%E2%80%94_Flora_Batava_%E2%80%94_Volume_v5.jpg"],
  'piwonia': ["William Clark", '1826', "https://commons.wikimedia.org/wiki/File:Flora_conspicua_(Pl._11)_(6046886444).jpg"],
  'funkia': ["Pierre-Joseph Redouté", '1802', "https://commons.wikimedia.org/wiki/File:Hemerocallis_japonica00.jpg"],
  'zurawka': ["„Edwards’ Botanical Register”", '1829', "https://commons.wikimedia.org/wiki/File:Edwards%27_botanical_register,_or,_Ornamental_flower-garden_and_shrubbery_.._(1829-1847)_(20984838619).jpg"],
  'floks': ["Augustine Dufour", '1837', "https://commons.wikimedia.org/wiki/File:Phlox_panicule.jpg"],
  'liliowiec': ["William Curtis", '1788', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_64_(Volume_2,_1788).png"],
  'rozchodnik': ["Johann Georg Sturm", '1796', "https://commons.wikimedia.org/wiki/File:Sedum_telephium_Sturm07043.jpg"],
  'aster': ["Sydenham Edwards", '1815', "https://commons.wikimedia.org/wiki/File:The_Botanical_register_consisting_of_coloured_figures_of_(1815)_(14586740797).jpg"],
  'ciemiernik': ["Ferdinand Graf", '1879', "https://commons.wikimedia.org/wiki/File:Die_Alpenpflanzen_nach_der_Natur_gemalt_(Page_10)_(7215933264).jpg"],
  'rozplenica': ["D. Bois", '1897', "https://commons.wikimedia.org/wiki/File:Favourite%20flowers%20of%20garden%20and%20greenhouse%20(8346055820).jpg"],
  'trzcinnik': ["Anne Pratt", '1858', "https://commons.wikimedia.org/wiki/File:The_British_grasses_and_sedges_(Pl._15)_(8514974345).jpg"],
  'tulipan': ["Hans-Simon Holtzbecker", '1649', "https://commons.wikimedia.org/wiki/File:Gc16_tulipa_gesneriana.jpg"],
  'narcyz': ["D. Bois", '1897', "https://commons.wikimedia.org/wiki/File:Favourite_flowers_of_garden_and_greenhouse_(8346029014).jpg"],
  'krokus': ["Louis van Houtte", '', "https://commons.wikimedia.org/wiki/File:Flore_des_Serres_v13_035a.jpg"],
  'czosnek': ["Pierre-Joseph Redouté", '1813', "https://commons.wikimedia.org/wiki/File:Allium_sphaerocephalon_-_Les_liliac%C3%A9es,_vol.7_p.391.jpg"],
  'dalia': ["D. Bois", '1897', "https://commons.wikimedia.org/wiki/File:Favourite_flowers_of_garden_and_greenhouse_(10574940876).jpg"],
  'trawnik': ["A. J. Łaszkariow", '1898', "https://commons.wikimedia.org/wiki/File:Raigras_eng.jpg"],
  'pigwowiec': ["Abraham Jacobus Wendel", '1868', "https://commons.wikimedia.org/wiki/File:WitteHeinrichFlora1868-035-Chaenomeles_speciosa.png"],
  'jasminowiec': ["D. W. Moody", '1855', "https://commons.wikimedia.org/wiki/File:The_American_Flora._Vol._3,_1855_-_pl._32_Philadelphus_coronarius_(10172209264).jpg"],
  'krzewuszka': ["Louis van Houtte", '', "https://commons.wikimedia.org/wiki/File:Flore_des_serres_v14_143a.jpg"],
  'kalina': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:63_Viburnum_opulus.jpg"],
  'pieciornik': ["Thomas Meehan", '1878', "https://commons.wikimedia.org/wiki/File:The_native_flowers_and_ferns_of_the_United_States_in_their_botanical,_horticultural_and_popular_aspects_(1878)_(14586920159).jpg"],
  'berberys': ["Charles F. Millspaugh", '1887', "https://commons.wikimedia.org/wiki/File:American_medicinal_plants;_-_an_illustrated_and_descriptive_guide_to_the_American_plants_used_as_homopathic_remedies_-_their_history,_preparation,_chemistry,_and_physiological_effects._(1887)_(18152990562).jpg", 'berberys zwyczajny'],
  'deren': ["Johan Carl Krauss", '1802', "https://commons.wikimedia.org/wiki/File:Cornus_alba_-_J._C._Krauss_-_t._4_(1802).png"],
  'oczar': ["„Addisonia”", '', "https://commons.wikimedia.org/wiki/File:Addisonia_(PLATE_098)_(8591358511).jpg"],
  'ketmia': ["Francisco Manuel Blanco", '1880–1883', "https://commons.wikimedia.org/wiki/File:Hibiscus_syriacus_Blanco2.346-cropped.jpg"],
  'wisnia-ozdobna': ["Katalog Yokohama Nursery", '1911', "https://commons.wikimedia.org/wiki/File:Descriptive_catalogue_of_the_Yokohama_Nursery_Co.,_Limited_(1911)_(20353590208).jpg"],
  'jablon-ozdobna': ["William Curtis", '1794', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_267_(Volume_8,_1794).png"],
  'jalowiec': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:497_Juniperus_communis.jpg"],
  'swierk': ["Ferdinand Bauer", '1803', "https://commons.wikimedia.org/wiki/File:A_description_of_the_genus_Pinus_(Tab._XXVI)_(7797070414).jpg"],
  'kosodrzewina': ["Anton Hartinger", '1882', "https://commons.wikimedia.org/wiki/File:Atlas_der_Alpenflora_(10424351484).jpg"],
  'glicynia': ["Abraham Jacobus Wendel", '1868', "https://commons.wikimedia.org/wiki/File:WitteHeinrichFlora1868-011-Wisteria_sinensis.png"],
  'hortensja-pnaca': ["Philipp Franz von Siebold", '1870', "https://commons.wikimedia.org/wiki/File:Hydrangea_anomala_ssp_petiolaris_SZ54.png"],
  'wiciokrzew': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:66_Lonicera_periclymenum.jpg"],
  'milin': ["„The North American Sylva”", '1865', "https://commons.wikimedia.org/wiki/File:The_North_American_sylva_(Pl._CIV)_(9152317140).jpg"],
  'winobluszcz': ["Charles F. Millspaugh", '1887', "https://commons.wikimedia.org/wiki/File:American_medicinal_plants_(Plate_40)_(6025953524).jpg"],
  'irys': ["Johann Georg Sturm", '1796', "https://commons.wikimedia.org/wiki/File:Iris_sambucina_Sturm55.jpg"],
  'ostrozka': ["„Edwards’s Botanical Register”", '1838', "https://commons.wikimedia.org/wiki/File:Edwards%27_botanical_register,_or,_Ornamental_flower-garden_and_shrubbery_.._(1829-1847)_(20986044188).jpg"],
  'lubin': ["„Botanical Register”", '1827', "https://commons.wikimedia.org/wiki/File:Lupinus_polyphyllus_Lindley_1827.jpg"],
  'naparstnica': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:566_Digitalis_purpurea.jpg"],
  'tawulka': ["Edward Step, „Favourite Flowers”", '1897', "https://commons.wikimedia.org/wiki/File:Favourite_flowers_of_garden_and_greenhouse_(10574948883).jpg"],
  'krwawnik': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:14_Achillea_millefolium.jpg", 'krwawnik pospolity'],
  'zawilec': ["„Curtis’s Botanical Magazine”", '1847', "https://commons.wikimedia.org/wiki/File:Curtis%27s_Botanical_Magazine,_Plate_4341_(Volume_73,_1847).png"],
  'przywrotnik': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:297_Alchemilla_vulgaris.jpg", 'przywrotnik pospolity'],
  'pierwiosnek': ["Otto Wilhelm Thomé", '1885', "https://commons.wikimedia.org/wiki/File:Illustration_Primula_veris0_clean.jpg"],
  'dzwonek': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:561_Campanula_persicifolia.jpg"],
  'bergenia': ["Edward Step, „Favourite Flowers”", '1897', "https://commons.wikimedia.org/wiki/File:Favourite_flowers_of_garden_and_greenhouse_(10574700006).jpg"],
  'barwinek': ["Jan Kops, „Flora Batava”", '', "https://commons.wikimedia.org/wiki/File:Vinca_minor_%E2%80%94_Flora_Batava_%E2%80%94_Volume_v6.jpg"],
  'floks-plozacy': ["William Clark", '1826', "https://commons.wikimedia.org/wiki/File:Flora_conspicua_(Pl._42)_(6046350039).jpg"],
  'konwalia': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:390_Convallaria_majalis.jpg"],
  'kostrzewa': ["Carl Axel Magnus Lindman", '1917–1926', "https://commons.wikimedia.org/wiki/File:443_Festuca_ovina,_Festuca_rubra.jpg", 'kostrzewa owcza'],
  'turzyca': ["Otto Wilhelm Thomé", '1885', "https://commons.wikimedia.org/wiki/File:Illustration_Carex_pendula0.jpg"],
  'lilia': ["Edward Step, „Favourite Flowers”", '1897', "https://commons.wikimedia.org/wiki/File:Favourite_flowers_of_garden_and_greenhouse_(8344984859).jpg"],
  'hiacynt': ["J. Eudes", '1929', "https://commons.wikimedia.org/wiki/File:Jacinthe-J.Eudes-07.JPG"],
  'szafirek': ["William Curtis", '1792', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_157_(Volume_5,_1792).png"],
  'przebisnieg': ["Jan Kops, „Flora Batava”", '', "https://commons.wikimedia.org/wiki/File:Galanthus_nivalis_%E2%80%94_Flora_Batava_%E2%80%94_Volume_v1.jpg"],
  'mieczyk': ["William Curtis", '1790', "https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_86_(Volume_3,_1790).png"],
};

// Rozpoznawanie po objawach: [nazwa, jak wygląda, co zrobić, gatunki (brak = wszystkie)].
const PROBLEMS = {
  przelanie: ['Za dużo wody', 'Liście żółkną i więdną, choć ziemia jest mokra.', 'Przestań podlewać, aż wierzchnia warstwa ziemi przeschnie. Sprawdź, czy woda nie stoi przy korzeniach, a w donicy czy odpływ jest drożny.'],
  susza: ['Za mało wody', 'Liście więdną lub mają suche, brązowe brzegi, a ziemia jest sucha.', 'Podlej obficie i powoli pod korzeń, rano albo wieczorem. Rozłóż ściółkę, żeby ziemia wolniej wysychała.'],
  maczniak: ['Mączniak prawdziwy', 'Biały, mączysty nalot na liściach i pędach.', 'Usuń porażone części i nie kompostuj ich. Podlewaj pod korzeń, przerzedź zbyt gęstą kępę. Przy silnym porażeniu użyj środka dopuszczonego do tej rośliny, zgodnie z etykietą.'],
  plamistosc: ['Czarna plamistość róż', 'Ciemne, nieregularne plamy z żółtą otoczką, liście opadają.', 'Zbierz i wyrzuć porażone liście, także te z ziemi. Nie mocz liści przy podlewaniu. Jeśli choroba wraca, użyj środka do róż zgodnie z etykietą.', ['roza-rabatowa', 'roza-pnaca']],
  mszyce: ['Mszyce', 'Skupiska drobnych owadów na młodych pędach, liście skręcone i lepkie.', 'Spłucz je silnym strumieniem wody i powtarzaj co kilka dni. Zostaw biedronki i ich larwy, bo zjadają mszyce.'],
  slimaki: ['Ślimaki', 'Duże, nieregularne dziury w liściach i błyszczący śluz.', 'Zbieraj ślimaki wieczorem lub po deszczu. Usuń wilgotne kryjówki obok rośliny, a młode liście osłoń.'],
  przedziorki: ['Przędziorki', 'Drobne jasne kropki na liściach i delikatna pajęczynka od spodu, często w upał.', 'Spłucz liście od spodu i podlej roślinę. Usuń najmocniej porażone liście i sprawdź ponownie po kilku dniach.'],
  chloroza: ['Chloroza, brak żelaza', 'Liście żółkną, ale nerwy zostają zielone.', 'Sprawdź odczyn ziemi. Hortensje i różaneczniki często źle pobierają żelazo, gdy ziemia jest zasadowa. Pomaga nawóz do roślin kwasolubnych z żelazem.'],
  mroz: ['Uszkodzenie przez mróz', 'Młode pędy lub pąki czernieją i więdną po zimnej nocy.', 'Poczekaj, aż ruszą zdrowe pąki, i dopiero wtedy wytnij martwe końcówki. Przed kolejnym przymrozkiem okryj roślinę włókniną.'],
  cma: ['Ćma bukszpanowa', 'Oprzęd w środku krzewu, ogryzione liście, zielone gąsienice w paski.', 'Zbierz gąsienice i usuń oprzęd, zaglądając głęboko w krzew. Przy większej liczbie użyj preparatu przeznaczonego na gąsienice, zgodnie z etykietą, i sprawdź ponownie po tygodniu.', ['bukszpan']],
};

Object.assign(PROBLEMS, {
  plesn: ['Szara pleśń', 'Kwiaty i pąki brązowieją, a w wilgotne dni pokrywa je szary, puszysty nalot.', 'Wytnij porażone kwiaty i pędy i wyrzuć je, nie na kompost. Podlewaj pod korzeń i przerzedź kępę, żeby szybciej obsychała.'],
  niekwitnie: ['Nie kwitnie', 'Roślina jest zielona i wygląda zdrowo, ale nie ma kwiatów.', 'Najczęstsze przyczyny to cięcie w złym terminie, za mało słońca, za dużo nawozu azotowego, przemarznięte pąki albo zbyt głębokie posadzenie. Sprawdź kalendarz prac i kartę „Sadzenie” w zakładce „Opieka”. Młode rośliny czasem potrzebują kilku lat.'],
  uwiad: ['Uwiąd powojnika', 'Całe pędy nagle więdną i czernieją, choć ziemia jest wilgotna.', 'Wytnij porażone pędy do zdrowej tkanki, nawet tuż przy ziemi, i wyrzuć je. Roślina często odbija z pąków pod ziemią, więc nie wykopuj jej od razu.', ['powojnik-pozny', 'powojnik-wczesny']],
  rdza: ['Rdza', 'Żółte plamki na wierzchu liści, a od spodu pomarańczowe lub brązowe, pylące kropki.', 'Usuń i wyrzuć porażone liście, także opadłe. Nie mocz liści przy podlewaniu. Przy silnym porażeniu użyj środka dopuszczonego do tej rośliny, zgodnie z etykietą.'],
  opuchlaki: ['Opuchlaki', 'Półokrągłe wycięcia na brzegach liści. Przy korzeniach mogą być białe, zgięte larwy.', 'Chrząszcze żerują nocą, więc zbieraj je wieczorem z latarką. Na larwy pomagają pożyteczne nicienie, podane do wilgotnej i ciepłej ziemi.'],
  gnicie: ['Gnicie korzeni', 'Korzenie są brązowe i miękkie, a roślina więdnie mimo mokrej ziemi.', 'Wykop roślinę, wytnij zgniłe korzenie i posadź ją w świeżej, przepuszczalnej ziemi. W donicy sprawdź odpływ. Podlewaj dopiero, gdy ziemia lekko przeschnie.'],
  zbita: ['Zbita ziemia', 'Po podlaniu woda długo stoi na powierzchni albo spływa na boki.', 'Spulchnij płytko ziemię wokół rośliny, nie uszkadzając korzeni. Dodaj kompostu i rozłóż ściółkę. Pod nowe rośliny przygotuj szerszy dołek.'],
});
// Części rośliny w asystencie „Zdrowie” i objawy, które przy nich widać.
const PARTS = {
  kwiaty: ['Kwiaty', ['plesn', 'niekwitnie', 'mszyce', 'mroz']],
  liscie: ['Liście', ['susza', 'przelanie', 'chloroza', 'maczniak', 'plamistosc', 'rdza', 'slimaki', 'przedziorki', 'opuchlaki', 'cma']],
  lodygi: ['Pędy', ['uwiad', 'mroz', 'mszyce', 'maczniak', 'cma', 'plesn']],
  cala: ['Cała roślina', ['susza', 'przelanie', 'uwiad', 'gnicie', 'mroz', 'niekwitnie']],
  szkodniki: ['Szkodniki', ['mszyce', 'slimaki', 'przedziorki', 'opuchlaki', 'cma']],
  ziemia: ['Ziemia', ['przelanie', 'susza', 'zbita']],
  korzenie: ['Korzenie', ['gnicie', 'opuchlaki']],
};

// Sadzenie: [odstęp od, do (cm), ziemia, docelowa wysokość w cm, uwaga]. Wartości orientacyjne, odmiany się różnią.
const PLANTING = {
  'hortensja-bukietowa': [100, 150, 'żyzna, próchnicza, stale lekko wilgotna, lekko kwaśna', '150–250', 'Odmiany karłowe sadź co 50–90 cm.'],
  'hortensja-ogrodowa': [100, 120, 'próchnicza, wilgotna, kwaśna (pH 4,5–6)', '100–150', 'W kwaśnej ziemi łatwiej o niebieskie kwiaty.'],
  'hortensja-krzewiasta': [100, 120, 'żyzna, próchnicza, wilgotna, lekko kwaśna', '100–150'],
  'roza-rabatowa': [40, 60, 'żyzna, próchnicza, przepuszczalna, umiarkowanie wilgotna', '60–120', 'Róże krzewiaste potrzebują około 100 cm.'],
  'roza-pnaca': [150, 250, 'żyzna, próchnicza, przepuszczalna, umiarkowanie wilgotna', '200–400', 'Sadź około 30 cm od ściany lub podpory.'],
  'lilak': [200, 300, 'żyzna, przepuszczalna, obojętna lub lekko zasadowa', '300–500'],
  'forsycja': [150, 200, 'przeciętna ogrodowa, przepuszczalna', '200–300'],
  'tawula': [50, 80, 'przeciętna ogrodowa, przepuszczalna', '50–120'],
  'budleja': [100, 150, 'lekka, przepuszczalna, może być uboga i wapienna', '150–300', 'Nie znosi mokrej ziemi zimą.'],
  'rozanecznik': [100, 150, 'kwaśna (pH około 4,2–5,5), próchnicza, przepuszczalna, stale lekko wilgotna', '100–300', 'Sadź płytko, bryła korzeniowa równo z powierzchnią. Odmiany karłowe co 50–80 cm.'],
  'bukszpan': [40, 60, 'żyzna, przepuszczalna, obojętna lub zasadowa', '50–150', 'Na niski żywopłot sadź co 15–25 cm.'],
  'wrzos': [25, 35, 'kwaśna, lekka, piaszczysta z próchnicą', '20–50'],
  'magnolia': [300, 500, 'próchnicza, przepuszczalna, lekko kwaśna, umiarkowanie wilgotna', '250–600'],
  'klon-palmowy': [200, 300, 'próchnicza, przepuszczalna, lekko kwaśna', '150–400'],
  'tuja': [50, 80, 'żyzna, umiarkowanie wilgotna, niezbyt piaszczysta', '300–500', 'To odstęp w żywopłocie. Zostaw też co najmniej 50 cm od płotu.'],
  'cis': [40, 60, 'żyzna, przepuszczalna, od lekko kwaśnej do wapiennej', '150–500', 'To odstęp w żywopłocie. Cis nie znosi zalewania.'],
  'powojnik-pozny': [80, 120, 'żyzna, próchnicza, przepuszczalna, stale lekko wilgotna', '250–400', 'Posadź o kilka centymetrów głębiej, niż rósł w doniczce.'],
  'powojnik-wczesny': [80, 120, 'żyzna, próchnicza, przepuszczalna, stale lekko wilgotna', '200–300', 'Posadź o kilka centymetrów głębiej, niż rósł w doniczce.'],
  'lawenda': [30, 40, 'lekka, sucha, przepuszczalna, obojętna lub zasadowa', '30–60', 'W ciężkiej ziemi dosyp żwiru lub piasku.'],
  'jezowka': [35, 45, 'żyzna, przepuszczalna, umiarkowanie wilgotna', '60–120'],
  'rudbekia': [35, 50, 'żyzna, umiarkowanie wilgotna', '50–100'],
  'szalwia': [30, 40, 'przeciętna ogrodowa, przepuszczalna, raczej sucha', '40–70'],
  'kocimietka': [35, 50, 'przeciętna ogrodowa, przepuszczalna, raczej sucha', '30–70'],
  'bodziszek': [30, 45, 'próchnicza, przepuszczalna, umiarkowanie wilgotna', '30–60'],
  'piwonia': [80, 100, 'żyzna, głęboka, przepuszczalna, obojętna', '60–100', 'Pąki powinny być 3–5 cm pod ziemią. Posadzona głębiej może nie kwitnąć.'],
  'funkia': [40, 80, 'żyzna, próchnicza, wilgotna', '20–80', 'Małe odmiany sadź co 25–30 cm.'],
  'zurawka': [30, 40, 'próchnicza, przepuszczalna, lekko wilgotna', '20–60'],
  'floks': [40, 50, 'żyzna, próchnicza, wilgotna', '70–120', 'Nie sadź gęściej, przewiew ogranicza mączniaka.'],
  'liliowiec': [40, 60, 'żyzna, przepuszczalna, umiarkowanie wilgotna', '40–100'],
  'rozchodnik': [35, 45, 'przepuszczalna, raczej sucha, niezbyt żyzna', '40–60', 'W zbyt żyznej ziemi kępy się rozkładają.'],
  'aster': [40, 50, 'żyzna, umiarkowanie wilgotna', '40–150'],
  'ciemiernik': [35, 45, 'próchnicza, przepuszczalna, obojętna lub lekko zasadowa', '30–45'],
  'miskant': [100, 150, 'żyzna, przepuszczalna, umiarkowanie wilgotna', '150–200', 'Niskie odmiany sadź co 60–80 cm.'],
  'rozplenica': [50, 70, 'żyzna, przepuszczalna, umiarkowanie wilgotna', '60–100', 'Nie znosi mokrej ziemi zimą.'],
  'trzcinnik': [50, 70, 'przeciętna ogrodowa, znosi też cięższą', '120–180'],
  'tulipan': [10, 15, 'lekka, żyzna, przepuszczalna, obojętna', '20–60', 'W mokrej, zbitej ziemi cebule gniją.'],
  'narcyz': [10, 15, 'żyzna, przepuszczalna, wiosną wilgotna', '15–45'],
  'krokus': [5, 10, 'lekka, przepuszczalna', '8–15', 'Najładniej wygląda w grupach po kilkanaście sztuk.'],
  'czosnek': [15, 30, 'żyzna, przepuszczalna, raczej sucha', '50–120', 'Większy odstęp zostaw odmianom o dużych kulach.'],
  'dalia': [40, 60, 'żyzna, próchnicza, przepuszczalna, wilgotna', '40–150', 'Wysokie odmiany sadź co 70–80 cm. Głębokość 10–15 cm.'],
  'trawnik': [0, 0, 'przepuszczalna, próchnicza, lekko kwaśna lub obojętna', '', 'Siej około 25–35 g nasion na m², dokładną ilość sprawdź na opakowaniu.'],
};

// ---------- gatunki dodane później ----------
CATALOG.push(
  { id: 'pigwowiec', name: "Pigwowiec", latin: "Chaenomeles", group: 'krzew', color: '#e2583e', light: 'słońce', water: 'małe', bloom: [3, 4, 5], tasks: [
    [[5, 6], "Prześwietl krzew po kwitnieniu. Uważaj na ciernie."],
    [[9, 10], "Zbierz pachnące owoce, nadają się na nalewkę i do herbaty."] ] },
  { id: 'jasminowiec', name: "Jaśminowiec", latin: "Philadelphus", group: 'krzew', color: '#f4f1e4', light: 'słońce lub półcień', water: 'małe', bloom: [6, 7], tasks: [
    [[7], "Wytnij najstarsze pędy zaraz po kwitnieniu. Nie tnij wiosną, bo usuniesz pąki."] ] },
  { id: 'krzewuszka', name: "Krzewuszka", latin: "Weigela", group: 'krzew', color: '#cf4f7d', light: 'słońce', water: 'średnie', bloom: [5, 6], tasks: [
    [[6, 7], "Skróć przekwitłe pędy o około jedną trzecią."],
    [[3, 4], "Usuń tylko pędy przemarznięte."] ] },
  { id: 'kalina', name: "Kalina koralowa", latin: "Viburnum opulus", group: 'krzew', color: '#eef0dc', light: 'słońce lub półcień', water: 'duże', bloom: [5, 6], tasks: [
    [[5, 6], "Sprawdzaj młode pędy, kalina przyciąga mszyce.", 1],
    [[6, 7], "Przytnij lekko po kwitnieniu, jeśli krzew się zagęścił."] ] },
  { id: 'pieciornik', name: "Pięciornik krzewiasty", latin: "Dasiphora fruticosa", group: 'krzew', color: '#f2c638', light: 'słońce', water: 'małe', bloom: [6, 7, 8, 9], tasks: [
    [[3, 4], "Przytnij pędy o jedną trzecią, kwitnie na tegorocznych."] ] },
  { id: 'berberys', name: "Berberys Thunberga", latin: "Berberis thunbergii", group: 'krzew', color: '#8e2f45', light: 'słońce', water: 'małe', bloom: [5], tasks: [
    [[3], "Uformuj krzew przed ruszeniem wegetacji. Załóż grube rękawice."] ] },
  { id: 'deren', name: "Dereń biały", latin: "Cornus alba", group: 'krzew', color: '#c0392f', light: 'słońce lub półcień', water: 'średnie', bloom: [5, 6], tasks: [
    [[3], "Wytnij nisko najstarsze pędy. Młode mają zimą najładniejszy kolor."] ] },
  { id: 'oczar', name: "Oczar", latin: "Hamamelis", group: 'krzew', color: '#e9a722', light: 'słońce lub półcień', water: 'średnie', bloom: [1, 2], tasks: [
    [[6, 7, 8], "Podlewaj w suszę, źle znosi przesuszenie.", 1],
    [[3], "Usuń tylko uszkodzone pędy. Nie wymaga regularnego cięcia."] ] },
  { id: 'ketmia', name: "Ketmia syryjska (hibiskus)", latin: "Hibiscus syriacus", group: 'krzew', color: '#9a7fd0', light: 'słońce, miejsce osłonięte', water: 'średnie', bloom: [7, 8, 9], tasks: [
    [[3, 4], "Skróć zeszłoroczne pędy, kwitnie na tegorocznych. Nie martw się, że rusza późno."],
    [[11], "Okryj podstawę młodego krzewu."] ] },
  { id: 'wisnia-ozdobna', name: "Wiśnia ozdobna", latin: "Prunus serrulata", group: 'drzewo', color: '#f2b3c8', light: 'słońce', water: 'średnie', bloom: [4, 5], tasks: [
    [[6, 7], "Jeśli cięcie jest konieczne, zrób je latem po kwitnieniu, w suchy dzień."],
    [[4], "Osłoń młode drzewko, gdy zapowiadają przymrozek w czasie kwitnienia."] ] },
  { id: 'jablon-ozdobna', name: "Jabłoń ozdobna", latin: "Malus", group: 'drzewo', color: '#e58aa8', light: 'słońce', water: 'średnie', bloom: [5], tasks: [
    [[2, 3], "Prześwietl koronę i usuń krzyżujące się pędy."],
    [[10, 11], "Zbierz opadłe, porażone liście spod drzewa."] ] },
  { id: 'jalowiec', name: "Jałowiec", latin: "Juniperus", group: 'iglak', color: '#5f8a86', light: 'słońce', water: 'małe', bloom: [], tasks: [
    [[4], "Wytnij pędy zbrązowiałe po zimie."],
    [[6, 7], "Skróć lekko młode przyrosty, nie tnij w stare, bezlistne drewno."] ] },
  { id: 'swierk', name: "Świerk biały Conica", latin: "Picea glauca", group: 'iglak', color: '#5b9155', light: 'słońce lub półcień', water: 'średnie', bloom: [], tasks: [
    [[6, 7, 8], "Sprawdzaj igły od środka, w upał atakują je przędziorki.", 1],
    [[2, 3], "Osłoń od południa, słońce i mróz przypalają igły."],
    [[10, 11], "Podlej przed zimą, jeśli jesień jest sucha."] ] },
  { id: 'kosodrzewina', name: "Sosna górska (kosodrzewina)", latin: "Pinus mugo", group: 'iglak', color: '#4b7d4a', light: 'słońce', water: 'małe', bloom: [], tasks: [
    [[5, 6], "Uszczknij młode przyrosty, tak zwane świeczki, o połowę. Krzew będzie gęstszy."] ] },
  { id: 'glicynia', name: "Glicynia (wisteria)", latin: "Wisteria", group: 'pnacze', color: '#9a86d2', light: 'słońce, miejsce osłonięte', water: 'duże', bloom: [5, 6], tasks: [
    [[7, 8], "Skróć młode, długie pędy nad czwartym lub piątym oczkiem."],
    [[3], "Usuń tylko pędy martwe i przemarznięte. Mocne cięcie wiosną zabiera kwiaty."],
    [[6, 7, 8], "Podlewaj obficie w upały.", 1] ] },
  { id: 'hortensja-pnaca', name: "Hortensja pnąca", latin: "Hydrangea petiolaris", group: 'pnacze', color: '#f0f0e2', light: 'półcień lub cień', water: 'duże', bloom: [6, 7], tasks: [
    [[7, 8], "Skróć odstające pędy po kwitnieniu."],
    [[6, 7, 8], "Podlewaj w czasie suszy, zwłaszcza młodą roślinę.", 1] ] },
  { id: 'wiciokrzew', name: "Wiciokrzew pnący", latin: "Lonicera", group: 'pnacze', color: '#eba25f', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7, 8], tasks: [
    [[7, 8], "Skróć pędy, które przekwitły, i rozrzedź plątaninę."],
    [[5, 6], "Szukaj mszyc na młodych pędach.", 1] ] },
  { id: 'milin', name: "Milin", latin: "Campsis", group: 'pnacze', color: '#e2622d', light: 'słońce, miejsce osłonięte', water: 'średnie', bloom: [7, 8, 9], tasks: [
    [[3, 4], "Skróć boczne pędy do kilku oczek, kwitnie na tegorocznych."],
    [[11], "Okryj podstawę młodej rośliny."] ] },
  { id: 'winobluszcz', name: "Winobluszcz", latin: "Parthenocissus", group: 'pnacze', color: '#b5402f', light: 'słońce, półcień lub cień', water: 'średnie', bloom: [], tasks: [
    [[2, 3], "Przytnij pędy wchodzące na okna, rynny i dach."],
    [[7, 8], "Powtórz lekkie cięcie, jeśli rośnie za mocno."] ] },
  { id: 'irys', name: "Irys bródkowy (kosaciec)", latin: "Iris × germanica", group: 'bylina', color: '#7358b8', light: 'słońce', water: 'małe', bloom: [5, 6], tasks: [
    [[6], "Wytnij przekwitłe pędy."],
    [[7, 8], "Podziel kępy co 3–4 lata. Kłącza posadź płytko, żeby słońce je ogrzewało."],
    [[10], "Usuń zaschnięte i plamiste liście."] ] },
  { id: 'ostrozka', name: "Ostróżka", latin: "Delphinium", group: 'bylina', color: '#3f63c4', light: 'słońce', water: 'duże', bloom: [6, 7, 9], tasks: [
    [[5], "Wbij podpory, zanim pędy urosną."],
    [[7], "Zetnij nisko po kwitnieniu, często zakwitnie drugi raz we wrześniu."],
    [[4], "Chroń młode pędy przed ślimakami."] ] },
  { id: 'lubin', name: "Łubin trwały", latin: "Lupinus polyphyllus", group: 'bylina', color: '#c8568f', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7], tasks: [
    [[6, 7], "Zetnij przekwitłe kwiatostany, może powtórzyć kwitnienie i się nie rozsieje."],
    [[5, 6], "Sprawdzaj, czy nie ma mszyc.", 1] ] },
  { id: 'naparstnica', name: "Naparstnica", latin: "Digitalis", group: 'bylina', color: '#c26aa8', light: 'półcień', water: 'średnie', bloom: [6, 7], tasks: [
    [[7], "Zostaw kilka kwiatostanów, jeśli chcesz, żeby się rozsiała."],
    [[9], "Rozsadź młode siewki, zwykle kwitną w drugim roku."] ] },
  { id: 'tawulka', name: "Tawułka", latin: "Astilbe", group: 'bylina', color: '#d96a94', light: 'półcień', water: 'duże', bloom: [6, 7, 8, 9], tasks: [
    [[6, 7, 8], "Podlewaj regularnie, szybko zasycha w suszę.", 1],
    [[3], "Zetnij zeszłoroczne pędy."] ] },
  { id: 'krwawnik', name: "Krwawnik ozdobny", latin: "Achillea", group: 'bylina', color: '#e6b530', light: 'słońce', water: 'małe', bloom: [6, 7, 8, 9], tasks: [
    [[7, 8], "Zetnij przekwitłe kwiaty, zakwitnie ponownie."],
    [[4], "Podziel kępy co 3–4 lata."] ] },
  { id: 'zawilec', name: "Zawilec japoński", latin: "Anemone hupehensis", group: 'bylina', color: '#e79ab8', light: 'słońce lub półcień', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[4, 5], "Sadź wiosną, żeby ukorzenił się przed zimą."],
    [[11], "Okryj młode rośliny liśćmi lub korą."] ] },
  { id: 'brunera', name: "Brunera wielkolistna", latin: "Brunnera macrophylla", group: 'bylina', color: '#5d8fd8', light: 'półcień lub cień', water: 'średnie', bloom: [4, 5], tasks: [
    [[6], "Wytnij przekwitłe pędy, zostaną ozdobne liście."],
    [[3], "Usuń zeszłoroczne liście."] ] },
  { id: 'przywrotnik', name: "Przywrotnik ostroklapowy", latin: "Alchemilla mollis", group: 'bylina', color: '#c3cf4c', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7], tasks: [
    [[7], "Zetnij nisko po kwitnieniu, wypuści świeże liście i się nie rozsieje."] ] },
  { id: 'pierwiosnek', name: "Pierwiosnek", latin: "Primula", group: 'bylina', color: '#f0c84a', light: 'półcień', water: 'duże', bloom: [3, 4, 5], tasks: [
    [[5, 6], "Podziel rozrośnięte kępy po kwitnieniu."],
    [[6, 7, 8], "Podlewaj w suszę.", 1] ] },
  { id: 'dzwonek', name: "Dzwonek", latin: "Campanula", group: 'bylina', color: '#6f7bd4', light: 'słońce lub półcień', water: 'średnie', bloom: [6, 7, 8], tasks: [
    [[7], "Zetnij przekwitłe pędy, często powtarza kwitnienie."],
    [[4, 5], "Chroń młode liście przed ślimakami.", 1] ] },
  { id: 'bergenia', name: "Bergenia", latin: "Bergenia", group: 'bylina', color: '#cf5b8f', light: 'słońce, półcień lub cień', water: 'średnie', bloom: [4, 5], tasks: [
    [[3], "Usuń liście zniszczone przez zimę."],
    [[5, 6], "Wytnij przekwitłe pędy."] ] },
  { id: 'barwinek', name: "Barwinek pospolity", latin: "Vinca minor", group: 'bylina', color: '#6b78cf', light: 'półcień lub cień', water: 'średnie', bloom: [4, 5], tasks: [
    [[3], "Skróć pędy, jeśli kobierzec się przerzedził."] ] },
  { id: 'floks-plozacy', name: "Floks szydlasty", latin: "Phlox subulata", group: 'bylina', color: '#dc6fae', light: 'słońce', water: 'małe', bloom: [4, 5], tasks: [
    [[6], "Przytnij lekko po kwitnieniu, poduszka będzie gęstsza."] ] },
  { id: 'konwalia', name: "Konwalia majowa", latin: "Convallaria majalis", group: 'bylina', color: '#eef2e6', light: 'półcień lub cień', water: 'średnie', bloom: [5], tasks: [
    [[9, 10], "Posadź kłącza lub podziel zbyt gęste łany."] ] },
  { id: 'kostrzewa', name: "Kostrzewa sina", latin: "Festuca glauca", group: 'trawa', color: '#8fb0bd', light: 'słońce', water: 'małe', bloom: [6, 7], tasks: [
    [[3], "Wyczesz palcami suche źdźbła."],
    [[4], "Podziel kępy co 3 lata, inaczej łysieją w środku."] ] },
  { id: 'turzyca', name: "Turzyca", latin: "Carex", group: 'trawa', color: '#b9bf62', light: 'półcień lub cień', water: 'średnie', bloom: [], tasks: [
    [[3, 4], "Wytnij uschnięte liście. Zielone zostaw, wiele turzyc jest zimozielonych."] ] },
  { id: 'hakonechloa', name: "Hakonechloa smukła", latin: "Hakonechloa macra", group: 'trawa', color: '#c9c84c', light: 'półcień', water: 'duże', bloom: [], tasks: [
    [[3], "Zetnij suche liście, zanim ruszą nowe."],
    [[11], "Okryj młodą kępę liśćmi."] ] },
  { id: 'lilia', name: "Lilia", latin: "Lilium", group: 'cebulowe', color: '#ee8b5a', light: 'słońce, podstawa w cieniu', water: 'średnie', bloom: [6, 7, 8], tasks: [
    [[4, 5, 6], "Szukaj czerwonych chrząszczy i ich larw, zbieraj je ręcznie.", 1],
    [[7, 8], "Wytnij przekwitłe kwiaty, łodygę zostaw do zaschnięcia."],
    [[9, 10], "Posadź cebule na głębokość około 15 cm."] ] },
  { id: 'hiacynt', name: "Hiacynt", latin: "Hyacinthus orientalis", group: 'cebulowe', color: '#6d72cf', light: 'słońce', water: 'średnie', bloom: [4, 5], tasks: [
    [[5], "Wytnij przekwitły kwiatostan, liście zostaw do zżółknięcia."],
    [[9, 10], "Posadź cebule na głębokość 8–10 cm."] ] },
  { id: 'szafirek', name: "Szafirek", latin: "Muscari", group: 'cebulowe', color: '#4f5fc0', light: 'słońce lub półcień', water: 'małe', bloom: [4, 5], tasks: [
    [[9, 10], "Posadź cebulki w grupach, na głębokość około 6–8 cm."] ] },
  { id: 'przebisnieg', name: "Przebiśnieg", latin: "Galanthus", group: 'cebulowe', color: '#f3f6ee', light: 'półcień', water: 'średnie', bloom: [2, 3], tasks: [
    [[9], "Posadź cebulki od razu po zakupie, szybko wysychają."],
    [[4], "Rozsadź gęste kępy zaraz po kwitnieniu, z zielonymi liśćmi."] ] },
  { id: 'zawciag', name: "Zawciąg nadmorski", latin: "Armeria maritima", group: 'bylina', color: '#e58fb8', light: 'słońce', water: 'małe', bloom: [5, 6, 7], tasks: [
    [[6, 7], "Zetnij przekwitłe główki, często zakwitnie ponownie."],
    [[4, 9], "Podziel starą kępę, gdy łysieje w środku."] ] },
  { id: 'osteospermum', name: "Osteospermum (stokrotka afrykańska)", latin: "Osteospermum", group: 'bylina', color: '#efc3da', light: 'słońce', water: 'średnie', bloom: [6, 7, 8, 9], tasks: [
    [[5], "Posadź do gruntu po połowie maja, gdy miną przymrozki."],
    [[6, 7, 8], "Usuwaj przekwitłe kwiaty, wtedy tworzy nowe pąki.", 1],
    [[9, 10], "Przenieś roślinę do jasnego, chłodnego pomieszczenia, bo nie zimuje w gruncie."] ] },
  { id: 'orlik', name: "Orlik", latin: "Aquilegia", group: 'bylina', color: '#8272c4', light: 'słońce lub półcień', water: 'średnie', bloom: [5, 6], tasks: [
    [[6, 7], "Zetnij przekwitłe pędy, jeśli nie chcesz samosiewu."],
    [[3], "Usuń zaschnięte liście, nowe wyrosną z nasady."] ] },
  { id: 'ostnica', name: "Ostnica cieniutka", latin: "Nassella tenuissima", group: 'trawa', color: '#d6c08a', light: 'słońce', water: 'małe', bloom: [6, 7, 8], tasks: [
    [[4], "Wyczesz palcami suche źdźbła. Nie przycinaj jej nisko."],
    [[11], "Osłoń kępę i chroń ją przed zimową wilgocią."] ] },
  { id: 'perukowiec', name: "Perukowiec podolski", latin: "Cotinus coggygria", group: 'krzew', color: '#7b3f5a', light: 'słońce', water: 'małe', bloom: [6, 7, 8], tasks: [
    [[3], "Usuń przemarznięte i krzyżujące się pędy. Mocne cięcie daje większe liście, ale mniej „peruk”."],
    [[6, 7], "Podlewaj tylko młode krzewy, starsze dobrze znoszą suszę.", 1] ] },
  { id: 'katalpa', name: "Katalpa (surmia) na pniu", latin: "Catalpa bignonioides 'Nana'", group: 'drzewo', color: '#dfe3b8', light: 'słońce', water: 'średnie', bloom: [], tasks: [
    [[3], "Przytnij koronę, żeby zachowała kształt kuli. Liście wyrosną późno, dopiero w maju."],
    [[11], "Osłoń pień i koronę młodego drzewka przed mrozem."] ] },
  { id: 'wierzba-hakuro', name: "Wierzba Hakuro Nishiki", latin: "Salix integra 'Hakuro-nishiki'", group: 'krzew', color: '#dfe6b5', light: 'słońce lub półcień', water: 'duże', bloom: [], tasks: [
    [[3], "Przytnij krótko pędy korony."],
    [[6, 7], "Skróć młode pędy, nowe przyrosty będą znowu różowo-białe."],
    [[6, 7, 8], "Podlewaj w czasie suszy, źle ją znosi.", 1] ] },
  { id: 'jalowiec-skalny', name: "Jałowiec skalny, kolumnowy", latin: "Juniperus scopulorum", group: 'iglak', color: '#7d9aa0', light: 'słońce', water: 'małe', bloom: [], tasks: [
    [[4], "Podaj nawóz do iglaków."],
    [[4, 5], "Wytnij suche gałązki. Nie tnij w stare, bezlistne drewno."],
    [[11], "Zwiąż luźno koronę, żeby ciężki śnieg jej nie rozchylił."] ] },
  { id: 'sosna', name: "Sosna", latin: "Pinus", group: 'iglak', color: '#5d7a52', light: 'słońce', water: 'małe', bloom: [], tasks: [
    [[4], "Podaj nawóz do iglaków."],
    [[5, 6], "Skróć młode, jasne przyrosty o połowę, jeśli chcesz zagęścić koronę."],
    [[11], "Podlej przed mrozami młode okazy."] ] },
  { id: 'jodla', name: "Jodła koreańska", latin: "Abies koreana", group: 'iglak', color: '#4d6f4c', light: 'słońce lub półcień', water: 'średnie', bloom: [], tasks: [
    [[4], "Podaj nawóz do iglaków."],
    [[7, 8], "Podlewaj w czasie suszy. Jodła źle znosi suche podłoże."],
    [[11], "Podlej obficie przed mrozami."] ] },
  { id: 'tuja-zlota', name: "Żywotnik złocisty", latin: "Thuja occidentalis", group: 'iglak', color: '#c2b440', light: 'słońce', water: 'średnie', bloom: [], tasks: [
    [[4], "Podaj nawóz do iglaków."],
    [[6], "Przytnij lekko młode przyrosty, jeśli chcesz utrzymać kształt."],
    [[11], "Podlej obficie przed mrozami. Jest zimozielony."] ] },
  { id: 'ostrokrzew', name: "Ostrokrzew", latin: "Ilex", group: 'krzew', color: '#dccb62', light: 'słońce lub półcień', water: 'średnie', bloom: [5, 6], tasks: [
    [[4], "Podaj nawóz i wytnij przemarznięte pędy."],
    [[11], "Podlej obficie i osłoń przed mroźnym wiatrem. Jest zimozielony."] ] },
  { id: 'winorosl', name: "Winorośl", latin: "Vitis", group: 'pnacze', color: '#8fae55', light: 'słońce', water: 'średnie', bloom: [6], tasks: [
    [[2, 3], "Przytnij mocno zeszłoroczne pędy, zanim ruszą soki."],
    [[6, 7], "Usuń część bocznych pędów i przywiąż najdłuższe."],
    [[9, 10], "Zbierz dojrzałe owoce."] ] },
  { id: 'sloneczniczek', name: "Słoneczniczek szorstki", latin: "Heliopsis helianthoides", group: 'bylina', color: '#f4b324', light: 'słońce', water: 'średnie', bloom: [7, 8, 9], tasks: [
    [[7, 8], "Wycinaj przekwitłe kwiaty, a będzie kwitł dłużej."],
    [[3, 11], "Zetnij suche pędy tuż nad ziemią."] ] },
  { id: 'ambrowiec', name: "Ambrowiec amerykański na pniu", latin: "Liquidambar styraciflua 'Gum Ball'", group: 'drzewo', color: '#c4502e', light: 'słońce', water: 'średnie', bloom: [], tasks: [
    [[3], "Usuń suche i krzyżujące się pędy. Kula sama trzyma kształt, nie wymaga mocnego cięcia."],
    [[6, 7, 8], "Podlewaj młode drzewko w czasie suszy.", 1],
    [[11], "Osłoń pień i koronę młodego drzewka przed mrozem."] ] },
  { id: 'pieris', name: "Pieris japoński", latin: "Pieris japonica", group: 'krzew', color: '#f4efe6', light: 'półcień', water: 'średnie', bloom: [3, 4, 5], tasks: [
    [[4, 5], "Podaj nawóz do roślin kwasolubnych."],
    [[5, 6], "Usuń przekwitłe kwiatostany, uważając na młode przyrosty."],
    [[11], "Podlej obficie przed mrozami i osłoń przed wiatrem. Jest zimozielony."] ] },
  { id: 'skimmia', name: "Skimia japońska", latin: "Skimmia japonica", group: 'krzew', color: '#a3303c', light: 'półcień', water: 'średnie', bloom: [4, 5], tasks: [
    [[4], "Podaj nawóz do roślin kwasolubnych."],
    [[6, 7, 8], "Podlewaj w czasie suszy, najlepiej miękką wodą.", 1],
    [[11], "Osłoń przed mroźnym wiatrem i zimowym słońcem."] ] },
  { id: 'trzmielina', name: "Trzmielina Fortune’a", latin: "Euonymus fortunei", group: 'krzew', color: '#e3d24f', light: 'słońce lub półcień', water: 'średnie', bloom: [], tasks: [
    [[4], "Przytnij pędy, żeby krzew się zagęścił."],
    [[5, 6], "Wytnij pędy z całkiem zielonymi liśćmi, bo zdominują kolorowe."] ] },
  { id: 'trzmielina-pien', name: "Trzmielina na pniu", latin: "Euonymus fortunei", group: 'krzew', color: '#e3d24f', light: 'słońce lub półcień', water: 'średnie', bloom: [], tasks: [
    [[4], "Przytnij koronę, żeby była gęsta i okrągła."],
    [[5, 6, 7], "Usuwaj pędy wyrastające z pnia i z ziemi."],
    [[10], "Sprawdź palik i wiązania przed zimą."] ] },
  { id: 'perowskia', name: "Perowskia", latin: "Perovskia atriplicifolia", group: 'krzew', color: '#7f79cf', light: 'słońce', water: 'małe', bloom: [7, 8, 9], tasks: [
    [[4], "Przytnij pędy nisko, na około 15–20 cm. Zakwitnie na nowych."],
    [[10, 11], "Nie przycinaj na zimę, suche pędy chronią roślinę."] ] },
  { id: 'sadziec', name: "Sadziec Chocolate", latin: "Ageratina altissima 'Chocolate'", group: 'bylina', color: '#4b3140', light: 'słońce lub półcień', water: 'średnie', bloom: [9, 10], tasks: [
    [[3, 4], "Zetnij zeszłoroczne pędy tuż nad ziemią."],
    [[6], "Uszczyknij wierzchołki, wtedy kępa będzie niższa i gęstsza."],
    [[7, 8], "Podlewaj w czasie suszy.", 1] ] },
  { id: 'trzeslica', name: "Trzęślica", latin: "Molinia", group: 'trawa', color: '#c2a566', light: 'słońce lub półcień', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[3], "Usuń suche źdźbła. Zwykle same odpadają zimą."],
    [[4], "Podziel zbyt dużą kępę."] ] },
  { id: 'proso', name: "Proso rózgowate", latin: "Panicum virgatum", group: 'trawa', color: '#b98a6a', light: 'słońce', water: 'średnie', bloom: [8, 9, 10], tasks: [
    [[3, 4], "Zetnij kępę około 10 cm nad ziemią. Rusza późno, dopiero w maju."],
    [[4, 5], "Podziel starą kępę, gdy łysieje w środku."] ] },
  { id: 'imperata', name: "Imperata cylindryczna Red Baron", latin: "Imperata cylindrica 'Red Baron'", group: 'trawa', color: '#a92a35', light: 'słońce', water: 'średnie', bloom: [], tasks: [
    [[4], "Zetnij suche liście tuż nad ziemią."],
    [[6, 7], "Wytnij pędy z całkiem zielonymi liśćmi."],
    [[11], "Okryj kępę korą lub liśćmi, młode rośliny mogą przemarzać."] ] },
  { id: 'drzaczka', name: "Drżączka średnia", latin: "Briza media", group: 'trawa', color: '#c9b07c', light: 'słońce', water: 'małe', bloom: [5, 6, 7], tasks: [
    [[3], "Wyczesz suche źdźbła z kępy."],
    [[8], "Zetnij przekwitłe kłosy, nadają się na suche bukiety."] ] },
  { id: 'mieczyk', name: "Mieczyk", latin: "Gladiolus", group: 'cebulowe', color: '#e0526b', light: 'słońce', water: 'średnie', bloom: [7, 8, 9], tasks: [
    [[4, 5], "Posadź bulwy, najlepiej w kilku turach co dwa tygodnie. Będą kwitły dłużej."],
    [[7, 8], "Przywiąż wysokie pędy do podpór."],
    [[10], "Wykop bulwy przed mrozem, osusz i przechowaj w chłodzie."] ] },
);
Object.assign(PLANTING, {
  'pigwowiec': [80,120,"przeciętna ogrodowa, przepuszczalna, niezbyt wapienna", "100–200"],
  'jasminowiec': [150,200,"przeciętna ogrodowa, przepuszczalna", "150–300"],
  'krzewuszka': [100,150,"żyzna, przepuszczalna, umiarkowanie wilgotna", "100–250", "Odmiany karłowe sadź co 50–70 cm."],
  'kalina': [150,250,"żyzna, wilgotna", "200–400", "Odmiana o kulistych kwiatach to Roseum."],
  'pieciornik': [50,80,"przeciętna ogrodowa, przepuszczalna", "50–120"],
  'berberys': [50,80,"przeciętna ogrodowa, przepuszczalna", "40–200", "Na niski żywopłot sadź co 25–35 cm."],
  'deren': [100,150,"przeciętna ogrodowa, wilgotna, znosi cięższą", "150–250"],
  'oczar': [200,300,"próchnicza, przepuszczalna, umiarkowanie wilgotna, lekko kwaśna", "200–400", "Rośnie wolno, zostaw mu stałe miejsce."],
  'ketmia': [100,150,"żyzna, przepuszczalna, umiarkowanie wilgotna", "150–250"],
  'wisnia-ozdobna': [300,500,"żyzna, przepuszczalna, obojętna", "300–700", "Odmiana kolumnowa Amanogawa mieści się w 150–200 cm."],
  'jablon-ozdobna': [300,400,"żyzna, przepuszczalna, umiarkowanie wilgotna", "300–600"],
  'jalowiec': [80,150,"lekka, przepuszczalna, może być uboga", "30–400", "Nie sadź obok grusz, przenosi ich rdzę."],
  'swierk': [80,120,"przepuszczalna, umiarkowanie wilgotna, lekko kwaśna", "100–250"],
  'kosodrzewina': [80,150,"lekka, przepuszczalna, może być uboga", "50–200"],
  'glicynia': [250,400,"żyzna, głęboka, próchnicza, przepuszczalna, lekko kwaśna do obojętnej", "600–1000", "Wymaga bardzo mocnej podpory."],
  'hortensja-pnaca': [150,250,"próchnicza, wilgotna, lekko kwaśna", "400–800", "Przez pierwsze lata rośnie wolno."],
  'wiciokrzew': [100,200,"żyzna, próchnicza, umiarkowanie wilgotna", "200–500"],
  'milin': [200,300,"żyzna, przepuszczalna", "300–800", "Wypuszcza odrosty, wycinaj je na bieżąco."],
  'winobluszcz': [100,200,"przeciętna ogrodowa", "800–1500", "Najpiękniejszy jesienią, gdy liście czerwienieją."],
  'irys': [30,40,"przepuszczalna, raczej sucha, obojętna lub zasadowa", "40–90", "Kłącze powinno wystawać nad ziemię."],
  'ostrozka': [50,70,"żyzna, głęboka, przepuszczalna, wilgotna", "100–180"],
  'lubin': [40,50,"lekka, przepuszczalna, lekko kwaśna, niewapienna", "80–120", "Nie lubi przesadzania."],
  'naparstnica': [35,45,"próchnicza, przepuszczalna, umiarkowanie wilgotna", "80–150"],
  'tawulka': [35,50,"żyzna, próchnicza, stale wilgotna", "40–80"],
  'krwawnik': [35,50,"przeciętna ogrodowa, przepuszczalna, raczej sucha", "50–80"],
  'zawilec': [40,60,"żyzna, próchnicza, umiarkowanie wilgotna", "60–100"],
  'brunera': [35,45,"próchnicza, umiarkowanie wilgotna", "30–45"],
  'przywrotnik': [35,45,"przeciętna ogrodowa, umiarkowanie wilgotna", "30–50"],
  'pierwiosnek': [20,30,"próchnicza, wilgotna, przepuszczalna", "10–40"],
  'dzwonek': [25,40,"przeciętna ogrodowa, przepuszczalna, obojętna", "15–90", "Niskie gatunki sadź co 20–25 cm."],
  'bergenia': [30,45,"przeciętna ogrodowa, umiarkowanie wilgotna", "30–50"],
  'barwinek': [20,30,"próchnicza, umiarkowanie wilgotna", "10–20", "Zadarnia miejsca pod krzewami."],
  'floks-plozacy': [25,35,"lekka, przepuszczalna, raczej sucha", "10–15"],
  'konwalia': [15,25,"próchnicza, umiarkowanie wilgotna", "15–25", "Mocno się rozrasta."],
  'kostrzewa': [25,30,"lekka, przepuszczalna, uboga, sucha", "20–40"],
  'turzyca': [30,40,"próchnicza, umiarkowanie wilgotna", "20–50"],
  'hakonechloa': [35,45,"próchnicza, stale lekko wilgotna, przepuszczalna", "30–50"],
  'lilia': [20,30,"żyzna, próchnicza, przepuszczalna", "60–150"],
  'hiacynt': [12,18,"żyzna, lekka, przepuszczalna", "20–30", "Cebule mogą podrażniać skórę, sadź w rękawiczkach."],
  'szafirek': [5,8,"przeciętna ogrodowa, przepuszczalna", "15–20", "Łatwo się rozsiewa i wraca co roku."],
  'przebisnieg': [5,8,"próchnicza, umiarkowanie wilgotna", "10–20", "Sadź na głębokość 4–5 cm, w grupach pod krzewami."],
  'zawciag': [20,25,"lekka, piaszczysta, przepuszczalna, uboga", "15–25", "Nie znosi mokrej ziemi zimą."],
  'osteospermum': [25,35,"przepuszczalna, umiarkowanie żyzna", "25–40"],
  'orlik': [30,40,"próchnicza, przepuszczalna, umiarkowanie wilgotna", "40–80"],
  'ostnica': [30,40,"lekka, przepuszczalna, raczej sucha", "40–60"],
  'perukowiec': [150,250,"przeciętna ogrodowa, przepuszczalna, może być uboga i wapienna", "200–400", "Sok może podrażniać skórę."],
  'katalpa': [200,300,"żyzna, przepuszczalna, umiarkowanie wilgotna", "200–350", "Wybierz miejsce osłonięte od wiatru."],
  'wierzba-hakuro': [100,150,"żyzna, wilgotna", "100–200"],
  'jalowiec-skalny': [60,100,"lekka, przepuszczalna, może być uboga", "200–400", "Nie sadź obok grusz, przenosi ich rdzę."],
  'sosna': [80,150,"lekka, przepuszczalna, może być uboga", "200–600"],
  'jodla': [100,200,"żyzna, przepuszczalna, lekko kwaśna, umiarkowanie wilgotna", "150–400"],
  'tuja-zlota': [70,120,"przeciętna ogrodowa, umiarkowanie wilgotna", "150–300"],
  'ostrokrzew': [60,120,"próchnicza, przepuszczalna, lekko kwaśna, umiarkowanie wilgotna", "100–250"],
  'winorosl': [100,200,"przepuszczalna, ciepła, umiarkowanie sucha", "300–800"],
  'sloneczniczek': [50,60,"żyzna, umiarkowanie wilgotna", "100–150"],
  'ambrowiec': [200,300,"żyzna, umiarkowanie wilgotna, lekko kwaśna", "250–400", "Jesienią liście czerwienieją."],
  'pieris': [80,120,"kwaśna, próchnicza, przepuszczalna, umiarkowanie wilgotna", "80–200"],
  'skimmia': [50,80,"kwaśna, próchnicza, umiarkowanie wilgotna", "50–100", "Czerwone owoce pojawią się tylko, gdy obok rośnie okaz męski i żeński."],
  'trzmielina': [40,60,"przeciętna ogrodowa, przepuszczalna", "30–60"],
  'trzmielina-pien': [70,100,"przeciętna ogrodowa, przepuszczalna", "80–130", "Pień trzymaj przy paliku."],
  'perowskia': [45,60,"lekka, przepuszczalna, raczej sucha", "60–120", "Nie znosi mokrej ziemi zimą."],
  'sadziec': [60,80,"żyzna, umiarkowanie wilgotna", "100–150"],
  'trzeslica': [45,70,"przepuszczalna, umiarkowanie wilgotna, lekko kwaśna", "60–200"],
  'proso': [50,80,"przeciętna ogrodowa, przepuszczalna", "100–180"],
  'imperata': [30,40,"żyzna, przepuszczalna, umiarkowanie wilgotna", "30–50"],
  'drzaczka': [25,35,"przeciętna ogrodowa, przepuszczalna", "30–60"],
  'mieczyk': [12,20,"żyzna, przepuszczalna, umiarkowanie wilgotna", "80–150"],
});
// Wiosenne cebule zasychają latem, więc na planie mogą rosnąć między bylinami.
const EARLY = ['tulipan', 'narcyz', 'krokus', 'czosnek', 'hiacynt', 'szafirek', 'przebisnieg'];
// Rośliny trujące dla ludzi lub zwierząt. 3 = silnie, 2 = trująca, 1 = głównie dla zwierząt, kot = śmiertelna dla kotów.
// Zwierzęta: listy ASPCA (aspca.org, Toxic and Non-Toxic Plants), sprawdzone 29.12.2026.
const TOXIC = {
  'cis': [3, 'Igły, kora i nasiona mogą zabić człowieka, psa, kota lub konia. Ścinki od razu zbierz.'],
  'konwalia': [3, 'Trujące są wszystkie części, także czerwone owoce i woda z wazonu. Działa na serce.'],
  'naparstnica': [3, 'Trujące są wszystkie części, także suche liście. Działa na serce.'],
  'ostrozka': [3, 'Trujące są wszystkie części, najbardziej nasiona i młode pędy.'],
  'sadziec': [2, 'Trująca jest cała roślina, także dla zwierząt gospodarskich i koni.'],
  'rozanecznik': [2, 'Trujące są liście, kwiaty i nektar. Kilka liści może poważnie zaszkodzić psu lub kotu.'],
  'pieris': [2, 'Trujące są liście, kwiaty i nektar, także dla psów i kotów.'],
  'glicynia': [2, 'Najgroźniejsze są nasiona i strąki, które wyglądają jak groszek.'],
  'bukszpan': [2, 'Trujące są liście i gałązki, także dla psów i kotów. Ścinki sprzątnij.'],
  'ciemiernik': [2, 'Trująca jest cała roślina, także dla psów i kotów. Sok może podrażnić skórę, więc pracuj w rękawiczkach.'],
  'tuja': [2, 'Trujące są gałązki i szyszki. Sok może podrażnić skórę.'],
  'tuja-zlota': [2, 'Trujące są gałązki i szyszki. Sok może podrażnić skórę.'],
  'trzmielina': [2, 'Trujące są wszystkie części, zwłaszcza kolorowe owoce.'],
  'trzmielina-pien': [2, 'Trujące są wszystkie części, zwłaszcza kolorowe owoce.'],
  'ostrokrzew': [2, 'Trujące są owoce, które kuszą dzieci kolorem. Szkodzi też psom i kotom.'],
  'skimmia': [2, 'Trujące są owoce i liście.'],
  'wiciokrzew': [2, 'Trujące są owoce.'],
  'winobluszcz': [2, 'Trujące są ciemne owoce.'],
  'lubin': [2, 'Najbardziej trujące są nasiona.'],
  'orlik': [2, 'Trujące są nasiona i korzenie.'],
  'barwinek': [2, 'Trująca jest cała roślina.'],
  'narcyz': [2, 'Najbardziej trujące są cebule, które łatwo pomylić z jadalnymi. Szkodzi też psom i kotom.'],
  'przebisnieg': [2, 'Najbardziej trujące są cebule.'],
  'hiacynt': [2, 'Najbardziej trujące są cebule, także dla psów i kotów. Podrażniają skórę.'],
  'tulipan': [2, 'Najbardziej trujące są cebule, zwłaszcza dla psów i kotów. Mogą podrażnić skórę.'],
  'powojnik-pozny': [2, 'Świeży sok podrażnia skórę i usta. Szkodzi też psom i kotom.'],
  'powojnik-wczesny': [2, 'Świeży sok podrażnia skórę i usta. Szkodzi też psom i kotom.'],
  'irys': [2, 'Najbardziej trujące są kłącza, także dla psów i kotów.'],
  'lilia': ['kot', 'Kotu szkodzi nawet pyłek i woda z wazonu, bo niszczą nerki. Jeśli kot miał kontakt z lilią, jedź do weterynarza od razu.'],
  'liliowiec': ['kot', 'Zjedzenie nawet małej ilości może zniszczyć kotu nerki. Jedź wtedy do weterynarza od razu.'],
  ...Object.fromEntries(['hortensja-bukietowa', 'hortensja-ogrodowa', 'hortensja-krzewiasta', 'hortensja-pnaca'].map(k => [k, [1, 'Zjedzone liście, pąki lub kwiaty szkodzą psom i kotom.']])),
  'funkia': [1, 'Zjedzone liście szkodzą psom i kotom.'],
  'piwonia': [1, 'Zjedzona, zwłaszcza korzenie, może zaszkodzić psom i kotom.'],
  'czosnek': [1, 'Czosnki, także ozdobne, szkodzą psom i kotom.'],
  'dalia': [1, 'Może podrażnić skórę i żołądek psa lub kota.'],
  'mieczyk': [1, 'Psom i kotom szkodzą zwłaszcza bulwy.'],
  'krwawnik': [1, 'Zjedzony w większej ilości szkodzi psom i kotom.'],
  'pierwiosnek': [1, 'Może zaszkodzić psom i kotom, a wrażliwym osobom podrażnić skórę.'],
  'winorosl': [1, 'Winogrona i rodzynki mogą uszkodzić psu nerki.'],
  'wisnia-ozdobna': [1, 'Liście, gałązki i pestki szkodzą zwierzętom, najbardziej gdy więdną.'],
  'jablon-ozdobna': [1, 'Pestki, liście i gałązki szkodzą zwierzętom, najbardziej gdy więdną.'],
};
