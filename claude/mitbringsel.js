/*
 * Mitbringsel von Claude: <reise-mitbringsel> <reise-mitbringsel-karte> <reise-mitbringsel-tag>
 * Was es nur hier gibt, woran man ein gutes Stück erkennt, wo man es findet und ob es mit nach Hause darf.
 * Braucht claude/module.js (davor laden). Läuft ohne Netz. Beschreibung: siehe CLAUDE.md
 *
 * Jedes Ding: id (nicht ändern, die Wunschliste hängt daran), name (kurz, für Listen), titel, art, zeit, preis,
 * text, achte (gutes Stück erkennen), wo, karte (Suche in Maps), heim (Koffer und Zoll), quelle [Titel, Adresse].
 * Das erste Ding je Ort ist der Tipp, wenn nur Zeit für eines bleibt.
 */
(() => {
  'use strict';

  const DINGE = {
    hanoi: [
      { id: 'hanoi-stempel', bild: 'stempel', name: 'Namensstempel', titel: 'Ein Stempel mit eurem Namen', art: 'Handwerk', zeit: '30 Min.', preis: 'wenige Euro',
        text: 'In der Hàng Quạt schnitzen Handwerker Stempel aus Holz, von Hand und vor euren Augen. Fertige Motive gibt es sofort, etwa Lotus, Fahrrad oder Schildkrötenturm. Auf Bestellung werden daraus euer Name, ein Siegel oder sogar ein Porträt nach Foto.',
        achte: 'Eigene Motive brauchen Zeit. Am ersten Tag bestellen, vor der Abreise abholen. Den Namen in Druckbuchstaben aufschreiben.',
        wo: 'Mehrere Werkstätten in der Hàng Quạt, eine bekannte ist die Nummer 6.', karte: '6 Hàng Quạt, Hoàn Kiếm, Hà Nội',
        heim: 'Klein und leicht, passt ins Handgepäck. Ein Stempelkissen gleich dazunehmen.',
        quelle: ['Việt Nam News · Stempelschnitzer', 'https://vietnamnews.vn/sunday/features/1660851/ha-noi-s-charming-handcrafted-wooden-stamps.html'] },
      { id: 'hanoi-dongho', bild: 'dongho', name: 'Đông-Hồ-Druck', titel: 'Die Hochzeit der Mäuse', art: 'Handwerk', zeit: '30 Min.', preis: 'wenige Euro',
        text: 'Das bekannteste Motiv aus dem Dorf Đông Hồ: Mäuse bringen der Katze Geschenke, damit sie in Ruhe heiraten können. Jede Farbe hat einen eigenen Holzstock, Schwarz kommt zuletzt. Nur noch wenige beherrschen das. Seit Dezember 2025 führt die UNESCO das Handwerk als dringend schutzbedürftig.',
        achte: 'Das Papier ist mit Muschelpulver bestrichen und schimmert, wenn ihr es schräg haltet. Leicht versetzte Farben sind ein gutes Zeichen, makellos glatt heißt meist Offsetdruck.',
        wo: 'In Kunst- und Papiergeschäften der Altstadt nach „tranh Đông Hồ“ fragen.', karte: 'Tranh Đông Hồ, Hoàn Kiếm, Hà Nội',
        heim: 'Rollen lassen und in einer Papprolle transportieren.',
        quelle: ['UNESCO · Holzschnitte aus Đông Hồ', 'https://ich.unesco.org/en/USL/craft-of-making-dong-ho-folk-woodblock-printings-01737'] },
      { id: 'hanoi-puppe', bild: 'puppe', name: 'Wasserpuppe', titel: 'Chú Tễu, der freche Ansager', art: 'Figur', zeit: '30 Min.', preis: 'wenige Euro bis mittel',
        text: 'Zöpfchen, runder Bauch, breites Grinsen: Er eröffnet die Vorstellung im Wasserpuppentheater. Chú Tễu ist der Spaßvogel des Dorfes und darf sagen, was sich sonst keiner traut.',
        achte: 'Theaterpuppen sind aus leichtem Holz geschnitzt und mit Lack wasserfest gemacht. Souvenirs sind einfacher gearbeitet. Schaut, ob sich die Arme bewegen lassen.',
        wo: 'Rund um das Thăng-Long-Theater am See und in der Altstadt.', karte: 'Nhà hát múa rối Thăng Long, 57B Đinh Tiên Hoàng, Hà Nội',
        heim: 'Gut eingewickelt in den Koffer. Die Arme brechen zuerst.',
        quelle: ['Vietnam Tourism · Traditionelle Souvenirs', 'https://vietnam.travel/things-to-do/12-traditional-vietnamese-souvenirs'] },
      { id: 'hanoi-lotustee', bild: 'lotustee', name: 'Lotustee', titel: 'Tee, der nach Lotus duftet', art: 'Zum Genießen', zeit: '30 Min.', preis: 'mittel bis teuer',
        text: 'Grüner Tee nimmt den Duft frischer Lotusblüten vom Westsee an. Für ein Kilo braucht es weit über tausend Blüten. Getrunken wird er in kleinen Schalen und ohne Eile.',
        achte: 'Echter Lotustee ist teuer und duftet zart. Riecht eine günstige Packung schon von weitem, war es Aroma.',
        wo: 'In Teegeschäften der Altstadt und am Westsee, dem Hồ Tây.', karte: 'Trà sen Tây Hồ, Hà Nội',
        heim: 'Trocken und verpackt kein Problem, auch im Handgepäck.',
        quelle: ['Local Vietnam · Souvenirs aus Hanoi', 'https://localvietnam.com/hanoi/souvenirs-hanoi/'] },
      { id: 'hanoi-omai', bild: 'omai', name: 'Ô mai', titel: 'Sauer, salzig, süß und scharf', art: 'Zum Genießen', zeit: '15 Min.', preis: 'wenige Euro',
        text: 'Marille, Pflaume oder Tamarinde, mit Salz, Zucker und Ingwer eingelegt und getrocknet. Man nascht Ô mai zum Tee. Viele Geschäfte stehen in der Hàng Đường, der alten Zuckerstraße.',
        achte: 'Zuerst kosten, das ist üblich. Danach eine gemischte Schachtel zusammenstellen lassen.',
        wo: 'Hàng Đường in der Altstadt.', karte: 'Ô mai, phố Hàng Đường, Hà Nội',
        heim: 'Verschlossene Schachteln mit Ablaufdatum nehmen. Geht im Handgepäck.',
        quelle: ['Local Vietnam · Souvenirs aus Hanoi', 'https://localvietnam.com/hanoi/souvenirs-hanoi/'] },
      { id: 'hanoi-keramik', bild: 'keramik', name: 'Bát-Tràng-Schalen', titel: 'Zwei Schalen aus dem Töpferdorf', art: 'Handwerk', zeit: 'Halber Tag', preis: 'wenige Euro bis mittel',
        text: 'In Bát Tràng am Roten Fluss wird seit Jahrhunderten getöpfert. Typisch sind blaue Pinselstriche auf Weiß und Glasuren mit feinen Rissen. In manchen Werkstätten dürft ihr selbst an die Scheibe.',
        achte: 'Selbst Getöpfertes muss noch gebrannt werden und ist selten am selben Tag fertig. Bei wenig Zeit in einem Keramikgeschäft in der Stadt kaufen.',
        wo: 'Das Dorf liegt südöstlich des Zentrums, mit dem Taxi gut erreichbar.', karte: 'Làng gốm Bát Tràng, Hà Nội',
        heim: 'Zwischen Kleidung in den Koffer. Zwei Schalen überstehen das besser als eine Teekanne.' }
    ],

    lanha: [
      { id: 'lanha-perle', bild: 'perle', name: 'Perle', titel: 'Eine einzelne Perle', art: 'Schmuck', zeit: 'Beim Landgang', preis: 'große Spanne',
        text: 'In der Bucht wachsen Zuchtperlen. Viele Schiffe halten bei einer Farm, wo ihr seht, wie eine Auster geimpft und Jahre später geöffnet wird. Eine einzelne Perle erzählt davon genauso gut wie eine ganze Kette.',
        achte: 'Fragt, welche Stücke wirklich aus der Bucht stammen und um welche Perlenart es sich handelt. Zu teuren Perlen gehören Zertifikat und Rechnung.',
        wo: 'Nur, falls euer Schiff bei einer Perlenfarm hält. Die Crew weiß es.', karte: '',
        heim: 'Ins Handgepäck. Die Rechnung für den Zoll aufheben.',
        quelle: ['Việt Nam News · Perlen aus Quảng Ninh', 'https://vietnamnews.vn/society/1109498/quang-ninh-taps-its-precious-pearl-potential.html'] },
      { id: 'lanha-linie', bild: 'linie', name: 'Insellinie', titel: 'Die Bucht in einer einzigen Linie', art: 'Kostet nichts', zeit: '10 Min.', preis: '',
        text: 'Ein Blatt Papier, ein Stift und eine Linie vom ersten bis zum letzten Felsen. Ihr zeichnet beide dieselbe Aussicht, dann kommen Datum und Uhrzeit dazu. Nebeneinander gerahmt ist das ein Bild, das sonst niemand hat.',
        achte: 'Nicht absetzen und nichts ausbessern. Die Wackler vom Wellengang gehören dazu.',
        wo: 'An Deck, am schönsten im Morgendunst.', karte: '',
        heim: 'Flach in ein Buch legen.' },
      { id: 'lanha-klang', bild: 'klang', name: 'Klang der Bucht', titel: 'Eine Minute Stille zum Mitnehmen', art: 'Kostet nichts', zeit: '1 Min.', preis: '',
        text: 'Startet abends an Deck die Sprachaufnahme am Handy und sagt eine Minute lang nichts. Wasser am Rumpf, ein Fisch, Stimmen von weit her. Daheim genügen Kopfhörer, und ihr seid wieder dort.',
        achte: 'Das Handy auf ein Tuch legen, sonst nimmt es das Brummen des Schiffs auf.',
        wo: 'Auf der windstillen Seite des Schiffs.', karte: '',
        heim: 'Wiegt nichts. Am besten gleich am zweiten Handy sichern.' },
      { id: 'lanha-honig', bild: 'honig', name: 'Cát-Bà-Honig', titel: 'Honig von der Felseninsel', art: 'Zum Genießen', zeit: 'Beim Landgang', preis: 'mittel',
        text: 'Auf Cát Bà sammeln Bienen in den Wäldern zwischen den Kalkfelsen. Der Honig der Insel gilt in Nordvietnam als Spezialität.',
        achte: 'Nur verschlossene Gläser mit Etikett kaufen. Honig aus der Plastikflasche ist oft gestreckt.',
        wo: 'Nur, falls ihr auf Cát Bà an Land geht, etwa am Markt.', karte: 'Chợ Cát Bà, Cát Hải, Hải Phòng',
        heim: 'In den Koffer. In die EU dürfen zwei Kilo pro Person.',
        quelle: ['Your Europe · Lebensmittel im Gepäck', 'https://europa.eu/youreurope/citizens/travel/carry/meat-dairy-animal/index_de.htm'] }
    ],

    cantho: [
      { id: 'cantho-khanran', bild: 'khanran', name: 'Khăn rằn', titel: 'Das karierte Tuch des Deltas', art: 'Zum Tragen', zeit: '15 Min.', preis: 'wenige Euro',
        text: 'Sonnenschutz, Schweißtuch, Gürtel: Der Khăn rằn kann alles und gehört zum Mekongdelta wie der Fluss. Er geht auf die Krama der Khmer zurück. Gewebt wird er vor allem auf der Flussinsel Long Khánh, dort seit über hundert Jahren.',
        achte: 'Klassisch ist Schwarz-Weiß. Baumwolle fühlt sich matt und weich an, Kunstfaser glatt.',
        wo: 'Am Markt beim Ninh-Kiều-Kai.', karte: 'Chợ cổ Cần Thơ, Hai Bà Trưng, Ninh Kiều, Cần Thơ',
        heim: 'Gleich umbinden, am Boot könnt ihr es brauchen.',
        quelle: ['Asia News Network · Weberinsel Long Khánh', 'https://asianews.network/weaving-a-future-for-the-traditional-scarves-of-vietnams-long-khanh/'] },
      { id: 'cantho-kakao', bild: 'kakao', name: 'Delta-Schokolade', titel: 'Schokolade vom Kakaobauern', art: 'Zum Genießen', zeit: '90 Min.', preis: 'wenige Euro',
        text: 'Im Garten Mười Cương wird Kakao geerntet, fermentiert, geröstet und gemahlen. Was ihr dort kauft, ist bis zu euch kaum hundert Meter gereist.',
        achte: 'Dunkle Tafeln und Kakaopulver vertragen Hitze besser als Milchschokolade.',
        wo: 'Kakaogarten in Phong Điền. Den Besuch vorher vom Hotel bestätigen lassen.', karte: 'Vườn ca cao Mười Cương, Mỹ Khánh, Phong Điền, Cần Thơ',
        heim: 'Dunkle Schokolade und Pulver sind erlaubt. Nicht im heißen Auto liegen lassen.',
        quelle: ['Tourism Cần Thơ · Kakaogarten', 'https://tourismcantho.vn/vuon-cacao-muoi-cuong-can-tho/'] },
      { id: 'cantho-keodua', bild: 'keodua', name: 'Kokoskaramell', titel: 'Kẹo dừa, samt Papier zu essen', art: 'Zum Genießen', zeit: '15 Min.', preis: 'wenige Euro',
        text: 'Kokosmilch, Malz und Zucker werden langsam gerührt, geschnitten und in Reispapier gewickelt, das man mitisst. In kleinen Werkstätten könnt ihr beim Rühren und Wickeln zuschauen.',
        achte: 'Frisch ist das Karamell weich. Vorsicht bei der Sorte mit Durian, die riecht man durch den Koffer.',
        wo: 'In den Werkstätten bei Bootsausflügen und am Markt.', karte: 'Kẹo dừa, Ninh Kiều, Cần Thơ',
        heim: 'Geht im Handgepäck. Nicht in die Sonne legen.',
        quelle: ['Vietnam Airlines · Werkstätten bei Cần Thơ', 'https://www.vietnamairlines.com/at/vi/plan-book/travel/travel-guide/can-tho-co-gi-choi'] },
      { id: 'cantho-staebchen', bild: 'staebchen', name: 'Kokosholz-Stäbchen', titel: 'Zwei Paar Stäbchen aus Kokosholz', art: 'Handwerk', zeit: '15 Min.', preis: 'wenige Euro',
        text: 'Der Stamm alter Kokospalmen ist hart und dunkel gesprenkelt. Im Delta entstehen daraus Stäbchen, Löffel und Schalen. Damit hat die nächste Nudelsuppe daheim ihre eigene Geschichte.',
        achte: 'Das Muster aus hellen und dunklen Fasern ist gewachsen, nicht gedruckt. Unlackierte Stücke daheim einölen.',
        wo: 'Am Markt beim Ninh-Kiều-Kai und in den Kokoswerkstätten.', karte: 'Chợ cổ Cần Thơ, Hai Bà Trưng, Ninh Kiều, Cần Thơ',
        heim: 'Leicht und unzerbrechlich.' },
      { id: 'cantho-korb', bild: 'korb', name: 'Hyazinthenkorb', titel: 'Ein Korb aus einer Plage', art: 'Handwerk', zeit: '15 Min.', preis: 'wenige Euro bis mittel',
        text: 'Wasserhyazinthen verstopfen im Delta ganze Kanäle. Getrocknet lassen sich ihre Stängel flechten, und so werden aus dem Unkraut Körbe, Taschen und Untersetzer.',
        achte: 'Vor dem Kauf daran riechen. Modrig heißt, er war nicht ganz trocken.',
        wo: 'Am Markt und in Läden mit Flechtwaren, gesucht ist „lục bình“.', karte: 'Đồ đan lục bình, Cần Thơ',
        heim: 'Untersetzer oder eine flache Tasche brauchen am wenigsten Platz. Trocken einpacken.' }
    ],

    saigon: [
      { id: 'saigon-phin', bild: 'phin', name: 'Phin und Bohnen', titel: 'Der Kaffee, der sich Zeit lässt', art: 'Zum Genießen', zeit: '20 Min.', preis: 'wenige Euro',
        text: 'Ein kleiner Metallfilter, kräftiger Robusta, gezuckerte Kondensmilch: Mehr braucht es nicht, damit es daheim nach Saigon schmeckt. Zwei gehäufte Löffel, ein Schluck heißes Wasser zum Quellen, dann auffüllen und warten.',
        achte: 'Nach „cà phê nguyên chất“ fragen, reinem Kaffee. Billige Mischungen enthalten oft Mais, Soja oder Aroma.',
        wo: 'In Röstereien und Cafés, den Filter auch am Markt.', karte: 'Cà phê rang xay, Quận 1, Ho Chi Minh City',
        heim: 'Geröstet und verpackt kein Problem. Die Kondensmilch daheim kaufen, Milchprodukte dürfen nicht mit.',
        quelle: ['Vietnam Tourism · Traditionelle Souvenirs', 'https://vietnam.travel/things-to-do/12-traditional-vietnamese-souvenirs'] },
      { id: 'saigon-marken', bild: 'marken', name: 'Briefmarken', titel: 'Marken aus dem Hauptpostamt', art: 'Zum Sammeln', zeit: '20 Min.', preis: 'wenige Euro',
        text: 'Vietnamesische Briefmarken sind kleine Plakate: Vögel, Boote, Feste. Kauft ein paar schöne zum Behalten und eine für eine Karte an euch selbst. Wahrscheinlich kommt sie nach euch an, mit Stempel aus Saigon.',
        achte: 'Für die Karte nach Österreich am Schalter nach dem richtigen Porto fragen.',
        wo: 'Hauptpostamt, direkt am Schalter.', karte: 'Bưu điện Trung tâm Sài Gòn, 2 Công xã Paris, Ho Chi Minh City',
        heim: 'Flach ins Buch legen.' },
      { id: 'saigon-marou', bild: 'tafel', name: 'Provinz-Schokolade', titel: 'Schokolade nach Provinzen', art: 'Zum Genießen', zeit: '30 Min.', preis: 'wenige Euro je Tafel',
        text: 'Marou macht in Saigon Schokolade von der Bohne bis zur Tafel. Jede dunkle Sorte kommt aus einer einzigen Provinz und schmeckt anders, etwa Tiền Giang, Bến Tre oder Đồng Nai. Zwei nebeneinander kosten ist der halbe Spaß.',
        achte: 'Das kleine Set mit mehreren Herkünften ist ein gutes Geschenk. Wer in Cần Thơ den Kakaogarten gesehen hat, kennt den Anfang der Geschichte.',
        wo: 'Maison Marou in der Calmette, mit Café.', karte: 'Maison Marou, 169 Calmette, Ho Chi Minh City',
        heim: 'Dunkle Schokolade ist erlaubt. Kühl und trocken halten.',
        quelle: ['Marou · Über die Herkunft', 'https://marouchocolate.com/sustainability/'] },
      { id: 'saigon-lack', bild: 'lack', name: 'Lackarbeit', titel: 'Lack und Eierschale', art: 'Handwerk', zeit: '45 Min.', preis: 'mittel bis teuer',
        text: 'Schicht um Schicht wird Lack aufgetragen, getrocknet und geschliffen, oft wochenlang. Reines Weiß kann der Lack nicht. Dafür legen die Handwerker zerbrochene Eierschale ein, Stück für Stück.',
        achte: 'Gute Stücke sind glatt wie Glas und wirken tief. Blasen oder Nähte am Rand verraten schnelle Ware aus Kunststoff.',
        wo: 'In Galerien und Werkstätten im ersten Bezirk, gesucht ist „sơn mài“.', karte: 'Sơn mài, Đồng Khởi, Ho Chi Minh City',
        heim: 'Eine kleine Dose oder Schale wählen, im Koffer polstern.' },
      { id: 'saigon-aodai', bild: 'aodai', name: 'Áo dài', titel: 'Ein Áo dài nach Maß', art: 'Zum Tragen', zeit: 'Zwei Termine', preis: 'mittel bis teuer',
        text: '„Langes Hemd“ heißt das wörtlich, und es sitzt nur, wenn jemand Maß genommen hat. Viele Schneidereien nähen in ein bis zwei Tagen. Es gibt ihn auch für Männer.',
        achte: 'Am ersten Tag Stoff und Maß, am letzten die Anprobe. Vorher klären, ob Änderungen im Preis enthalten sind.',
        wo: 'Schneidereien in der Pasteur und rund um den Bến-Thành-Markt.', karte: 'May áo dài, Pasteur, Ho Chi Minh City',
        heim: 'Zusammengelegt kaum größer als ein Hemd.' },
      { id: 'saigon-buch', bild: 'buch', name: 'Bilderbuch', titel: 'Ein Bilderbuch, das ihr selbst erzählt', art: 'Zum Sammeln', zeit: '30 Min.', preis: 'wenige Euro',
        text: 'In der Bücherstraße neben der Post gibt es vietnamesische Kinderbücher mit wunderbaren Zeichnungen. Sucht eines aus, erfindet die Handlung und schreibt sie auf die letzte Seite.',
        achte: 'Je weniger Text, desto mehr Platz für eure Version.',
        wo: 'Nguyễn Văn Bình, die kurze Gasse neben dem Hauptpostamt.', karte: 'Đường sách Nguyễn Văn Bình, Ho Chi Minh City',
        heim: 'Flach und leicht.' }
    ],

    muine: [
      { id: 'muine-sand', bild: 'sand', name: 'Sandbild im Glas', titel: 'Die Dünen, in ein Glas geschichtet', art: 'Handwerk', zeit: '45 Min.', preis: 'mittel',
        text: 'Weiß, gelb, rot, braun: Der Sand rund um Phan Thiết hat viele Farben, ganz ohne Färben. Daraus werden im Glas Landschaften geschichtet, ohne Kleber, Löffel für Löffel. In Vietnam hat diese Kunst 2001 genau hier begonnen. In der Werkstatt von Phi Long lernen sie auch junge Menschen mit Behinderung.',
        achte: 'Kleine Gläser reisen besser als große. Das Glas sollte bis oben gefüllt und fest verschlossen sein, sonst verrutscht das Bild.',
        wo: 'Werkstatt Phi Long in Phan Thiết. Vorher vom Hotel anrufen lassen, ob offen ist.', karte: 'Tranh cát Phi Long, Thủ Khoa Huân, Phan Thiết',
        heim: 'Aufrecht und gepolstert ins Handgepäck.',
        quelle: ['Vietnam Pictorial · Sandbilder von Phi Long', 'https://vietnam.vnanet.vn/english/print/artistic-works-from-sand-40124.html'] },
      { id: 'muine-nuocmam', bild: 'nuocmam', name: 'Fischsauce', titel: 'Der erste Abzug aus dem Fass', art: 'Zum Genießen', zeit: '60 Min.', preis: 'wenige Euro',
        text: 'Sardellen und Salz, viele Monate im Holzfass: Phan Thiết lebt davon seit Generationen. Der erste Abzug heißt „nước mắm nhĩ“ und gilt als der beste.',
        achte: 'Je höher die Zahl vor °N, desto kräftiger. Auf der Zutatenliste sollten nur Fisch und Salz stehen.',
        wo: 'Im Fischsaucenmuseum könnt ihr vorher vergleichen.', karte: 'Bảo tàng nước mắm Làng Chài Xưa, 360 Nguyễn Thông, Phan Thiết',
        heim: 'Im Aufgabegepäck von Vietnam Airlines höchstens drei Liter pro Person. Kunststoffflaschen zu maximal 95 % füllen, Deckel abkleben und in einer zugeklebten Styroporbox verstauen. Bei ATR 72 und anderen Fluglinien vorher nachfragen.',
        quelle: ['Vietnam Airlines · Gepäck mit Geruch', 'https://www.vietnamairlines.com/at/en/travel-information/baggage/restricted-baggage/ordor-baggage'] },
      { id: 'muine-korbboot', bild: 'korbboot', name: 'Kleines Korbboot', titel: 'Ein Korbboot für den Schlüsselbund', art: 'Handwerk', zeit: '20 Min.', preis: 'wenige Euro',
        text: 'Die runden Boote der Fischer sind geflochten wie ein Korb. Haltet am Markt Ausschau nach einer kleinen Schale im selben Muster. Daheim liegen darin Schlüssel, Obst oder Kleingeld.',
        achte: 'Enges Geflecht und ein fest gewickelter Rand. Findet ihr kein Modell, tut es jeder flache Bambuskorb.',
        wo: 'Am Markt in Phan Thiết.', karte: 'Chợ Phan Thiết',
        heim: 'Mit Socken füllen, dann verliert ihr keinen Platz im Koffer.' },
      { id: 'muine-frucht', bild: 'drachenfrucht', name: 'Getrocknete Drachenfrucht', titel: 'Drachenfrucht, die die Reise aushält', art: 'Zum Genießen', zeit: '10 Min.', preis: 'wenige Euro',
        text: 'In dünnen Scheiben getrocknet sieht sie aus wie ein Kirchenfenster, pink oder weiß mit vielen schwarzen Punkten. Gut zu Tee, noch besser über Joghurt.',
        achte: 'Ohne Zuckerzusatz kaufen. Pinke Sorten färben Finger und Zunge.',
        wo: 'An Obstständen und in Supermärkten, gesucht ist „thanh long sấy“.', karte: 'Thanh long sấy, Phan Thiết',
        heim: 'Verpackt und getrocknet in Ordnung. Frische Früchte bleiben hier.' },
      { id: 'muine-cham', bild: 'cham', name: 'Cham-Stoff', titel: 'Rauten von den Turmbauern', art: 'Handwerk', zeit: '45 Min.', preis: 'wenige Euro bis mittel',
        text: 'Die Cham haben die Ziegeltürme über der Küste gebaut und weben bis heute. Die schmalen Bänder und Tücher leben von Rauten und Haken in kräftigen Farben.',
        achte: 'Dreht den Stoff um. Bei Gewebtem seht ihr das Muster auch hinten, bei Bedrucktem ist die Rückseite blass.',
        wo: 'Bei den Türmen Po Sah Inư nachfragen.', karte: 'Tháp Chăm Po Sah Inư, Phú Hài, Phan Thiết',
        heim: 'Ein schmales Band wird daheim zum Tischläufer.' }
    ],

    siemreap: [
      { id: 'siemreap-krama', bild: 'krama', name: 'Krama', titel: 'Die Krama, Tuch für ein ganzes Leben', art: 'Zum Tragen', zeit: '20 Min.', preis: 'wenige Euro bis mittel',
        text: 'Schal, Hut, Tragetuch, Hängematte für Babys: Für die Krama gibt es in Kambodscha kaum ein Problem, das sie nicht löst. Seit Dezember 2024 gehört sie zum immateriellen Kulturerbe der UNESCO.',
        achte: 'Handgewebte Baumwolle hat kleine Unregelmäßigkeiten und wird mit jedem Waschen weicher. Glänzt sie und knistert, ist es Kunstfaser.',
        wo: 'Am Made in Cambodia Market verkaufen die Werkstätten selbst.', karte: 'Made in Cambodia Market, Oum Khun Street, Siem Reap',
        heim: 'Am Tempel gleich als Sonnenschutz tragen.',
        quelle: ['Kulturministerium Kambodscha · Krama', 'https://mcfa.gov.kh/?p=5630'] },
      { id: 'siemreap-pfeffer', bild: 'pfeffer', name: 'Kampot-Pfeffer', titel: 'Der Pfeffer mit eigenem Namen', art: 'Zum Genießen', zeit: '15 Min.', preis: 'wenige Euro bis mittel',
        text: 'Er wächst nur im Süden Kambodschas, sein Name ist seit 2010 geschützt. Schwarz ist kräftig, Rot fruchtig, Weiß mild. Daneben liegt oft Palmzucker in runden Scheiben, der passt gut dazu.',
        achte: 'Es gibt viele Fälschungen. Verschlossene Packung mit Herkunftssiegel nehmen, lose Ware am Nachtmarkt lieber nicht.',
        wo: 'In guten Feinkostläden und am Made in Cambodia Market.', karte: 'Kampot pepper shop, Siem Reap',
        heim: 'Trocken und verpackt, ideal fürs Handgepäck.',
        quelle: ['Culture Trip · Nur in Kambodscha', 'https://www.theculturetrip.com/asia/cambodia/articles/10-things-you-can-only-buy-in-cambodia'] },
      { id: 'siemreap-schatten', bild: 'schatten', name: 'Schattenfigur', titel: 'Ein Affengeneral aus Leder', art: 'Figur', zeit: '30 Min.', preis: 'wenige Euro bis mittel',
        text: 'Für das Schattentheater werden Figuren aus dem Reamker, dem Heldenepos der Khmer, in Leder gestanzt. Hanuman, der Affengeneral, ist der Publikumsliebling. Vor eine Lampe gehalten, spielt er sofort los.',
        achte: 'Bei Handarbeit sind nicht alle Löcher gleich. Fragt nach der Tierart, üblich ist Rind.',
        wo: 'Am Angkor Night Market und in Werkstätten der Stadt.', karte: 'Angkor Night Market, Siem Reap',
        heim: 'Flach zwischen zwei Kartons in den Koffer.' },
      { id: 'siemreap-koenig', bild: 'koenig', name: 'Kopf des Königs', titel: 'Das Lächeln von Jayavarman VII.', art: 'Figur', zeit: '45 Min.', preis: 'mittel bis teuer',
        text: 'Er ließ den Bayon bauen und im ganzen Reich Krankenhäuser errichten. Sein Porträt zeigt ihn mit geschlossenen Augen und einem kaum sichtbaren Lächeln. Das Original steht im Nationalmuseum in Phnom Penh, schöne Nachbildungen kommen aus den Steinmetzwerkstätten von Siem Reap.',
        achte: 'Verlangt eine offizielle Rechnung. Echte Kunst aus Angkor darf das Land nicht verlassen, und eine gute Kopie kann man verwechseln.',
        wo: 'Werkstatt von Artisans Angkor in der Stadt, dort könnt ihr auch zuschauen.', karte: 'Artisans Angkor, Stung Thmey Street, Siem Reap',
        heim: 'Stein ist schwer. Handgroß genügt.',
        quelle: ['Artisans Angkor · Stadtwerkstatt', 'https://artisansangkor.com/visit-us/siem-reap/'] },
      { id: 'siemreap-sombai', bild: 'sombai', name: 'Bemalte Flasche', titel: 'Reisschnaps in bemalter Flasche', art: 'Zum Genießen', zeit: '45 Min.', preis: 'mittel',
        text: 'Sombai setzt Reisschnaps mit Früchten und Gewürzen an und füllt ihn in handbemalte Flaschen. Vor dem Kauf wird gekostet. Ist sie leer, wird daraus eine Vase.',
        achte: 'Die kleinen Flaschen sind ein gutes Geschenk und leichter zu verpacken.',
        wo: 'Im Holzhaus von Sombai in Siem Reap.', karte: 'Sombai Liqueur, Siem Reap',
        heim: 'Nur im Koffer. Über 22 % Alkohol ist ein Liter pro Person abgabenfrei.',
        quelle: ['Siemreap.net · Geschenke', 'https://www.siemreap.net/attractions/shopping/souvenir-gift-shops-in-siem-reap/'] },
      { id: 'siemreap-pass', bild: 'pass', name: 'Angkor-Pass', titel: 'Euer Gesicht neben Angkor Wat', art: 'Kostet nichts extra', zeit: '', preis: '',
        text: 'Auf den Pässen für drei und sieben Tage ist euer eigenes Foto gedruckt. Verschwitzt, müde, glücklich: ein ehrlicheres Andenken gibt es nicht. Das Tagesticket kommt ohne Bild aus, aufheben lohnt sich trotzdem.',
        achte: 'Wer online kauft, bekommt nur einen Code. Den gedruckten Pass gibt es am Schalter.',
        wo: 'Am offiziellen Ticketschalter von Angkor Enterprise.', karte: 'Angkor Enterprise Ticket Office, Siem Reap',
        heim: 'Nicht in die Hosentasche stecken. Gehört ins Reisebuch.',
        quelle: ['Angkor Enterprise · Fragen zum Ticket', 'https://www.angkorenterprise.gov.kh/en/faqs'] }
    ],

    luang: [
      { id: 'luang-naga', bild: 'naga', name: 'Naga-Schal', titel: 'Ein Schal, den die Naga bewacht', art: 'Zum Tragen', zeit: '60 Min.', preis: 'mittel bis teuer',
        text: 'Die Naga lebt als Schlangenwesen im Mekong und gilt als Ahnin, die auf die Menschen aufpasst. Darum weben Frauen in Laos sie in Schals und Röcke. Seit 2023 ist dieses Handwerk immaterielles Kulturerbe der UNESCO.',
        achte: 'Das Muster ist gewebt, nicht gestickt und nicht gedruckt. Sucht den gezackten Kamm der Schlange und fragt, wer den Schal gewebt hat.',
        wo: 'Direkt bei den Weberinnen im Dorf Ban Xang Khong oder bei Ock Pop Tok am Mekong.', karte: 'Ban Xang Khong, Luang Prabang',
        heim: 'Rollen statt falten, dann bleibt die Seide glatt.',
        quelle: ['UNESCO · Naga-Weberei in Laos', 'https://ich.unesco.org/en/RL/traditional-craft-of-naga-motif-weaving-in-lao-communities-01973'] },
      { id: 'luang-papier', bild: 'stern', name: 'Papier aus Baumrinde', titel: 'Ein Stern aus Maulbeerbaumrinde', art: 'Handwerk', zeit: '45 Min.', preis: 'wenige Euro',
        text: 'Saa-Papier wird aus der Rinde des Maulbeerbaums geschöpft und in der Sonne getrocknet, oft mit Blättern und Blüten darin. Daraus werden Hefte, Karten und die Sternlampen, die ihr überall in der Stadt leuchten seht.',
        achte: 'Gegen das Licht halten: Lange Fasern kreuz und quer zeigen, dass es geschöpft ist.',
        wo: 'In Ban Xang Khong könnt ihr beim Schöpfen zuschauen und direkt kaufen.', karte: 'Saa paper, Ban Xang Khong, Luang Prabang',
        heim: 'Sternlampen lassen sich flach falten. In eine Mappe legen.' },
      { id: 'luang-loeffel', bild: 'loeffel', name: 'Löffel aus Kriegsschrott', titel: 'Ein Löffel mit schwerer Geschichte', art: 'Handwerk', zeit: '20 Min.', preis: 'wenige Euro',
        text: 'Laos wurde in den 1960ern und 70ern so schwer bombardiert wie kaum ein anderes Land. Im Dorf Ban Napia schmelzen Familien Aluminium aus dem Kriegsschrott ein und gießen Löffel und Schmuck. Ein kleines Stück, über das man daheim ins Reden kommt.',
        achte: 'Nur fertig Gegossenes aus einem Laden, der die Herkunft kennt. Das Sammeln ist gefährlich, und am Nachtmarkt lässt sich die Herkunft oft nicht klären. Niemals Munitionsteile kaufen.',
        wo: 'Im Fair-Trade-Laden Ma Te Sai oder im UXO-Besucherzentrum nachfragen.', karte: 'Ma Te Sai, Luang Prabang',
        heim: 'Löffel oder Armreif sind unproblematisch. Alles, was nach Munition aussieht, hält euch am Flughafen auf.',
        quelle: ['ASEF culture360 · Aus Bomben wird Schmuck', 'https://culture360.asef.org/insights/bombs-laos-upcycling-deadly-legacy/'] },
      { id: 'luang-geschichten', bild: 'geschichten', name: 'Geschichtentuch', titel: 'Ein Leben, in Stoff gestickt', art: 'Handwerk', zeit: '30 Min.', preis: 'mittel',
        text: 'Auf den Geschichtentüchern der Hmong steht kein Text, aber alles ist da: Reisernte, Dorffest, Tiere, manchmal auch die Flucht über den Mekong. Lest es von links oben wie eine Bildergeschichte.',
        achte: 'Leicht ungleiche Stiche sind ein Zeichen für Handarbeit. Fragt, ob die Verkäuferin selbst gestickt hat und was zu sehen ist.',
        wo: 'Am Nachtmarkt in der Sisavangvong Road.', karte: 'Luang Prabang Night Market, Sisavangvong Road',
        heim: 'Wiegt nichts. Daheim rahmen oder als Polsterbezug verwenden.' },
      { id: 'luang-algen', bild: 'algen', name: 'Mekong-Algen', titel: 'Khai Phaen, der Fluss zum Knabbern', art: 'Zum Genießen', zeit: '10 Min.', preis: 'wenige Euro',
        text: 'Flussalgen, zu Blättern gepresst, mit Sesam, Knoblauch und Tomate belegt und in der Sonne getrocknet. Daheim nur ein paar Sekunden in heißem Öl ausbacken.',
        achte: 'Die Blätter sollen trocken und knackig sein, dunkelgrün und ohne weiße Flecken.',
        wo: 'Am Morgenmarkt und in Lebensmittelgeschäften.', karte: 'Luang Prabang Morning Market',
        heim: 'Flach in den Koffer, zwischen zwei Hefte. Verpackte Ware nehmen.' },
      { id: 'luang-kaffee', bild: 'kaffee', name: 'Laos-Kaffee', titel: 'Kaffee vom Bolaven-Plateau', art: 'Zum Genießen', zeit: '15 Min.', preis: 'wenige Euro bis mittel',
        text: 'Im Süden von Laos wächst auf alter Vulkanerde Kaffee, den daheim kaum jemand kennt. Er ist feiner als der kräftige Robusta aus Vietnam. Zusammen ergibt das eine schöne Verkostung.',
        achte: 'Ganze Bohnen mit Röstdatum nehmen.',
        wo: 'In Cafés und Läden entlang der Sisavangvong Road.', karte: 'Lao coffee beans, Sisavangvong Road, Luang Prabang',
        heim: 'Geröstet und verpackt kein Problem.' }
    ]
  };

  /* Was man hier genießt, aber nicht einpackt */
  const NICHT = {
    lanha: 'Muscheln, Korallen und Steine bleiben in der Bucht. Viele Arten sind geschützt.',
    cantho: 'Bánh pía, das Blättergebäck mit Durian, enthält meist Schweineschmalz und gesalzenen Dotter. Unbedingt kosten, aber nicht einpacken.',
    muine: 'Frische Drachenfrucht bräuchte für die EU ein Pflanzengesundheitszeugnis. Esst sie hier, so gut wird sie daheim ohnehin nicht.',
    siemreap: 'Alte Figuren, Scherben und Reliefteile. Wer euch Echtes aus Angkor anbietet, bietet euch Diebesgut an.',
    luang: 'Jaew Bong, die süßscharfe Chilipaste, enthält klassisch Büffelhaut und darf dann nicht in die EU. Fragt nach einer Sorte ohne Fleisch. Alte Buddhafiguren dürfen Laos nicht verlassen, auch für neue wird oft eine Genehmigung verlangt.'
  };

  /* Aus jedem Land ein Stück, das zusammengehört */
  const SAMMLUNGEN = [
    { id: 'tuecher', titel: 'Drei Tücher', dinge: ['cantho-khanran', 'siemreap-krama', 'luang-naga'],
      text: 'Schwarz-weiß aus dem Delta, bunt kariert aus Kambodscha, gewebte Schlangen aus Laos. Alle drei sind leicht und jedes hat eine eigene Geschichte.' },
    { id: 'papier', titel: 'Drei Blätter für einen Rahmen', dinge: ['hanoi-dongho', 'siemreap-pass', 'luang-papier'],
      text: 'Ein Holzschnitt, ein Ticket, ein Bogen Baumrinde. Zusammen gerahmt hängt die ganze Reise an einer Wand.' },
    { id: 'abend', titel: 'Ein Abend daheim', dinge: ['luang-algen', 'siemreap-pfeffer', 'saigon-phin'],
      text: 'Khai Phaen zum Knabbern, Rindfleisch mit Pfeffer, Salz und Limette, zum Schluss ein tropfender Phin. Ladet jemanden ein und erzählt.' }
  ];

  const ZOLL = {
    stand: 'Stand Dezember 2026, für die Einreise nach Österreich',
    ja: [
      'Sonstige Waren zum persönlichen Gebrauch oder als Geschenk sind bei Flugreisen bis insgesamt 430 Euro pro Person abgabenfrei. Ein einzelnes teures Stück lässt sich nicht auf zwei Personen aufteilen.',
      'Kaffee, Tee, Gewürze, Trockenfrüchte und dunkle Schokolade, verpackt und mit Etikett.',
      'Fisch und Fischsauce bis 20 Kilo, Honig bis 2 Kilo pro Person.',
      'Alkohol: ein Liter über 22 % oder zwei Liter bis 22 %.'
    ],
    nein: [
      'Fleisch und Milchprodukte, auch als Zutat in Würsten, Pasten und Gebäck.',
      'Frisches Obst, Samen und Pflanzen ohne Pflanzengesundheitszeugnis.',
      'Schlangenschnaps, Schildpatt, Elfenbein, Korallen und Muscheln. Vieles davon fällt unter den Artenschutz.',
      'Antiquitäten. Für Nachbildungen von Statuen eine Rechnung mitnehmen.'
    ],
    tipp: 'Flüssiges über 100 ml gehört in den Koffer. Rechnungen im Handgepäck aufheben.',
    quellen: [
      ['Finanzministerium · Freigrenzen', 'https://www.bmf.gv.at/themen/zoll/reise/einreise-aus-nicht-eu-staaten/freimengen-freigrenze.html'],
      ['Your Europe · Lebensmittel im Gepäck', 'https://europa.eu/youreurope/citizens/travel/carry/meat-dairy-animal/index_de.htm'],
      ['Landwirtschaftsministerium · Pflanzliche Souvenirs', 'https://www.bmluk.gv.at/service/presse/klima-umwelt/2026/vorsicht-bei-pflanzlichen-urlaubssouvenirs.html'],
      ['Finanzministerium · Artenschutz', 'https://www.bmf.gv.at/presse/pressemeldungen/2025/juli/zoll-reisezeit.html'],
      ['Lao Trade Portal · Ausfuhr von Kulturgut', 'https://ftp.laotradeportal.gov.la/en-gb/search-measure/view/4']
    ]
  };

  const AUS = { hanoi: 'aus Hanoi', lanha: 'aus der Lan-Hạ-Bucht', cantho: 'aus Cần Thơ', saigon: 'aus Saigon', muine: 'aus Mũi Né', siemreap: 'aus Siem Reap', luang: 'aus Luang Prabang' };
  const IN = { hanoi: 'in Hanoi', lanha: 'in der Lan-Hạ-Bucht', cantho: 'in Cần Thơ', saigon: 'in Saigon', muine: 'in Mũi Né', siemreap: 'in Siem Reap', luang: 'in Luang Prabang' };
  const GRUND = { hanoi: '#f1dba6', lanha: '#cfe1d8', cantho: '#e5ddb2', saigon: '#f2cfbf', muine: '#f4d3a6', siemreap: '#e9d7ae', luang: '#edcab7' };

  const ALLE = Object.entries(DINGE).flatMap(([ort, liste]) => liste.map(d => ({ ...d, ort })));
  const ding = id => ALLE.find(d => d.id === id);

  /* ---------- Holzschnitte ----------
   * Gleiche Bildsprache wie in module.js: f Farbflächen, l Konturen. Eigene Liste, damit das Memory unverändert bleibt.
   */
  const karo = (x, y, b, h, n, klasse) => {
    let s = '';
    for (let i = 0; i < n; i++) for (let j = 0; j * (b / n) < h - 1; j++) if ((i + j) % 2 === 0) s += 'M' + (x + i * b / n).toFixed(1) + ' ' + (y + j * b / n).toFixed(1) + 'h' + (b / n).toFixed(1) + 'v' + Math.min(b / n, h - j * b / n).toFixed(1) + 'h-' + (b / n).toFixed(1) + 'Z';
    return '<path class="' + klasse + '" d="' + s + '"/>';
  };
  const fransen = (x, y, b, n, l) => Array.from({ length: n }, (_, i) => 'M' + (x + 2 + i * (b - 4) / (n - 1)).toFixed(1) + ' ' + y + 'v' + l).join('');
  const tuch = (f1, f2) => ({
    f: '<path class="' + f1 + '" d="M16 14H62V80H16Z"/>' + karo(16, 14, 46, 66, 4, f2) + '<path class="' + f1 + '" d="M52 28H86V74H52Z"/>' + karo(52, 28, 34, 46, 3, f2),
    l: '<path d="M16 14H62V28M16 14V80H52M52 28H86V74H52Z"/><path d="' + fransen(16, 80, 36, 7, 9) + fransen(52, 74, 34, 7, 9) + '"/><path d="M10 14H92M10 11V17M92 11V17M62 28V14"/>'
  });
  const BILDER = {
    stempel: {
      f: '<path class="c" d="M20 40Q12 26 20 18Q24 6 35 6Q46 6 50 18Q58 26 50 40Z"/><path class="b" d="M10 40H60V58H10Z"/><path class="b" d="M54 62 92 58 96 92 58 96Z"/>',
      l: '<path d="M20 40Q12 26 20 18Q24 6 35 6Q46 6 50 18Q58 26 50 40M10 40H60V58H10ZM10 50H60M28 14Q24 24 28 34M42 14Q46 24 42 34"/><path class="hell" d="M75 66Q84 76 76 86Q67 78 75 66ZM64 74Q74 74 76 86Q66 88 64 74ZM86 72Q78 75 76 86Q87 85 86 72Z"/><path d="M14 64H46M18 70H40"/>'
    },
    dongho: {
      f: '<path class="papierk" d="M12 8H88V92H12Z"/><path class="g" d="M12 8H88V92H12Z"/><path class="b" d="M34 50Q48 42 60 52L66 78H28Z"/><path class="c" d="M28 78H66V84H28Z"/><path class="e" d="M44 46Q32 40 36 30Q42 22 54 26Q66 30 74 36Q66 46 54 46Z"/><path class="d" d="M70 50H84V62H70Z"/>',
      l: '<path d="M12 8H88V92H12Z"/><path d="M44 46Q32 40 36 30Q42 22 54 26Q66 30 74 36Q66 46 54 46ZM34 50Q48 42 60 52L66 78H28ZM28 78V84H66V78M36 84V88H42M54 84V88H60M29 72Q16 72 20 58Q22 48 17 44"/><circle class="papierk" cx="37" cy="24" r="7"/><circle class="papierk" cx="49" cy="20" r="6"/><circle class="k" cx="59" cy="33" r="2"/><circle class="k" cx="74" cy="36" r="2.2"/><path d="M66 40 78 44M66 42 76 49M56 56 70 52"/><path d="M77 50V14M77 16Q84 18 83 28Q79 24 77 26M70 50H84V62H70ZM70 56H84"/><path class="rot" d="M18 14H26M18 18H24"/>'
    },
    puppe: {
      f: '<path class="g" d="M30 50Q24 72 34 80H66Q76 72 70 50Q50 40 30 50Z"/><path class="g" d="M66 48Q78 44 80 20L90 22Q92 50 70 62ZM34 48Q18 52 12 68L21 73Q28 62 36 60Z"/><circle class="e" cx="50" cy="30" r="19"/><path class="k" d="M33 22Q30 6 40 8Q46 12 42 20ZM67 22Q70 6 60 8Q54 12 58 20Z"/><path class="b" d="M29 66Q50 78 71 66L74 86H26Z"/><path class="a" d="M0 84H100V98H0Z"/>',
      l: '<path d="M34 48Q18 52 12 68L21 73Q28 62 33 60M66 48Q78 44 80 20L90 22Q92 50 70 60M33 47Q24 58 29 67M67 47Q76 58 71 67M29 66Q50 78 71 66L74 86H26Z"/><circle class="papier" cx="50" cy="30" r="19"/><circle class="k" cx="42" cy="28" r="2.2"/><circle class="k" cx="58" cy="28" r="2.2"/><path d="M38 23Q42 20 46 23M54 23Q58 20 62 23M48 33Q50 35 52 33"/><path class="rot" d="M40 38Q50 46 60 38"/><circle class="k" cx="50" cy="61" r="1.8"/><path d="M79 14V8M86 14 89 9M93 18 98 15"/><path class="hell" d="M4 91Q16 86 28 91T52 91T76 91T98 90"/><path d="M0 84Q14 80 28 84T56 84T84 84T100 84"/>'
    },
    lotustee: {
      f: '<path class="g" d="M50 8Q62 26 50 44Q38 26 50 8Z"/><path class="g" d="M30 16Q48 24 50 44Q32 42 30 16ZM70 16Q52 24 50 44Q68 42 70 16Z"/><path class="b" d="M16 30Q38 28 50 44Q26 52 16 30ZM84 30Q62 28 50 44Q74 52 84 30Z"/><path class="e" d="M22 54H78Q76 82 60 86H40Q24 82 22 54Z"/><path class="d" d="M26 58H74Q73 64 72 66H28Q27 64 26 58Z"/><path class="c" d="M24 88H76V94H24Z"/>',
      l: '<path d="M16 30Q38 28 50 44Q26 52 16 30ZM84 30Q62 28 50 44Q74 52 84 30ZM30 16Q48 24 50 44Q32 42 30 16ZM70 16Q52 24 50 44Q68 42 70 16Z"/><path d="M50 8Q62 26 50 44Q38 26 50 8ZM50 20V34M22 54H78Q76 82 60 86H40Q24 82 22 54ZM24 88H76V94H24ZM26 64H74"/><path d="M40 74Q50 80 60 74"/>'
    },
    omai: {
      f: '<path class="e" d="M24 24H76Q84 34 84 46V84Q84 92 76 92H24Q16 92 16 84V46Q16 34 24 24Z"/><path class="b" d="M26 8H74V24H26Z"/><circle class="c" cx="32" cy="78" r="10"/><circle class="b" cx="52" cy="80" r="10"/><circle class="c" cx="70" cy="76" r="10"/><circle class="d" cx="40" cy="62" r="10"/><circle class="c" cx="60" cy="60" r="10"/>',
      l: '<path d="M24 24H76Q84 34 84 46V84Q84 92 76 92H24Q16 92 16 84V46Q16 34 24 24ZM26 8H74V24H26ZM34 8V24M42 8V24M50 8V24M58 8V24M66 8V24"/><circle cx="32" cy="78" r="10"/><circle cx="52" cy="80" r="10"/><circle cx="70" cy="76" r="10"/><circle cx="40" cy="62" r="10"/><circle cx="60" cy="60" r="10"/><path d="M28 76Q32 80 36 76M48 78Q52 82 56 78M66 74Q70 78 74 74M36 60Q40 64 44 60M56 58Q60 62 64 58"/><path class="rot" d="M30 36H56M30 42H46"/>'
    },
    keramik: {
      f: '<path class="e" d="M8 40H64Q62 74 46 78H26Q10 74 8 40Z"/><path class="a" d="M10 48H62L60 58H12Z"/><path class="e" d="M46 58H94Q92 88 80 92H60Q48 88 46 58Z"/><path class="a" d="M48 66H92L90 74H50Z"/>',
      l: '<ellipse cx="36" cy="40" rx="28" ry="6"/><path d="M8 40Q10 74 26 78H46M11 50H47M13 60H46M28 78V84H46"/><path class="papier" d="M46 58Q48 88 60 92H80Q92 88 94 58"/><ellipse class="papierk" cx="70" cy="58" rx="24" ry="5"/><path d="M47 67H93M50 76H90M60 92V96H80V92"/><path class="hell" d="M16 54Q20 50 24 54T32 54T40 54M54 71Q58 67 62 71T70 71T78 71T86 71"/><path d="M24 24Q20 18 24 12T24 4M38 26Q34 20 38 14T38 6"/>'
    },
    perle: {
      f: '<path class="g" d="M8 50Q6 20 30 10Q50 2 70 10Q94 20 92 50Q50 34 8 50Z"/><path class="a" d="M6 56Q50 40 94 56Q92 84 50 92Q8 84 6 56Z"/><circle class="e" cx="50" cy="60" r="14"/>',
      l: '<path d="M8 50Q6 20 30 10Q50 2 70 10Q94 20 92 50Q50 34 8 50ZM6 56Q50 40 94 56Q92 84 50 92Q8 84 6 56ZM50 8V38M30 12 38 40M70 12 62 40M16 24 26 42M84 24 74 42"/><circle cx="50" cy="60" r="14"/><path d="M43 57Q44 51 50 50"/><path class="hell" d="M16 66Q30 80 50 83Q70 80 84 66"/><path class="rot" d="M80 4V10M77 7H83M16 6V12M13 9H19"/>'
    },
    linie: {
      f: '<path class="e" d="M8 18 80 10 88 80 16 88Z"/><path class="b" d="M58 64 88 28 95 34 65 70 56 74Z"/>',
      l: '<path d="M8 18 80 10 88 80 16 88Z"/><path d="M16 60Q20 34 28 34Q34 36 36 52Q42 26 50 26Q58 30 58 46Q62 38 68 38Q74 42 76 50"/><path class="papier" d="M58 64 88 28 95 34 65 70 56 74ZM85 32 92 38"/><path class="k" d="M56 74 58 69 61 71Z"/><path d="M22 72H44M24 78H38"/>'
    },
    klang: {
      f: '<path class="a" d="M30 8H70V78H30Z"/><path class="e" d="M35 16H65V66H35Z"/><path class="c" d="M0 84H100V96H0Z"/>',
      l: '<path d="M35 6H65Q70 6 70 11V73Q70 78 65 78H35Q30 78 30 73V11Q30 6 35 6ZM35 16H65V66H35ZM46 72H54"/><path class="rot" d="M40 38V44M45 32V50M50 24V58M55 32V50M60 38V44"/><path d="M22 28Q14 41 22 54M14 22Q2 41 14 60M78 28Q86 41 78 54M86 22Q98 41 86 60"/><path d="M2 88Q14 83 26 88T50 88T74 88T98 87M10 96H36M52 96H88"/>'
    },
    honig: {
      f: '<path class="c" d="M18 34H70V82Q70 90 62 90H26Q18 90 18 82Z"/><path class="b" d="M16 20H72V32H16Z"/><path class="e" d="M44 44 58 52V68L44 76 30 68V52Z"/><ellipse class="c" cx="84" cy="24" rx="9" ry="6.5"/>',
      l: '<path d="M18 32V82Q18 90 26 90H62Q70 90 70 82V32M16 20H72V32H16ZM44 44 58 52V68L44 76 30 68V52Z"/><path d="M44 52 51 56V64L44 68 37 64V56Z"/><ellipse cx="84" cy="24" rx="9" ry="6.5"/><path d="M82 18V30M87 18.5V29.5M82 17Q76 6 84 6Q89 8 85 17M86 17Q92 8 96 13Q97 18 89 19M74 34Q80 44 92 42"/><path d="M24 40V58"/>'
    },
    khanran: tuch('e', 'k'),
    krama: tuch('e', 'b'),
    kakao: {
      f: '<path class="b" d="M10 30Q18 8 48 10Q62 12 66 22Q40 20 30 44Q18 60 14 56Q6 44 10 30Z"/><path class="c" d="M28 62Q26 36 52 28Q84 22 92 48Q96 76 66 86Q34 92 28 62Z"/><path class="e" d="M38 60Q38 44 56 38Q78 34 82 50Q84 68 64 76Q42 80 38 60Z"/><g class="g"><ellipse cx="50" cy="56" rx="7" ry="6"/><ellipse cx="64" cy="50" rx="7" ry="6"/><ellipse cx="56" cy="68" rx="7" ry="6"/><ellipse cx="71" cy="61" rx="7" ry="6"/></g>',
      l: '<path d="M26 56Q18 60 14 56Q6 44 10 30Q18 8 48 10Q62 12 66 22M10 30 3 24M16 50Q16 26 46 14M28 62Q26 36 52 28Q84 22 92 48Q96 76 66 86Q34 92 28 62Z"/><path d="M38 60Q38 44 56 38Q78 34 82 50Q84 68 64 76Q42 80 38 60Z"/><ellipse cx="50" cy="56" rx="7" ry="6"/><ellipse cx="64" cy="50" rx="7" ry="6"/><ellipse cx="56" cy="68" rx="7" ry="6"/><ellipse cx="71" cy="61" rx="7" ry="6"/>'
    },
    keodua: {
      f: '<path class="b" d="M4 28Q4 68 38 68Q72 68 72 28Z"/><ellipse class="e" cx="38" cy="28" rx="34" ry="14"/><ellipse class="a" cx="38" cy="29" rx="23" ry="8"/><path class="d" d="M72 22Q74 4 94 4Q96 24 78 30Z"/><path class="c" d="M50 70H78V88H50Z"/><path class="g" d="M50 70 36 64V94L50 88ZM78 70 92 64V94L78 88Z"/>',
      l: '<path d="M4 28Q4 68 38 68Q72 68 72 28"/><ellipse cx="38" cy="28" rx="34" ry="14"/><ellipse cx="38" cy="29" rx="23" ry="8"/><path d="M11 48 16 50M20 58 24 60M56 56 60 54M30 52 34 53M44 60 48 59M72 22Q74 4 94 4Q96 24 78 30M75 26 88 11"/><path d="M50 70H78V88H50ZM50 70 36 64V94L50 88M78 70 92 64V94L78 88M40 72V86M45 73V85M83 73V85M88 72V86"/><path class="rot" d="M57 79H71"/><path class="hell" d="M28 31Q34 34 42 33"/>'
    },
    staebchen: {
      f: '<path class="b" d="M16 10 22 8 60 90 56 92ZM32 6 38 4 70 88 66 90Z"/><path class="c" d="M78 8Q92 10 92 26Q92 40 82 42L80 92H74L74 42Q64 40 64 26Q64 10 78 8Z"/>',
      l: '<path d="M16 10 22 8 60 90 56 92ZM32 6 38 4 70 88 66 90ZM19 17 25 15M22 24 28 22M34 13 41 11M37 20 43 18"/><path d="M78 8Q92 10 92 26Q92 40 82 42L80 92H74L74 42Q64 40 64 26Q64 10 78 8Z"/><path d="M72 18Q68 24 72 32M84 50V54M78 58V66M78 74V80M82 18V24M80 30V34"/><path d="M10 96H92"/>'
    },
    korb: {
      f: '<path class="c" d="M12 42H88L80 90H20Z"/><path class="b" d="M8 34H92V44H8Z"/><path class="g" d="M60 20Q66 8 74 16Q86 12 82 24Q88 34 76 32Q66 36 66 26Z"/>',
      l: '<path d="M8 34H92V44H8ZM12 44 20 90H80L88 44M26 34Q28 6 50 6Q60 6 66 14M30 34Q34 12 50 12Q56 12 60 17"/><path d="M15 56H85M17 67H83M18 78H82M28 44V56M44 44V56M60 44V56M76 44V56M36 56V67M52 56V67M68 56V67M22 56V67M30 67V78M46 67V78M60 67V78M74 67V78M38 78V90M54 78V90M68 78V90"/><path class="papier" d="M60 20Q66 8 74 16Q86 12 82 24Q88 34 76 32Q66 36 66 26Q58 26 60 20ZM73 24H75"/>'
    },
    marken: {
      f: '<path class="e" d="M10 14H66V82H10Z"/><path class="a" d="M17 21H59V66H17Z"/><circle class="b" cx="48" cy="33" r="7"/><path class="c" d="M22 56H54L48 62H28Z"/>',
      l: '<path stroke-dasharray="3.5 4.5" d="M10 14H66V82H10Z"/><path d="M17 21H59V66H17Z"/><circle cx="48" cy="33" r="7"/><path class="papier" d="M22 56H54L48 62H28Z"/><path class="hell" d="M36 56V30Q26 40 25 52H36"/><path d="M18 75H34M44 75H58"/><circle cx="72" cy="66" r="22"/><circle cx="72" cy="66" r="15"/><path d="M50 56Q60 52 72 56T96 56M50 66Q60 62 72 66T96 66M50 76Q60 72 72 76T96 76"/>'
    },
    tafel: {
      f: '<path class="b" d="M22 44H78V94H22Z"/><path class="c" d="M22 58H78V80H22Z"/><path class="k" d="M26 8H74V44H26Z"/><path class="e" d="M18 44 26 36 34 44 42 36 50 44 58 36 66 44 74 36 82 44V50H18Z"/>',
      l: '<path d="M26 40V8H74V40M22 50V94H78V50M22 58H78M22 80H78"/><path class="hell" d="M42 10V36M58 10V36M28 24H72"/><path class="papier" d="M18 44 26 36 34 44 42 36 50 44 58 36 66 44 74 36 82 44V50H18Z"/><path d="M34 69Q42 62 50 69T66 69M40 88H60"/>'
    },
    lack: {
      f: '<ellipse class="b" cx="50" cy="62" rx="44" ry="26"/><ellipse class="k" cx="50" cy="46" rx="44" ry="26"/><g class="e"><path d="M50 30 56 42 48 50 42 40Z"/><path d="M36 36 41 42 46 52 34 50Z"/><path d="M64 36 58 43 52 52 66 50Z"/><path d="M22 46 34 50 46 56 28 56Z"/><path d="M78 46 66 51 54 56 72 56Z"/></g>',
      l: '<ellipse cx="50" cy="46" rx="44" ry="26"/><path d="M6 46V62Q10 88 50 88Q90 88 94 62V46"/><path class="hell" d="M30 62Q50 68 70 62M14 40Q22 28 38 24"/><path d="M12 74H16M86 74H90"/>'
    },
    aodai: {
      f: '<path class="b" d="M38 14H62L70 44 66 54 74 92H56L50 56 44 92H26L34 54 30 44Z"/><path class="e" d="M44 64 40 96H60L56 64 50 56Z"/><path class="b" d="M38 14 22 24 10 56 18 60 32 36ZM62 14 78 24 90 56 82 60 68 36Z"/><path class="c" d="M42 6H58V14H42Z"/>',
      l: '<path d="M42 6H58V14H42ZM38 14H62M38 14 22 24 10 56 18 60 31 38M62 14 78 24 90 56 82 60 69 38M32 36Q36 46 34 54L26 92H44L50 56 56 92H74L66 54Q64 46 68 36M44 92V97H56V92M50 56V97"/><path d="M50 14Q56 22 66 26"/><path class="hell" d="M38 70Q42 64 38 60Q34 66 38 70ZM38 70V82M62 70Q66 64 62 60Q58 66 62 70ZM62 70V82"/>'
    },
    buch: {
      f: '<path class="e" d="M6 22Q28 12 50 22Q72 12 94 22V82Q72 72 50 82Q28 72 6 82Z"/><path class="d" d="M12 62Q28 48 44 64V72Q28 66 12 72Z"/><circle class="b" cx="32" cy="34" r="7"/><path class="c" d="M58 42Q62 34 70 38L80 36Q88 40 84 50V60H78V52H66V60H60Z"/>',
      l: '<path d="M6 22Q28 12 50 22Q72 12 94 22V82Q72 72 50 82Q28 72 6 82ZM50 22V82M2 28V90Q28 80 50 90Q72 80 98 90V28"/><circle cx="32" cy="34" r="7"/><path d="M12 62Q28 48 44 64M58 42Q62 34 70 38L80 36Q88 40 84 50V60H78V52H66V60H60ZM58 42 54 34M62 38 64 30M58 68H86"/><circle class="k" cx="62" cy="43" r="1.4"/>'
    },
    sand: {
      f: '<path class="b" d="M24 24H76L70 64Q66 72 50 72Q34 72 30 64Z"/><path class="c" d="M26 40Q40 30 52 42T75 36L72 54Q58 46 46 56T28 54Z"/><path class="e" d="M28 56Q38 48 50 58T71 56L69 66Q58 60 50 66T31 66Z"/><circle class="c" cx="62" cy="26" r="6"/><path class="a" d="M44 72H56V84H70V92H30V84H44Z"/>',
      l: '<path d="M22 8H78L70 64Q66 72 50 72Q34 72 30 64ZM24 22H76M26 40Q40 30 52 42T75 36M28 54Q38 48 50 58T71 56M46 72V84H30V92H70V84H54V72"/><path d="M34 26 38 30M44 30 47 33M36 62 40 64M58 64 62 62M56 46 60 48"/><path class="hell" d="M32 34Q34 30 38 30"/>'
    },
    nuocmam: {
      f: '<path class="b" d="M40 18H60V32Q74 40 74 54V88Q74 94 68 94H32Q26 94 26 88V54Q26 40 40 32Z"/><path class="c" d="M38 6H62V18H38Z"/><path class="e" d="M26 54H74V80H26Z"/><path class="a" d="M34 67Q44 58 56 66L64 60V74L56 68Q44 76 34 67Z"/>',
      l: '<path d="M38 6H62V18H38ZM40 18V32Q26 40 26 54V88Q26 94 32 94H68Q74 94 74 88V54Q74 40 60 32V18M26 54H74V80H26ZM34 67Q44 58 56 66L64 60V74L56 68Q44 76 34 67Z"/><circle class="papierk" cx="41" cy="65.5" r="1.6"/><path class="hell" d="M34 48Q36 42 42 39"/><path d="M88 40Q82 50 88 54Q94 50 88 40ZM12 60Q6 70 12 74Q18 70 12 60Z"/>'
    },
    cham: {
      f: '<path class="b" d="M14 8H86V82H14Z"/><path class="c" d="M50 14 72 45 50 76 28 45Z"/><path class="a" d="M50 28 62 45 50 62 38 45Z"/><path class="k" d="M14 12 30 8H14ZM86 12 70 8H86Z"/><path class="c" d="M14 24 24 45 14 66ZM86 24 76 45 86 66Z"/>',
      l: '<path d="M14 8H86V82H14ZM50 14 72 45 50 76 28 45ZM50 28 62 45 50 62 38 45ZM14 24 24 45 14 66M86 24 76 45 86 66"/><path class="hell" d="M50 38 55 45 50 52 45 45ZM22 14H34M22 76H34M66 14H78M66 76H78"/><path d="' + fransen(14, 82, 72, 13, 12) + '"/>'
    },
    pfeffer: {
      f: '<path class="d" d="M56 8Q92 10 92 44Q62 48 54 24Z"/><path class="d" d="M44 10Q12 8 6 36Q34 44 46 26Z"/><g class="b"><circle cx="44" cy="40" r="6.5"/><circle cx="57" cy="44" r="6.5"/><circle cx="46" cy="53" r="6.5"/><circle cx="58" cy="58" r="6.5"/></g><g class="k"><circle cx="48" cy="67" r="6"/><circle cx="58" cy="72" r="6"/><circle cx="50" cy="80" r="5.5"/></g><g class="k"><circle cx="20" cy="86" r="5"/><circle cx="32" cy="92" r="5"/><circle cx="78" cy="88" r="5"/></g><circle class="e" cx="88" cy="78" r="5"/>',
      l: '<path d="M56 8Q92 10 92 44Q62 48 54 24ZM44 10Q12 8 6 36Q34 44 46 26ZM50 2Q48 20 52 34M58 12Q74 20 86 40M42 14Q26 18 12 34"/><circle cx="44" cy="40" r="6.5"/><circle cx="57" cy="44" r="6.5"/><circle cx="46" cy="53" r="6.5"/><circle cx="58" cy="58" r="6.5"/><circle cx="88" cy="78" r="5"/><path class="hell" d="M46 65 48 63M56 70 58 68M19 84 21 83"/>'
    },
    schatten: {
      f: '<path class="c" d="M50 4Q88 18 86 52Q82 78 50 84Q18 78 14 52Q12 18 50 4Z"/><path class="k" d="M46 26 50 14 54 26Q62 28 60 36L66 38 60 42Q58 46 53 46L56 50 68 46 74 34 78 36 73 51 59 58 60 64 70 70 66 78 60 76 63 71 50 66 40 72 40 79 33 78 33 69 43 60 43 52Q34 54 31 46Q29 38 23 42Q27 32 34 38Q36 47 43 45Q38 40 40 32Q42 27 46 26Z"/>',
      l: '<path d="M50 4Q88 18 86 52Q82 78 50 84Q18 78 14 52Q12 18 50 4ZM36 81V98M64 81V98"/><path class="hell" d="M45 28H55M47 52 53 57"/><circle class="papierk" cx="54" cy="35" r="1.7" stroke="none"/><path stroke-dasharray="0.1 6.5" stroke-width="3" d="M50 10Q81 22 80 51Q76 73 50 78Q24 73 20 51Q19 22 50 10Z"/>'
    },
    koenig: {
      f: '<path class="c" d="M26 44Q24 18 50 16Q76 18 74 44V60Q70 82 50 84Q30 82 26 60Z"/><path class="b" d="M26 42Q24 18 50 16Q76 18 74 42Q62 30 50 32Q38 30 26 42Z"/><circle class="b" cx="50" cy="12" r="9"/><path class="a" d="M34 84H66V96H34Z"/>',
      l: '<circle cx="50" cy="12" r="9"/><path d="M26 44Q24 18 50 16Q76 18 74 44V60Q70 82 50 84Q30 82 26 60ZM26 42Q38 30 50 32Q62 30 74 42M26 48 19 46V66L26 68M74 48 81 46V66L74 68M34 84H66V96H34Z"/><path d="M33 50Q40 54 46 50M54 50Q60 54 67 50M32 43Q40 38 46 44M54 44Q60 38 68 43M48 46 46 61Q50 64 54 61L52 46M38 70Q44 67 50 70Q56 67 62 70Q50 78 38 70Z"/><path class="hell" d="M34 28Q42 22 50 23M44 10Q46 6 50 6"/>'
    },
    sombai: {
      f: '<path class="a" d="M42 22H58V34Q72 40 72 54V88Q72 94 66 94H34Q28 94 28 88V54Q28 40 42 34Z"/><path class="c" d="M42 8H58V22H42Z"/><path class="b" d="M50 60Q42 46 50 44Q58 46 50 60ZM50 60Q36 54 35 62Q38 70 50 60ZM50 60Q64 54 65 62Q62 70 50 60ZM50 60Q40 72 46 76Q52 74 50 60ZM50 60Q60 72 54 76Q48 74 50 60Z"/><path class="d" d="M49 74H51V90H49ZM51 84Q60 76 64 82Q60 90 51 88Z"/>',
      l: '<path d="M42 8H58V22H42ZM42 22V34Q28 40 28 54V88Q28 94 34 94H66Q72 94 72 88V54Q72 40 58 34V22"/><path class="hell" d="M50 60Q42 46 50 44Q58 46 50 60ZM50 60Q36 54 35 62Q38 70 50 60ZM50 60Q64 54 65 62Q62 70 50 60ZM50 60Q40 72 46 76Q52 74 50 60ZM50 60Q60 72 54 76Q48 74 50 60ZM50 76V90M51 86Q60 76 64 82"/><circle class="k" cx="50" cy="60" r="2"/><path d="M86 66V86M80 92H92M78 52H94Q94 66 86 66Q78 66 78 52Z"/>'
    },
    pass: {
      f: '<path class="c" d="M6 18H94V82H6Z"/><path class="e" d="M12 26H44V66H12Z"/><circle class="g" cx="28" cy="42" r="9"/><path class="b" d="M14 66Q14 53 28 53Q42 53 42 66Z"/><path class="a" d="M52 58H88V66H52Z"/><path class="b" d="M70 28Q75 36 75 46V58H65V46Q65 36 70 28ZM57 40Q60 45 60 50V58H54V50Q54 45 57 40ZM83 40Q86 45 86 50V58H80V50Q80 45 83 40Z"/>',
      l: '<path d="M6 18H94V82H6ZM12 26H44V66H12ZM52 58H88V66H52Z"/><circle cx="28" cy="42" r="9"/><path d="M14 66Q14 53 28 53Q42 53 42 66M19 39Q22 31 28 32Q35 32 37 39"/><circle class="k" cx="25" cy="42" r="1.3"/><circle class="k" cx="31" cy="42" r="1.3"/><path d="M25 46Q28 49 31 46M70 28Q75 36 75 46V58M70 28Q65 36 65 46V58M57 40Q60 45 60 50V58M57 40Q54 45 54 50V58M83 40Q86 45 86 50V58M83 40Q80 45 80 50V58"/><path class="rot" d="M12 74H50"/><circle cx="84" cy="74" r="3.5"/>'
    },
    naga: {
      f: '<path class="a" d="M18 6H82V84H18Z"/><path class="b" d="M18 6H82V16H18ZM18 72H82V84H18Z"/><path class="c" d="M30 60Q24 46 38 42Q52 40 50 32Q46 26 38 30L34 24Q48 16 58 26Q64 40 46 48Q38 52 44 58Q54 62 66 54L72 60Q52 74 30 60Z"/>',
      l: '<path d="M18 6H82V84H18ZM18 16H82M18 72H82"/><path d="M30 60Q24 46 38 42Q52 40 50 32Q46 26 38 30L30 32 34 24Q48 16 58 26Q64 40 46 48Q38 52 44 58Q54 62 66 54L72 60Q52 74 30 60ZM46 22 48 17 52 22 56 18 57 25 63 24 60 31 66 33 60 36"/><circle class="k" cx="43" cy="26" r="1.7"/><path class="hell" d="M22 11 27 8 32 14 37 8 42 14 47 8 52 14 57 8 62 14 67 8 72 14 78 9M22 78 27 75 32 81 37 75 42 81 47 75 52 81 57 75 62 81 67 75 72 81 78 76"/><path d="' + fransen(18, 84, 64, 12, 12) + '"/>'
    },
    stern: {
      f: '<path class="c" d="M50 12 60 38 88 38 66 55 74 82 50 66 26 82 34 55 12 38 40 38Z"/><path class="b" d="M50 12 50 52 40 38ZM88 38 50 52 60 38ZM74 82 50 52 66 55ZM26 82 50 52 50 66ZM12 38 50 52 34 55Z"/>',
      l: '<path d="M50 2V12M50 12 60 38 88 38 66 55 74 82 50 66 26 82 34 55 12 38 40 38ZM50 12V66M88 38 34 55M74 82 40 38M26 82 60 38M12 38 66 55"/><path class="rot" d="M50 66V96M45 96V88M55 96V88"/><path d="M6 14 12 18M94 14 88 18M2 62 9 61M98 62 91 61"/>'
    },
    loeffel: {
      f: '<path class="a" d="M30 6Q46 8 46 26Q46 38 35 42V92H25V42Q14 38 14 26Q14 8 30 6Z"/><path class="e" d="M54 56Q62 46 72 50Q76 34 92 32Q90 48 84 56Q96 60 92 66Q84 76 70 74L60 82 62 70Q54 66 54 56Z"/>',
      l: '<path d="M30 6Q46 8 46 26Q46 38 35 42V92H25V42Q14 38 14 26Q14 8 30 6Z"/><path class="hell" d="M22 24Q22 14 30 13M30 48V56M30 62V66"/><path d="M48 60 54 56Q62 46 72 50Q76 34 92 32Q90 48 84 56Q96 60 92 66Q84 76 70 74L60 82 62 70Q54 66 54 56M72 50Q78 56 84 56"/><circle class="k" cx="60" cy="57" r="1.7"/><path class="rot" d="M48 60Q44 66 50 70M50 70 54 69M49 74 53 75"/><path d="M14 97H46"/>'
    },
    geschichten: {
      f: '<path class="a" d="M8 8H92V92H8Z"/><path class="e" d="M18 18H82V82H18Z"/><path class="b" d="M24 40 36 28 48 40V54H24Z"/><path class="d" d="M18 70Q34 60 50 68T82 64V82H18Z"/><circle class="c" cx="68" cy="30" r="7"/><path class="b" d="M60 48H70L73 62H57Z"/><circle class="k" cx="65" cy="43" r="5"/>',
      l: '<path d="M8 8H92V92H8ZM18 18H82V82H18Z"/><path class="hell" d="M10 16 14 11 18 16 22 11 26 16 30 11 34 16 38 11 42 16 46 11 50 16 54 11 58 16 62 11 66 16 70 11 74 16 78 11 82 16 86 11 90 16M10 90 14 85 18 90 22 85 26 90 30 85 34 90 38 85 42 90 46 85 50 90 54 85 58 90 62 85 66 90 70 85 74 90 78 85 82 90 86 85 90 90"/><path d="M24 40 36 28 48 40V54H24ZM32 54V44H40V54M18 70Q34 60 50 68T82 64M60 48H70L73 62H57ZM60 50 54 56M70 50 76 56"/><circle cx="68" cy="30" r="7"/><path class="hell" d="M26 76V70M34 76V69M42 76V71M62 78V72M72 76V70"/>'
    },
    algen: {
      f: '<circle class="c" cx="50" cy="52" r="44"/><path class="d" d="M22 30 60 22 66 58 28 66Z"/><path class="d" d="M42 44 80 40 80 76 44 80Z"/><g class="b"><circle cx="54" cy="54" r="4"/><circle cx="68" cy="66" r="4"/><circle cx="34" cy="40" r="4"/></g>',
      l: '<circle cx="50" cy="52" r="44"/><circle cx="50" cy="52" r="39"/><path d="M22 30 60 22 63 40M42 62 28 66 22 30M42 44 80 40 80 76 44 80Z"/><circle cx="54" cy="54" r="4"/><circle cx="68" cy="66" r="4"/><circle cx="34" cy="40" r="4"/><path class="hell" d="M50 70 52 69M62 50 64 49M72 54 74 54M58 72 60 73M30 52 32 52M44 32 46 31M54 30 55 32M36 58 37 57M72 46 73 45M50 62 51 63"/>'
    },
    kaffee: {
      f: '<path class="d" d="M40 34Q18 34 8 12Q34 6 46 28ZM56 32Q66 8 94 16Q84 38 60 38Z"/><circle class="b" cx="38" cy="48" r="10"/><circle class="b" cx="57" cy="46" r="10"/><circle class="c" cx="47" cy="62" r="10"/><path class="k" d="M62 78Q62 66 76 64Q90 66 90 78Q90 92 76 92Q62 90 62 78Z"/>',
      l: '<path d="M4 4Q40 14 50 40M40 34Q18 34 8 12Q34 6 46 28M56 32Q66 8 94 16Q84 38 60 38M18 16Q32 22 42 32M86 20Q70 24 58 36M50 40 64 30"/><circle cx="38" cy="48" r="10"/><circle cx="57" cy="46" r="10"/><circle class="papier" cx="47" cy="62" r="10"/><path d="M36 46H40M55 44H59M45 60H49"/><path class="hell" d="M66 70Q76 74 76 79Q77 86 86 88"/><path d="M8 94H56"/>'
    }
  };
  const MODUL = (window.REISE_MODULE || {}).test || {};
  const motiv = id => BILDER[id] || (MODUL.MOTIVE || {})[id];
  const holz = id => {
    const m = motiv(id);
    return m ? '<svg class="holz" viewBox="-2 -2 106 104" aria-hidden="true"><g class="motiv"><g class="f" transform="translate(1.8 1.6)">' + m.f + '</g><g class="l">' + m.l + '</g></g></svg>' : '';
  };

  window.REISE_MITBRINGSEL = { dinge: DINGE, sammlungen: SAMMLUNGEN, zoll: ZOLL, nicht: NICHT, ding, bilder: BILDER };

  if (!window.REISE_MODULE) return;
  const { Basis, ORTE, store, esc } = window.REISE_MODULE.intern;
  const ORT = id => ORTE.find(o => o.id === id) || ORTE[0];

  /* ---------- Wunschliste ----------
   * { dinge: { 'hanoi-stempel': { da: false, wem: '' } }, eigene: [{ id, text, da, wem }] }
   */
  const lies = () => {
    const l = store.get('mitbringsel', {}) || {};
    return { dinge: l.dinge || {}, eigene: Array.isArray(l.eigene) ? l.eigene : [] };
  };
  const sichere = l => { store.set('mitbringsel', l); dispatchEvent(new Event('reise:mitbringsel')); };
  const wuensche = () => {
    const l = lies();
    return ALLE.filter(d => l.dinge[d.id]).map(d => ({ ...d, ...l.dinge[d.id] })).concat(l.eigene.map(e => ({ ...e, name: e.text, eigen: true })));
  };
  const schalte = id => { const l = lies(); if (l.dinge[id]) delete l.dinge[id]; else l.dinge[id] = { da: false, wem: '' }; sichere(l); };
  const aendere = (id, neu) => {
    const l = lies(), e = l.dinge[id] || l.eigene.find(x => x.id === id);
    if (e) { Object.assign(e, neu); sichere(l); }
  };
  const weg = id => { const l = lies(); delete l.dinge[id]; l.eigene = l.eigene.filter(e => e.id !== id); sichere(l); };
  const nochOffen = ort => wuensche().filter(d => d.ort === ort && !d.da);
  Object.assign(window.REISE_MITBRINGSEL, { wuensche, offen: nochOffen });

  const aufzaehlen = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
  const strich = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const HERZ = strich('M12 20.5C9 17.7 3 14 3 8.6A4.9 4.9 0 0 1 12 6A4.9 4.9 0 0 1 21 8.6C21 14 15 17.7 12 20.5Z');
  const HAKEN = strich('M5 12.5 9.5 17 19 7.5');
  const PFEIL = strich('M9 5 16 12 9 19');
  const ORTSNADEL = strich('M19 10C19 15 12 21.5 12 21.5S5 15 5 10A7 7 0 1 1 19 10ZM14.5 10A2.5 2.5 0 1 1 9.5 10A2.5 2.5 0 1 1 14.5 10Z');
  const aussen = (url, text, klasse, zeichen = '') => '<a class="' + klasse + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + zeichen + esc(text) + '</a>';
  const inMaps = d => d.karte ? aussen('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(d.karte), 'In Maps suchen', 'maps', ORTSNADEL) : '';

  const GETEILT = `
    select,input{font:inherit;color:var(--kohle);background:#fff;border:1.5px solid #cfc8b9;border-radius:6px;min-height:48px;padding:8px 14px;width:100%}
    select{appearance:none;font-weight:600;padding-right:40px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='none' stroke='%23103f40' stroke-width='2' d='m4 7 6 6 6-6'/%3E%3C/svg%3E") right 12px center/18px no-repeat}
    select:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid var(--gelb);outline-offset:3px}
    a{color:var(--petrol)}
    .blass .f{display:none}.blass .l{stroke:#8b8177}.blass .k{fill:#8b8177}.blass .rot,.blass .hell{stroke:#8b8177}.blass .papierk{fill:none}
  `;

  class Mitbringsel extends Basis {
    static observedAttributes = ['ort', 'ding', 'ansicht'];
    static stil = GETEILT + `
      .buehne{max-width:720px;margin:0 auto;padding-bottom:8px}
      .leiste{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin-bottom:16px}
      .liste{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:8px 14px;border-radius:6px;border:1.5px solid var(--petrol);color:var(--petrol);font-weight:600;white-space:nowrap}
      .zurueck{display:block}
      .liste svg{width:20px;height:20px}.liste.voller svg{fill:var(--rot);color:var(--rot)}
      .herz{flex:none;width:48px;height:48px;display:grid;place-items:center;border-radius:50%;color:var(--petrol)}
      .herz svg{width:25px;height:25px}.herz[aria-pressed=true]{color:var(--rot)}.herz[aria-pressed=true] svg{fill:currentColor}
      .tipp{display:grid;grid-template-columns:200px 1fr;gap:6px 26px;align-items:center;padding:24px;border-radius:14px}
      .tipp .holz{width:100%}
      .tipp h3{font-size:30px;margin:4px 0 10px}
      .vor{font-weight:600;color:#8a3018}
      .tipp .merk{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:14px;padding:8px 18px;border-radius:6px;background:var(--petrol);color:#fff;font-weight:600}
      .tipp .merk svg{width:21px;height:21px}.tipp .merk[aria-pressed=true] svg{fill:currentColor}
      .tipp details{grid-column:1/-1}
      .zeile{font-size:15.5px;color:#5d544c;margin-top:8px}
      summary{list-style:none;cursor:pointer}summary::-webkit-details-marker{display:none}
      .mehr>summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;margin-top:10px;font-weight:600;color:var(--petrol);border-top:1px solid rgba(36,31,27,.2)}
      .pf{display:block;width:20px;height:20px;flex:none;color:var(--petrol);transition:transform .18s}.pf svg{display:block;transform:rotate(90deg)}
      details[open]>summary .pf{transform:rotate(180deg)}
      .dinge{margin-top:10px}
      .dinge>li{position:relative;border-bottom:1px solid var(--linie)}
      .dinge summary{display:grid;grid-template-columns:84px 1fr;gap:18px;align-items:center;padding:16px 56px 16px 0}
      .dinge h4{font-size:21px}
      .dinge .holz{width:84px}
      .dinge .herz{position:absolute;right:-6px;top:34px}
      .dinge summary p{font-size:15.5px;color:var(--leise);margin-top:5px}
      .innen{padding:0 0 22px 102px}
      dl{margin:14px 0 0}dt{font-weight:600;color:var(--petrol);margin-top:12px}dd{margin:2px 0 0}
      .wege{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;margin-top:14px}
      .maps{display:inline-flex;align-items:center;gap:7px;min-height:44px;font-weight:600;text-decoration:none;padding:8px 15px 8px 11px;border-radius:6px;background:#e1ebe2}.maps svg{width:20px;height:20px}
      .beleg{font-size:15px;min-height:44px;display:inline-flex;align-items:center;text-underline-offset:3px}
      .nicht{margin-top:20px;padding:16px 18px;border-radius:10px;background:#f6e6dc}
      .nicht b{display:block;color:#8a3018;margin-bottom:3px}
      .abschnitt{margin-top:38px}
      .abschnitt>p{margin-top:8px;color:#4d453e}
      .satz{padding:20px 0;border-bottom:1px solid var(--linie)}
      .trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0 4px}
      .trio button{display:block;text-align:center;font-size:15px;line-height:1.3;font-weight:600;color:var(--petrol)}
      .trio .holz{width:min(100%,96px);margin:0 auto 8px}
      .zoll{margin-top:34px;border-radius:12px;background:#e4ece4;padding:4px 20px}
      .zoll>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;font:400 21px/1.2 var(--titel);color:var(--petrol)}
      .zoll h4{margin:8px 0 6px}.zoll ul+h4{margin-top:18px}
      .zoll li{position:relative;padding:5px 0 5px 26px}.zoll li svg{position:absolute;left:0;top:9px;width:18px;height:18px;color:var(--petrol)}.zoll .nein svg{color:var(--rot)}
      .zoll .fuss{margin:14px 0 18px;font-size:15px;color:#4d5a52}.zoll .beleg{display:flex}
      .wunsch{display:grid;grid-template-columns:64px 1fr auto;gap:4px 16px;align-items:center;padding:14px 0;border-bottom:1px solid var(--linie)}
      .wunsch .holz{width:64px}.wunsch h4{font-size:19px}.wunsch p{font-size:15px;color:var(--leise)}
      .wunsch .da{width:48px;height:48px;display:grid;place-items:center;border-radius:50%;border:1.5px solid var(--petrol);color:transparent}
      .wunsch .da svg{width:24px;height:24px}.wunsch .da[aria-pressed=true]{background:var(--petrol);color:#fff}
      .wunsch .unter{grid-column:2/-1;display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}
      .wunsch input{min-height:44px;font-size:16px;border-color:transparent;border-bottom-color:#cfc8b9;border-radius:0;padding:6px 0;background:none}
      .wunsch .text{font-weight:400;font-size:15px;color:var(--leise)}
      .eigenes{display:grid;grid-template-columns:1fr auto;gap:10px;margin-top:18px}.eigenes button{width:auto;min-height:48px}
      .nix{padding:26px 22px;border-radius:14px;background:#f1dba6}.nix p{margin:8px 0 16px}
      @media(max-width:560px){
        .tipp{grid-template-columns:1fr;padding:18px 18px 8px}.tipp .holz{width:150px;margin:0 auto 8px}
        .tipp h3{font-size:27px}
        .tipp .merk{width:100%;justify-content:center}
        .dinge summary{grid-template-columns:72px 1fr;gap:14px;padding-right:48px}.dinge .holz{width:72px}.dinge h4{font-size:19.5px}
        .innen{padding-left:0}
        .liste .lang{display:none}
        .wunsch{grid-template-columns:54px 1fr auto;gap:4px 14px}.wunsch .holz{width:54px}
      }
    `;

    get ort() { const o = this.getAttribute('ort'); return DINGE[o] ? o : 'hanoi'; }
    attributeChangedCallback() { if (this.isConnected) this.zeige(); }

    zeige() { if (this.getAttribute('ansicht') === 'liste') this.zeigeListe(); else this.zeigeOrt(); }

    leiste() {
      const n = wuensche().filter(d => !d.da).length;
      return '<button class="liste' + (n ? ' voller' : '') + '" data-liste>' + HERZ + '<span><span class="lang">Eure </span>Liste' + (n ? ' · ' + n : '') + '</span></button>';
    }

    genau(d) {
      return '<dl><dt>Daran erkennt ihr ein gutes Stück</dt><dd>' + esc(d.achte) + '</dd><dt>Wo</dt><dd>' + esc(d.wo) + '</dd><dt>Nach Hause</dt><dd>' + esc(d.heim) + '</dd></dl>' +
        (d.karte || d.quelle ? '<div class="wege">' + inMaps(d) + (d.quelle ? aussen(d.quelle[1], d.quelle[0], 'beleg') : '') + '</div>' : '');
    }
    eckdaten(d) { return [d.art, d.zeit, d.preis].filter(Boolean).map(esc).join(' · '); }
    herz(d, l) { return '<button class="herz" data-h="' + d.id + '" aria-pressed="' + !!l.dinge[d.id] + '" aria-label="' + esc(d.name) + ' auf die Liste">' + HERZ + '</button>'; }

    zeigeOrt() {
      const ort = this.ort, l = lies(), liste = DINGE[ort], auf = this.getAttribute('ding');
      const [t, ...rest] = liste, drauf = !!l.dinge[t.id];
      this.male('<div class="leiste"><select aria-label="Ort wählen">' + ORTE.map(o => '<option value="' + o.id + '"' + (o.id === ort ? ' selected' : '') + '>' + esc(o.name) + '</option>').join('') + '</select>' + this.leiste() + '</div>' +
        '<article class="tipp" data-d="' + t.id + '" style="background:' + GRUND[ort] + '">' + holz(t.bild) + '<div><p class="vor">Wenn ihr nur eines mitnehmt</p><h3>' + esc(t.titel) + '</h3><p>' + esc(t.text) + '</p><p class="zeile">' + this.eckdaten(t) + '</p>' +
        '<button class="merk" data-h="' + t.id + '" aria-pressed="' + drauf + '">' + HERZ + '<span>' + (drauf ? 'Steht auf eurer Liste' : 'Auf die Liste') + '</span></button></div>' +
        '<details class="mehr"' + (auf === t.id ? ' open' : '') + '><summary>Wo und worauf achten<span class="pf">' + PFEIL + '</span></summary>' + this.genau(t) + '</details></article>' +
        '<ul class="dinge">' + rest.map(d => '<li data-d="' + d.id + '"><details' + (auf === d.id ? ' open' : '') + '><summary>' + holz(d.bild) + '<span><h4>' + esc(d.titel) + '</h4><p>' + this.eckdaten(d) + '</p></span></summary><div class="innen"><p>' + esc(d.text) + '</p>' + this.genau(d) + '</div></details>' + this.herz(d, l) + '</li>').join('') + '</ul><p class="zeile">Preise und Zeiten sind grobe Angaben. Vor einem Extraweg kurz prüfen, ob offen ist.</p>' +
        (NICHT[ort] ? '<p class="nicht"><b>Bleibt besser hier</b>' + esc(NICHT[ort]) + '</p>' : '') +
        this.sammlungen(l) + this.zoll());
      this.$('select').addEventListener('change', e => { this.removeAttribute('ding'); this.setAttribute('ort', e.target.value); });
      this.verdrahte();
      if (auf) { const li = this.$('[data-d="' + auf + '"]'); if (li) requestAnimationFrame(() => li.scrollIntoView({ block: 'center' })); }
    }

    sammlungen(l) {
      return '<section class="abschnitt"><h3>Aus jedem Land ein Stück</h3><p>Drei Dinge, die zusammengehören. So wird aus Souvenirs eine Sammlung.</p>' +
        SAMMLUNGEN.map(s => {
          const alle = s.dinge.every(id => l.dinge[id]);
          return '<div class="satz"><h4>' + esc(s.titel) + '</h4><div class="trio">' + s.dinge.map(id => { const d = ding(id); return '<button data-zu-ding="' + id + '">' + holz(d.bild) + esc(d.name) + '</button>'; }).join('') + '</div><p>' + esc(s.text) + '</p>' +
            '<button class="text" data-satz="' + s.id + '"' + (alle ? ' disabled' : '') + '>' + (alle ? 'Alle drei stehen auf eurer Liste' : 'Alle drei auf die Liste') + '</button></div>';
        }).join('') + '</section>';
    }

    zoll() {
      const punkte = (a, z) => a.map(t => '<li>' + z + esc(t) + '</li>').join('');
      return '<details class="zoll"><summary>Was darf mit nach Hause?<span class="pf">' + PFEIL + '</span></summary><h4>Geht gut</h4><ul>' + punkte(ZOLL.ja, HAKEN) + '</ul><h4>Lieber nicht</h4><ul class="nein">' + punkte(ZOLL.nein, strich('M6 6 18 18M18 6 6 18')) + '</ul><p class="fuss">' + esc(ZOLL.tipp) + '<br>' + esc(ZOLL.stand) + '. Im Zweifel beim Zoll nachfragen.</p>' +
        ZOLL.quellen.map(([t, u]) => aussen(u, t, 'beleg')).join('') + '<p></p></details>';
    }

    verdrahte() {
      this.beiKlick('[data-liste]', () => { this.setAttribute('ansicht', 'liste'); this.nachOben(); });
      this.beiKlick('[data-h]', el => {
        schalte(el.dataset.h);
        const an = !!lies().dinge[el.dataset.h];
        el.setAttribute('aria-pressed', an);
        const s = el.querySelector('span');
        if (s) s.textContent = an ? 'Steht auf eurer Liste' : 'Auf die Liste';
        this.frisch();
      });
      this.beiKlick('[data-satz]', el => {
        const l = lies();
        SAMMLUNGEN.find(s => s.id === el.dataset.satz).dinge.forEach(id => { if (!l.dinge[id]) l.dinge[id] = { da: false, wem: '' }; });
        sichere(l);
        el.disabled = true;
        el.textContent = 'Alle drei stehen auf eurer Liste';
        this.$$('[data-h]').forEach(h => { h.setAttribute('aria-pressed', !!l.dinge[h.dataset.h]); const s = h.querySelector('span'); if (s && l.dinge[h.dataset.h]) s.textContent = 'Steht auf eurer Liste'; });
        this.frisch();
      });
      this.beiKlick('[data-zu-ding]', el => this.springe(el.dataset.zuDing));
    }
    frisch() { const b = this.$('[data-liste]'); if (b) { const neu = document.createElement('div'); neu.innerHTML = this.leiste(); b.className = neu.firstChild.className; b.innerHTML = neu.firstChild.innerHTML; } }
    springe(id) {
      const d = ding(id);
      this.setAttribute('ding', id);
      this.removeAttribute('ansicht');
      if (this.ort !== d.ort) this.setAttribute('ort', d.ort); else this.zeige();
    }

    /* ---- Wunschliste ---- */

    zeigeListe() {
      const alle = wuensche(), offen = alle.filter(d => !d.da), da = alle.filter(d => d.da);
      const zeile = d => '<li class="wunsch' + (d.da ? '' : ' blass') + '">' + (d.eigen ? '<span></span>' : '<button data-zu-ding="' + d.id + '" aria-label="' + esc(d.name) + ' ansehen">' + holz(d.bild) + '</button>') +
        '<div><h4>' + esc(d.name) + '</h4><p>' + (d.eigen ? 'Eure Idee' : esc(ORT(d.ort).name)) + '</p></div>' +
        '<button class="da" data-da="' + d.id + '" aria-pressed="' + !!d.da + '" aria-label="' + esc(d.name) + (d.da ? ' doch noch suchen' : ' gefunden') + '">' + HAKEN + '</button>' +
        '<div class="unter"><input data-wem="' + d.id + '" maxlength="60" placeholder="Für wen?" aria-label="Für wen ist ' + esc(d.name) + '?" value="' + esc(d.wem) + '"><button class="text" data-weg="' + d.id + '">Entfernen</button></div></li>';
      this.male('<div class="leiste zurueck"><button class="liste" data-orte>' + strich('M15 5 8 12 15 19') + '<span>Zu den Ideen</span></button></div>' +
        (alle.length ? '' : '<div class="nix"><h3>Noch nichts gemerkt</h3><p>Tippt bei einer Idee auf das Herz. Am letzten Tag an einem Ort erinnert euch der Tagesplan, was dort noch fehlt.</p><button class="voll" data-orte>Ideen ansehen</button></div>') +
        (offen.length ? '<h3>Haltet Ausschau nach</h3><ul>' + offen.map(zeile).join('') + '</ul>' : '') +
        (da.length ? '<h3 class="abschnitt">Schon im Koffer</h3><ul>' + da.map(zeile).join('') + '</ul>' : '') +
        '<form class="eigenes"><input maxlength="80" required aria-label="Eigene Idee" placeholder="Eigene Idee"><button class="voll">Dazu</button></form>' + this.zoll());
      this.beiKlick('[data-orte]', () => { this.removeAttribute('ding'); this.removeAttribute('ansicht'); this.nachOben(); });
      this.beiKlick('[data-zu-ding]', el => this.springe(el.dataset.zuDing));
      this.beiKlick('[data-da]', el => { const d = alle.find(x => x.id === el.dataset.da); aendere(d.id, { da: !d.da }); this.zeige(); });
      this.beiKlick('[data-weg]', el => { weg(el.dataset.weg); this.zeige(); });
      this.$$('[data-wem]').forEach(i => i.addEventListener('change', () => aendere(i.dataset.wem, { wem: i.value.trim() })));
      this.$('form').addEventListener('submit', e => {
        e.preventDefault();
        const text = e.target.querySelector('input').value.trim();
        if (!text) return;
        const l = lies();
        l.eigene.push({ id: 'eigen-' + Date.now().toString(36), text, da: false, wem: '' });
        sichere(l);
        this.zeige();
      });
    }
  }

  /* Schmale Karte für die Ortsseite. Der Aufruf liegt als data-do am Element selbst, die App hört darauf. */
  class Karte extends Basis {
    static observedAttributes = ['ort'];
    static stil = GETEILT + `
      :host{background:none}
      button{display:grid;grid-template-columns:auto 1fr 22px;gap:18px;align-items:center;width:100%;padding:14px 18px;border-radius:18px}
      .drei{display:flex}.drei .holz{width:58px}.drei .holz+.holz{margin-left:8px}
      b{display:block;font:400 22px/1.15 var(--titel);letter-spacing:-.02em;color:var(--petrol)}
      small{display:block;margin-top:4px;font-size:15.5px;line-height:1.35;color:#4d453e}
      button>svg{width:22px;height:22px;color:var(--petrol)}
      @media(max-width:560px){button{padding:14px;gap:12px}.drei .holz{width:50px}.drei .holz+.holz{margin-left:5px}.drei .holz:nth-child(3){display:none}b{font-size:20px}small{font-size:15px}}
    `;
    attributeChangedCallback() { if (this.isConnected) this.zeige(); }
    connectedCallback() { super.connectedCallback(); addEventListener('reise:mitbringsel', this.neu); }
    disconnectedCallback() { super.disconnectedCallback(); removeEventListener('reise:mitbringsel', this.neu); }
    zeige() {
      const ort = DINGE[this.getAttribute('ort')] ? this.getAttribute('ort') : 'hanoi', drei = DINGE[ort].slice(0, 3), offen = nochOffen(ort);
      this.male('<button style="background:' + GRUND[ort] + '"><span class="drei">' + drei.map(d => holz(d.bild)).join('') + '</span><span><b>Mitbringsel ' + AUS[ort] + '</b><small>' +
        (offen.length ? 'Auf eurer Liste: ' + esc(aufzaehlen(offen.slice(0, 3).map(d => d.name))) : esc(drei.map(d => d.name).join(', ')) + ' und mehr') + '</small></span>' + PFEIL + '</button>');
    }
  }

  /* Zeile im Tagesplan. Am ersten Tag an einem Ort zeigt sie, wonach man Ausschau halten kann, am letzten, was auf der Liste noch fehlt.
   * An allen anderen Tagen bleibt sie unsichtbar. Attribut anlass: "ankunft", "abschied" oder beides. */
  class Tag extends Karte {
    static stil = GETEILT + `
      :host{background:none;margin:16px 0 0}:host(.leer){display:none}
      button{display:grid;grid-template-columns:48px 1fr 20px;gap:14px;align-items:center;width:100%;padding:10px 14px 10px 12px;border-radius:14px}
      .holz{width:48px}button>svg:last-child{width:20px;height:20px;color:var(--petrol)}
      b{display:block;color:var(--petrol)}span{line-height:1.38;font-size:16px}
    `;
    zeige() {
      const ort = this.getAttribute('ort'), anlass = (this.getAttribute('anlass') || '').split(' ');
      const offen = DINGE[ort] ? nochOffen(ort) : [], kommt = anlass.includes('ankunft'), geht = anlass.includes('abschied');
      const zeigen = DINGE[ort] && (offen.length ? kommt || geht : kommt && !wuensche().some(d => d.ort === ort));
      this.classList.toggle('leer', !zeigen);
      if (!zeigen) return this.male('');
      const namen = esc(aufzaehlen(offen.map(d => d.name)));
      const [titel, text] = !offen.length ? ['Mitbringsel ' + AUS[ort], esc(DINGE[ort].slice(0, 2).map(d => d.name).join(', ')) + ' und mehr']
        : geht ? [(kommt ? 'Nur heute ' : 'Letzter Tag ') + IN[ort], 'Noch auf eurer Liste: ' + namen] : ['Haltet Ausschau', 'Auf eurer Liste: ' + namen];
      this.male('<button style="background:' + GRUND[ort] + '">' + holz((offen[0] || DINGE[ort][0]).bild) + '<span><b>' + titel + '</b>' + text + '</span>' + PFEIL + '</button>');
    }
  }

  for (const [name, klasse] of [['reise-mitbringsel', Mitbringsel], ['reise-mitbringsel-karte', Karte], ['reise-mitbringsel-tag', Tag]]) {
    if (!customElements.get(name)) customElements.define(name, klasse);
  }
})();
