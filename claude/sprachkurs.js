/*
 * Kleiner Sprachkurs von Claude: <reise-kurs>
 * Sieben kurze Lektionen je Land, Auffrischen und Üben zu zweit. Läuft ohne Netz.
 * Braucht phrases.js und claude/module.js (davor laden). Beschreibung: siehe CLAUDE.md
 *
 * Sätze kommen aus phrases.js, aus MEHR in claude/module.js und aus NEU hier.
 * HILFEN ergänzt je Satz eine Merkhilfe (t) und die Bausteine (b): [Original, Aussprache, wörtlich].
 * Die Bausteine müssen hintereinander genau den Satz ergeben. Das prüft test.cjs.
 */
(() => {
  'use strict';

  /* ---------- Neue Sätze ----------
   * Lautschrift wie in phrases.js: ss = scharfes s, j wie in ja, nj wie in Cognac, ä offen.
   */
  const NEU = {
    vn: [
      { de: 'Ja.', local: 'Vâng.', say: 'Wöng', group: 'Alltag' },
      { de: 'Nein.', local: 'Không.', say: 'Khong', group: 'Alltag' },
      { de: 'Das hier, bitte.', local: 'Cho tôi cái này ạ.', say: 'Tscho toi kai nai a', group: 'Essen' },
      { de: 'Ein Bier, bitte.', local: 'Cho tôi một chai bia ạ.', say: 'Tscho toi mot tschai bia a', group: 'Essen' },
      { de: 'Noch eins, bitte.', local: 'Thêm một cái nữa ạ.', say: 'Tem mot kai nüa a', group: 'Essen' },
      { de: 'Ich esse vegetarisch.', local: 'Tôi ăn chay.', say: 'Toi an tschai', group: 'Essen' },
      { de: 'Zu teuer!', local: 'Đắt quá!', say: 'Dat kwaa', group: 'Markt' },
      { de: 'Geht es billiger?', local: 'Bớt được không?', say: 'Böt düök khong?', group: 'Markt' },
      { de: 'Ich nehme das.', local: 'Tôi lấy cái này.', say: 'Toi läi kai nai', group: 'Markt' },
      { de: 'Ich schaue nur.', local: 'Tôi chỉ xem thôi.', say: 'Toi tschi ssäm toi', group: 'Markt' },
      { de: 'Sehr schön!', local: 'Đẹp quá!', say: 'Däp kwaa', group: 'Markt' },
      { de: 'Links.', local: 'Bên trái.', say: 'Ben tschai', group: 'Unterwegs' },
      { de: 'Rechts.', local: 'Bên phải.', say: 'Ben fai', group: 'Unterwegs' },
      { de: 'Geradeaus.', local: 'Đi thẳng.', say: 'Di tang', group: 'Unterwegs' },
      { de: 'Zum Flughafen, bitte.', local: 'Cho tôi đến sân bay ạ.', say: 'Tscho toi den ssön bai a', group: 'Unterwegs' },
      { de: 'Wie geht’s?', local: 'Khỏe không?', say: 'Khwä khong?', group: 'Nettes' },
      { de: 'Ich heiße …', local: 'Tôi tên là …', say: 'Toi ten la …', group: 'Nettes' },
      { de: 'Wir kommen aus Österreich.', local: 'Chúng tôi đến từ Áo.', say: 'Tschung toi den tü Ao', group: 'Nettes' },
      { de: 'Wo ist eine Apotheke?', local: 'Nhà thuốc ở đâu?', say: 'Nja tuok ö dau?', group: 'Hilfe' }
    ],
    kh: [
      { de: 'Ja.', local: 'បាទ / ចាស', say: 'Baat (er) / Tschaa (sie)', group: 'Alltag' },
      { de: 'Nein.', local: 'ទេ', say: 'Te', group: 'Alltag' },
      { de: 'Das hier, bitte.', local: 'សុំមួយនេះ។', say: 'Som muoi nih', group: 'Essen' },
      { de: 'Ein Bier, bitte.', local: 'សុំស្រាបៀរមួយ។', say: 'Som sraa-bië muoi', group: 'Essen' },
      { de: 'Noch eins, bitte.', local: 'សុំមួយទៀត។', say: 'Som muoi tiët', group: 'Essen' },
      { de: 'Ich esse vegetarisch.', local: 'ខ្ញុំតមសាច់។', say: 'Knjum taam ssatsch', group: 'Essen' },
      { de: 'Zu teuer!', local: 'ថ្លៃពេក!', say: 'Tlai peek!', group: 'Markt' },
      { de: 'Geht es billiger?', local: 'ចុះថ្លៃបានទេ?', say: 'Tschoh tlai baan te?', group: 'Markt' },
      { de: 'Ich nehme das.', local: 'ខ្ញុំយកមួយនេះ។', say: 'Knjum jook muoi nih', group: 'Markt' },
      { de: 'Ich schaue nur.', local: 'ខ្ញុំមើលសិន។', say: 'Knjum möl ssön', group: 'Markt' },
      { de: 'Sehr schön!', local: 'ស្អាតណាស់!', say: 'Ssa-aat nah!', group: 'Markt' },
      { de: 'Links.', local: 'បត់ឆ្វេង', say: 'Bot tschweeng', group: 'Unterwegs' },
      { de: 'Rechts.', local: 'បត់ស្ដាំ', say: 'Bot s-dam', group: 'Unterwegs' },
      { de: 'Geradeaus.', local: 'ទៅត្រង់', say: 'Töw trong', group: 'Unterwegs' },
      { de: 'Zum Flughafen, bitte.', local: 'សូមទៅព្រលានយន្តហោះ។', say: 'Soom töw pro-lien jon-hoh', group: 'Unterwegs' },
      { de: 'Wie geht’s?', local: 'សុខសប្បាយទេ?', say: 'Ssok ssab-bai te?', group: 'Nettes' },
      { de: 'Ich heiße …', local: 'ខ្ញុំឈ្មោះ …', say: 'Knjum tschmuoh …', group: 'Nettes' },
      { de: 'Wir kommen aus Österreich.', local: 'យើងមកពីអូទ្រីស។', say: 'Jöng mook pii Ou-triih', group: 'Nettes' },
      { de: 'Wo ist eine Apotheke?', local: 'ឱសថស្ថាននៅឯណា?', say: 'Ao-ssot-thaan nö ä naa?', group: 'Hilfe' }
    ],
    la: [
      { de: 'Ja.', local: 'ແມ່ນແລ້ວ', say: 'Män läo', group: 'Alltag' },
      { de: 'Nein.', local: 'ບໍ່', say: 'Bo', group: 'Alltag' },
      { de: 'Das hier, bitte.', local: 'ຂໍອັນນີ້ແດ່', say: 'Kho an nii dä', group: 'Essen' },
      { de: 'Ein Bier, bitte.', local: 'ຂໍເບຍໜຶ່ງແກ້ວແດ່', say: 'Kho bia nüng käo dä', group: 'Essen' },
      { de: 'Noch eins, bitte.', local: 'ຂໍອີກອັນໜຶ່ງ', say: 'Kho iik an nüng', group: 'Essen' },
      { de: 'Ich esse vegetarisch.', local: 'ຂ້ອຍກິນເຈ', say: 'Khoi kin tschee', group: 'Essen' },
      { de: 'Zu teuer!', local: 'ແພງຫຼາຍ!', say: 'Päng lai!', group: 'Markt' },
      { de: 'Geht es billiger?', local: 'ຫຼຸດໄດ້ບໍ່?', say: 'Lut dai bo?', group: 'Markt' },
      { de: 'Ich nehme das.', local: 'ເອົາອັນນີ້', say: 'Ao an nii', group: 'Markt' },
      { de: 'Ich schaue nur.', local: 'ເບິ່ງກ່ອນ', say: 'Böng kon', group: 'Markt' },
      { de: 'Sehr schön!', local: 'ງາມຫຼາຍ!', say: 'Ngaam lai!', group: 'Markt' },
      { de: 'Links.', local: 'ລ້ຽວຊ້າຍ', say: 'Liao ssaai', group: 'Unterwegs' },
      { de: 'Rechts.', local: 'ລ້ຽວຂວາ', say: 'Liao khwaa', group: 'Unterwegs' },
      { de: 'Geradeaus.', local: 'ໄປຊື່ໆ', say: 'Pai ssüü-ssüü', group: 'Unterwegs' },
      { de: 'Zum Flughafen, bitte.', local: 'ໄປສະໜາມບິນແດ່', say: 'Pai ssa-naam bin dä', group: 'Unterwegs' },
      { de: 'Wie geht’s?', local: 'ສະບາຍດີບໍ່?', say: 'Sa-bai dii bo?', group: 'Nettes' },
      { de: 'Ich heiße …', local: 'ຂ້ອຍຊື່ …', say: 'Khoi ssüü …', group: 'Nettes' },
      { de: 'Wir kommen aus Österreich.', local: 'ພວກເຮົາມາຈາກອອສເທຣຍ', say: 'Puak hao maa tschaak Oos-tria', group: 'Nettes' },
      { de: 'Wo ist eine Apotheke?', local: 'ຮ້ານຂາຍຢາຢູ່ໃສ?', say: 'Haan khaai jaa juu ssai?', group: 'Hilfe' }
    ]
  };

  /* ---------- Merkhilfen und Bausteine ---------- */

  const HILFEN = {
    vn: {
      'Hallo!': { t: 'Klingt fast wie Ciao, ist damit aber nicht verwandt.', b: [['Xin', 'Ssin', 'höflich'], ['chào', 'tschao', 'grüßen']] },
      'Danke!': { t: 'Fast wie das englische „come on“, nur mit weichem Ö am Ende.' },
      'Ja.': { t: 'Im Süden hört ihr eher „Dạ“. Das klingt dort fast wie unser Ja.' },
      'Nein.': { t: '„Kh“ ist das ch aus „ach“. Am Satzende macht dieses Wort aus einer Aussage eine Frage.' },
      'Entschuldigung': { t: 'Passt zum Anrempeln genauso wie zum höflichen Durchdrängeln.', b: [['Xin', 'Ssin', 'bitten um'], ['lỗi', 'loi', 'Fehler']] },
      'Auf Wiedersehen!': { t: 'Wörtlich nur ein vorläufiger Abschied.', b: [['Tạm', 'Tam', 'vorläufig'], ['biệt', 'biët', 'Abschied']] },
      'Das hier, bitte.': { t: 'Der nützlichste Satz der Reise: zeigen, sagen, bekommen.', b: [['Cho tôi', 'Tscho toi', 'geben Sie mir'], ['cái này', 'kai nai', 'dieses hier'], ['ạ', 'a', 'höflich']] },
      'Wasser, bitte.': { t: '„Nüök“ heißt Wasser und zugleich Land, im Sinn von Heimat.', b: [['Cho tôi', 'Tscho toi', 'geben Sie mir'], ['nước suối', 'nüök ssuoi', 'Mineralwasser'], ['ạ', 'a', 'höflich']] },
      'Bitte nicht scharf.': { t: '„Njä“ am Ende macht aus der Anweisung eine freundliche Bitte.', b: [['Không', 'Khong', 'nicht'], ['cay', 'kai', 'scharf'], ['nhé', 'njä', 'ja?']] },
      'Das schmeckt köstlich!': { t: '„Kwaa“ verstärkt alles: Ngon kwaa, köstlich. Däp kwaa, wunderschön. Dat kwaa, zu teuer.', b: [['Ngon', 'Ngon', 'lecker'], ['quá', 'kwaa', 'so sehr']] },
      'Die Rechnung, bitte.': { t: '„Tinj tiën“ allein genügt auch, dazu eine Hand heben.', b: [['Cho tôi', 'Tscho toi', 'geben Sie mir'], ['tính tiền', 'tinj tiën', 'Geld rechnen'], ['ạ', 'a', 'höflich']] },
      'Wie viel kostet das?': { t: 'Die Tausender fallen beim Sprechen oft weg. 50 meint dann 50.000 Đồng.', b: [['Cái này', 'Kai nai', 'dieses hier'], ['bao nhiêu', 'bao njiëu', 'wie viel'], ['tiền', 'tiën', 'Geld']] },
      'Zu teuer!': { t: 'Im Süden sagt man „Mắc quá!“. Mit Lächeln wird daraus ein Spiel.', b: [['Đắt', 'Dat', 'teuer'], ['quá', 'kwaa', 'so sehr']] },
      'Geht es billiger?': { t: '„Düök khong?“ heißt „Geht das?“ und passt an viele Sätze.', b: [['Bớt', 'Böt', 'nachlassen'], ['được', 'düök', 'möglich'], ['không', 'khong', 'oder nicht?']] },
      'Ich nehme das.': { t: '„Kai nai“ kennt ihr schon vom Essen: dieses hier.', b: [['Tôi', 'Toi', 'ich'], ['lấy', 'läi', 'nehme'], ['cái này', 'kai nai', 'dieses hier']] },
      'Ich schaue nur.': { t: 'Das „toi“ am Ende ist ein anderes Wort als das „toi“ am Anfang. Hier heißt es: mehr nicht.', b: [['Tôi', 'Toi', 'ich'], ['chỉ', 'tschi', 'nur'], ['xem', 'ssäm', 'schaue'], ['thôi', 'toi', 'mehr nicht']] },
      'Sehr schön!': { t: 'Für Seide, Lampions und Sonnenuntergänge.', b: [['Đẹp', 'Däp', 'schön'], ['quá', 'kwaa', 'so sehr']] },
      'Wo ist die Toilette?': { t: '„… ö dau?“ heißt „Wo ist …?“. Den Ort einfach davorstellen.', b: [['Nhà vệ sinh', 'Nja wä ssinj', 'Toilette'], ['ở đâu', 'ö dau', 'wo?']] },
      'Links.': { t: 'Immer in die Richtung zeigen, dann kann nichts schiefgehen.', b: [['Bên', 'Ben', 'Seite'], ['trái', 'tschai', 'links']] },
      'Rechts.': { t: '„Fai“ heißt auch richtig, genau wie „right“ im Englischen.', b: [['Bên', 'Ben', 'Seite'], ['phải', 'fai', 'rechts']] },
      'Geradeaus.': { t: 'Kurz und klar, auch auf dem Motorrad zu verstehen.', b: [['Đi', 'Di', 'gehen'], ['thẳng', 'tang', 'gerade']] },
      'Bitte hier anhalten.': { t: 'Wörtlich bittet ihr darum, hier aussteigen zu dürfen.', b: [['Cho tôi', 'Tscho toi', 'lassen Sie mich'], ['xuống', 'ssuong', 'aussteigen'], ['ở đây', 'ö däi', 'hier'], ['nhé', 'njä', 'ja?']] },
      'Zum Flughafen, bitte.': { t: 'Der Flughafen ist wörtlich ein „Flug-Hof“.', b: [['Cho tôi đến', 'Tscho toi den', 'bringen Sie mich zu'], ['sân bay', 'ssön bai', 'Flughafen'], ['ạ', 'a', 'höflich']] },
      'Wie geht’s?': { t: 'Wörtlich: Gesund oder nicht? Die Antwort ist ein fröhliches „Khwä!“.', b: [['Khỏe', 'Khwä', 'gesund'], ['không', 'khong', 'oder nicht?']] },
      'Ich heiße …': { t: 'Danach einfach den Vornamen sagen. Mit dem spricht man sich hier an.', b: [['Tôi', 'Toi', 'ich'], ['tên', 'ten', 'Name'], ['là', 'la', 'ist']] },
      'Wir kommen aus Österreich.': { t: '„Ao“ heißt Österreich und auch Hemd. Áo dài, das lange Hemd, ist die Nationaltracht.', b: [['Chúng tôi', 'Tschung toi', 'wir'], ['đến từ', 'den tü', 'kommen aus'], ['Áo', 'Ao', 'Österreich']] },
      'Macht nichts!': { t: 'Für verschütteten Kaffee, Verspätungen und fast alles andere.' },
      'Darf ich ein Foto machen?': { t: 'Kurzform: Kamera zeigen und „Düök khong?“ fragen.', b: [['Tôi', 'Toi', 'ich'], ['chụp ảnh', 'tschup anj', 'fotografieren'], ['được không', 'düök khong', 'geht das?']] },
      'Prost!': { t: 'Eins, zwei, drei, rein damit. Nebenbei könnt ihr so schon bis drei zählen.' },
      'Ich verstehe nicht.': { t: '„Khong“ vor dem Verb heißt nicht.', b: [['Tôi', 'Toi', 'ich'], ['không', 'khong', 'nicht'], ['hiểu', 'hiëu', 'verstehe']] },
      'Sprechen Sie Englisch?': { t: 'An Hotels und Schaltern klappt das oft. Am Markt helfen Hände.', b: [['Có nói', 'Ko noi', 'sprechen Sie'], ['tiếng Anh', 'tiëng anj', 'Englisch'], ['không ạ', 'khong a', 'oder nicht?']] },
      'Hilfe!': { t: 'Laut rufen. Die Notrufnummern stehen oben rechts unter SOS.' },
      'Ich brauche einen Arzt.': { t: 'Hotels rufen für euch an. Diesen Satz an der Rezeption zeigen.', b: [['Tôi', 'Toi', 'ich'], ['cần', 'kän', 'brauche'], ['bác sĩ', 'baak ssi', 'Arzt']] },
      'Wo ist eine Apotheke?': { t: 'Wörtlich „Medizinhaus“. Auf Schildern steht auch „Hiệu thuốc“.', b: [['Nhà thuốc', 'Nja tuok', 'Apotheke'], ['ở đâu', 'ö dau', 'wo?']] },
      'Wo ist das Krankenhaus?': { t: 'Wieder der Baustein „ö dau?“ für „wo?“.', b: [['Bệnh viện', 'Benj wiën', 'Krankenhaus'], ['ở đâu', 'ö dau', 'wo?']] }
    },
    kh: {
      'Hallo!': { t: 'Die respektvolle Form. Unter Jüngeren hört ihr „Ssua-sdäi“.' },
      'Danke!': { t: 'Wer mag, legt dabei die Handflächen vor der Brust zusammen. Das ist der Sampeah.' },
      'Ja.': { t: 'Männer sagen „baat“, Frauen sagen „tschaa“. Es zählt, wer spricht.' },
      'Nein.': { t: 'Klingt fast wie Tee. Im Alltag hört ihr meist „ot te“.' },
      'Entschuldigung': { t: 'Wörtlich bittet ihr um Strafe. Klingt strenger, als es ist.', b: [['សុំ', 'Som', 'bitten um'], ['ទោស', 'toh', 'Strafe']] },
      'Auf Wiedersehen!': { t: 'Kurz und freundlich, passt beim Gehen überall.' },
      'Das hier, bitte.': { t: 'Der nützlichste Satz der Reise: zeigen, sagen, bekommen.', b: [['សុំ', 'Som', 'bitte'], ['មួយ', 'muoi', 'eins'], ['នេះ', 'nih', 'dieses']] },
      'Wasser, bitte.': { t: 'Kurzes Ö: tök. Mit U käme womöglich ein Tuk-Tuk.', b: [['សូម', 'Soom', 'bitte'], ['ទឹក', 'tök', 'Wasser']] },
      'Bitte nicht scharf.': { t: 'Die Khmer-Küche ist meist milder als die thailändische. Schaden kann der Satz nicht.', b: [['មិន', 'Min', 'nicht'], ['ហឹរ', 'hö', 'scharf']] },
      'Das schmeckt köstlich!': { t: '„Nah“ heißt sehr und passt auch hinter schön: „Ssa-aat nah!“', b: [['ឆ្ងាញ់', 'Tsch-nganj', 'lecker'], ['ណាស់', 'nah', 'sehr']] },
      'Die Rechnung, bitte.': { t: '„Lui“ ist Geld. Das Wort werdet ihr oft hören.', b: [['សុំ', 'Som', 'bitte'], ['គិត', 'kit', 'rechnen'], ['លុយ', 'lui', 'Geld']] },
      'Wie viel kostet das?': { t: 'Fragt gleich nach, ob Riel oder Dollar gemeint sind.', b: [['នេះ', 'Nih', 'das'], ['ថ្លៃ', 'tlai', 'kostet'], ['ប៉ុន្មាន', 'pon-maan', 'wie viel']] },
      'Zu teuer!': { t: '„Tlai“ kennt ihr aus der Preisfrage. Mit Lächeln wird daraus ein Spiel.', b: [['ថ្លៃ', 'Tlai', 'teuer'], ['ពេក', 'peek', 'zu sehr']] },
      'Geht es billiger?': { t: '„… baan te?“ heißt „Geht das?“ und passt an viele Sätze.', b: [['ចុះ', 'Tschoh', 'senken'], ['ថ្លៃ', 'tlai', 'Preis'], ['បានទេ', 'baan te', 'geht das?']] },
      'Ich nehme das.': { t: '„Muoi nih“ kennt ihr schon vom Essen: dieses hier.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['យក', 'jook', 'nehme'], ['មួយនេះ', 'muoi nih', 'dieses eine']] },
      'Ich schaue nur.': { t: 'Wörtlich: Ich schaue erst einmal. Das lässt allen die Hoffnung.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['មើល', 'möl', 'schaue'], ['សិន', 'ssön', 'erst einmal']] },
      'Sehr schön!': { t: '„Ssa-aat“ heißt schön und sauber zugleich.', b: [['ស្អាត', 'Ssa-aat', 'schön'], ['ណាស់', 'nah', 'sehr']] },
      'Wo ist die Toilette?': { t: 'Wörtlich ein Wasserzimmer. „… nö ä naa?“ heißt „Wo ist …?“.', b: [['បន្ទប់ទឹក', 'Ban-top tök', 'Wasserzimmer'], ['នៅឯណា', 'nö ä naa', 'wo?']] },
      'Links.': { t: 'Immer in die Richtung zeigen, dann kann nichts schiefgehen.', b: [['បត់', 'Bot', 'abbiegen'], ['ឆ្វេង', 'tschweeng', 'links']] },
      'Rechts.': { t: 'Das „s-dam“ ganz kurz sprechen, wie in einem Zug.', b: [['បត់', 'Bot', 'abbiegen'], ['ស្ដាំ', 's-dam', 'rechts']] },
      'Geradeaus.': { t: 'Mit „töw“ beginnt fast jede Ansage im Tuk-Tuk: töw, hin zu.', b: [['ទៅ', 'Töw', 'gehen'], ['ត្រង់', 'trong', 'gerade']] },
      'Bitte hier anhalten.': { t: 'Der wichtigste Satz im Tuk-Tuk.', b: [['សូម', 'Soom', 'bitte'], ['ឈប់', 'tschop', 'anhalten'], ['ទីនេះ', 'ti nih', 'hier']] },
      'Zum Flughafen, bitte.': { t: 'Ein langes Wort. Zur Sicherheit groß herzeigen.', b: [['សូម', 'Soom', 'bitte'], ['ទៅ', 'töw', 'fahren zu'], ['ព្រលានយន្តហោះ', 'pro-lien jon-hoh', 'Flughafen']] },
      'Wie geht’s?': { t: 'Wörtlich: Gesund und froh?', b: [['សុខ', 'Ssok', 'gesund'], ['សប្បាយ', 'ssab-bai', 'froh'], ['ទេ', 'te', 'oder nicht?']] },
      'Ich heiße …': { t: 'Danach einfach den Vornamen sagen.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['ឈ្មោះ', 'tschmuoh', 'heiße']] },
      'Wir kommen aus Österreich.': { t: 'Kommt vom französischen „Autriche“.', b: [['យើង', 'Jöng', 'wir'], ['មកពី', 'mook pii', 'kommen aus'], ['អូទ្រីស', 'Ou-triih', 'Österreich']] },
      'Macht nichts!': { t: 'Heißt auch „Gern geschehen“.' },
      'Darf ich ein Foto machen?': { t: 'Kurzform: Kamera zeigen und „Baan te?“ fragen.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['អាច', 'atsch', 'kann'], ['ថតរូប', 'toot ruup', 'fotografieren'], ['បានទេ', 'baan te', 'geht das?']] },
      'Prost!': { t: 'Wörtlich stoßen die Gläser zusammen.', b: [['ជល់', 'Tschul', 'anstoßen'], ['កែវ', 'käw', 'Glas']] },
      'Ich verstehe nicht.': { t: 'Die Verneinung umarmt das Verb: min jol te.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['មិន', 'min', 'nicht'], ['យល់', 'jol', 'verstehe'], ['ទេ', 'te', 'nein']] },
      'Sprechen Sie Englisch?': { t: 'In Siem Reap klappt das erstaunlich oft.', b: [['អ្នក', 'Neak', 'Sie'], ['ចេះនិយាយ', 'tscheh ni-jai', 'können sprechen'], ['ភាសាអង់គ្លេស', 'pië-ssa Ang-kleh', 'Englisch'], ['ទេ', 'te', 'oder nicht?']] },
      'Hilfe!': { t: 'Laut rufen. Die Notrufnummern stehen oben rechts unter SOS.' },
      'Ich brauche einen Arzt.': { t: '„Kru“ heißt Lehrer und ist mit dem Guru verwandt.', b: [['ខ្ញុំ', 'Knjum', 'ich'], ['ត្រូវការ', 'tröw kaa', 'brauche'], ['គ្រូពេទ្យ', 'kru peet', 'Arzt']] },
      'Wo ist eine Apotheke?': { t: 'Wieder der Baustein „nö ä naa?“ für „wo?“.', b: [['ឱសថស្ថាន', 'Ao-ssot-thaan', 'Apotheke'], ['នៅឯណា', 'nö ä naa', 'wo?']] },
      'Wo ist das Krankenhaus?': { t: '„Peet“ kennt ihr schon vom Arzt.', b: [['មន្ទីរពេទ្យ', 'Mon-ti peet', 'Krankenhaus'], ['នៅឯណា', 'nö ä naa', 'wo?']] }
    },
    la: {
      'Hallo!': { t: 'Passt zu jeder Tageszeit. Das „dii“ darf ruhig lang klingen.', b: [['ສະບາຍ', 'Sa-bai', 'wohl'], ['ດີ', 'dii', 'gut']] },
      'Danke!': { t: 'In diesem Wort steckt das Herz: „tschai“.', b: [['ຂອບ', 'Khop', 'danken'], ['ໃຈ', 'tschai', 'Herz']] },
      'Ja.': { t: 'Höfliche Kurzform: „tschao“. Das heißt je nach Satz auch Sie.' },
      'Nein.': { t: 'Vor dem Verb heißt es nicht, am Satzende macht es eine Frage.' },
      'Entschuldigung': { t: 'Wörtlich bittet ihr um Strafe, genau wie im Khmer.', b: [['ຂໍ', 'Kho', 'bitten um'], ['ໂທດ', 'toot', 'Strafe']] },
      'Auf Wiedersehen!': { t: 'Viele sagen zum Abschied einfach noch einmal „Sa-bai dii“.', b: [['ລາ', 'Laa', 'verabschieden'], ['ກ່ອນ', 'kon', 'erst einmal']] },
      'Das hier, bitte.': { t: 'Der nützlichste Satz der Reise: zeigen, sagen, bekommen.', b: [['ຂໍ', 'Kho', 'ich bitte um'], ['ອັນນີ້', 'an nii', 'dieses hier'], ['ແດ່', 'dä', 'bitte']] },
      'Wasser, bitte.': { t: '„Kho … dä“ ist euer Rahmen: Alles dazwischen ist höflich bestellt.', b: [['ຂໍ', 'Kho', 'ich bitte um'], ['ນ້ຳດື່ມ', 'naam düüm', 'Trinkwasser'], ['ແດ່', 'dä', 'bitte']] },
      'Bitte nicht scharf.': { t: 'Diesen Satz früh sagen. In Laos wird kräftig gewürzt.', b: [['ບໍ່', 'Bo', 'nicht'], ['ໃຫ້', 'hai', 'lassen'], ['ເຜັດ', 'pet', 'scharf'], ['ເດີ້', 'dö', 'ja?']] },
      'Das schmeckt köstlich!': { t: '„Lai“ heißt sehr: ssäp lai, köstlich. Ngaam lai, wunderschön. Päng lai, sehr teuer.', b: [['ແຊບ', 'Ssäp', 'lecker'], ['ຫຼາຍ', 'lai', 'sehr']] },
      'Die Rechnung, bitte.': { t: 'Dieses „lai“ ist ein anderes Wort als das in köstlich. Hier heißt es rechnen.', b: [['ໄລ່', 'Lai', 'abrechnen'], ['ເງິນ', 'ngön', 'Geld'], ['ແດ່', 'dä', 'bitte']] },
      'Wie viel kostet das?': { t: 'Preise in Kip haben viele Nullen. Lasst euch die Zahl am Handy zeigen.', b: [['ອັນນີ້', 'An nii', 'dieses hier'], ['ລາຄາ', 'laa-khaa', 'Preis'], ['ເທົ່າໃດ', 'tao dai', 'wie viel']] },
      'Zu teuer!': { t: 'Wörtlich: sehr teuer. Mit Lächeln wird daraus ein Spiel.', b: [['ແພງ', 'Päng', 'teuer'], ['ຫຼາຍ', 'lai', 'sehr']] },
      'Geht es billiger?': { t: '„Dai bo?“ heißt „Geht das?“ und passt an viele Sätze.', b: [['ຫຼຸດ', 'Lut', 'senken'], ['ໄດ້', 'dai', 'möglich'], ['ບໍ່', 'bo', 'oder nicht?']] },
      'Ich nehme das.': { t: '„An nii“ kennt ihr schon vom Essen: dieses hier.', b: [['ເອົາ', 'Ao', 'nehmen'], ['ອັນນີ້', 'an nii', 'dieses hier']] },
      'Ich schaue nur.': { t: 'Wörtlich: erst einmal schauen. Mit „khop tschai“ dahinter noch freundlicher.', b: [['ເບິ່ງ', 'Böng', 'schauen'], ['ກ່ອນ', 'kon', 'erst einmal']] },
      'Sehr schön!': { t: 'Beginnt mit ng, wie am Ende von „sing“.', b: [['ງາມ', 'Ngaam', 'schön'], ['ຫຼາຍ', 'lai', 'sehr']] },
      'Wo ist die Toilette?': { t: 'Wörtlich ein Wasserzimmer. „… juu ssai?“ heißt „Wo ist …?“.', b: [['ຫ້ອງນ້ຳ', 'Hong naam', 'Wasserzimmer'], ['ຢູ່ໃສ', 'juu ssai', 'wo?']] },
      'Links.': { t: 'Immer in die Richtung zeigen, dann kann nichts schiefgehen.', b: [['ລ້ຽວ', 'Liao', 'abbiegen'], ['ຊ້າຍ', 'ssaai', 'links']] },
      'Rechts.': { t: 'Das „khwaa“ fängt mit einem gehauchten K an.', b: [['ລ້ຽວ', 'Liao', 'abbiegen'], ['ຂວາ', 'khwaa', 'rechts']] },
      'Geradeaus.': { t: 'Das kleine Zeichen ໆ am Ende bedeutet: noch einmal dasselbe.', b: [['ໄປ', 'Pai', 'gehen'], ['ຊື່ໆ', 'ssüü-ssüü', 'gerade']] },
      'Bitte hier anhalten.': { t: 'Auch hier schließt „dä“ die Bitte höflich ab.', b: [['ຈອດ', 'Tschot', 'anhalten'], ['ຢູ່ນີ້', 'juu nii', 'hier'], ['ແດ່', 'dä', 'bitte']] },
      'Zum Flughafen, bitte.': { t: 'Wörtlich „Flugfeld“. Ihr hört auch „dön bin“.', b: [['ໄປ', 'Pai', 'fahren zu'], ['ສະໜາມບິນ', 'ssa-naam bin', 'Flughafen'], ['ແດ່', 'dä', 'bitte']] },
      'Wie geht’s?': { t: 'Hallo plus „bo“ ergibt die Frage. Die Antwort ist wieder „Sa-bai dii!“.', b: [['ສະບາຍ', 'Sa-bai', 'wohl'], ['ດີ', 'dii', 'gut'], ['ບໍ່', 'bo', 'oder nicht?']] },
      'Ich heiße …': { t: 'Danach einfach den Vornamen sagen.', b: [['ຂ້ອຍ', 'Khoi', 'ich'], ['ຊື່', 'ssüü', 'heiße']] },
      'Wir kommen aus Österreich.': { t: 'Klingt fast wie Australien. Im Zweifel „Mozart“ dazusagen.', b: [['ພວກເຮົາ', 'Puak hao', 'wir'], ['ມາຈາກ', 'maa tschaak', 'kommen aus'], ['ອອສເທຣຍ', 'Oos-tria', 'Österreich']] },
      'Macht nichts!': { t: 'Heißt auch „Gern geschehen“ und ist ein wenig Lebenshaltung.', b: [['ບໍ່', 'Bo', 'nicht'], ['ເປັນ', 'pen', 'sein'], ['ຫຍັງ', 'njang', 'etwas']] },
      'Darf ich ein Foto machen?': { t: 'Kurzform: Kamera zeigen und „Dai bo?“ fragen.', b: [['ຂ້ອຍ', 'Khoi', 'ich'], ['ຖ່າຍຮູບ', 'taai huup', 'fotografieren'], ['ໄດ້ບໍ່', 'dai bo', 'geht das?']] },
      'Prost!': { t: 'Wörtlich stoßen die Becher zusammen.', b: [['ຕຳ', 'Tam', 'anstoßen'], ['ຈອກ', 'tschok', 'Becher']] },
      'Ich verstehe nicht.': { t: 'Verstehen heißt hier wörtlich: Es geht ins Herz.', b: [['ຂ້ອຍ', 'Khoi', 'ich'], ['ບໍ່', 'bo', 'nicht'], ['ເຂົ້າໃຈ', 'khao tschai', 'verstehe']] },
      'Sprechen Sie Englisch?': { t: 'Am Ende wieder „dai bo?“: Geht das?', b: [['ເຈົ້າ', 'Tschao', 'Sie'], ['ເວົ້າ', 'wao', 'sprechen'], ['ພາສາອັງກິດ', 'paa-ssaa ang-kit', 'Englisch'], ['ໄດ້ບໍ່', 'dai bo', 'geht das?']] },
      'Hilfe!': { t: 'Laut rufen. Die Notrufnummern stehen oben rechts unter SOS.', b: [['ຊ່ວຍ', 'Ssuai', 'helfen'], ['ຂ້ອຍ', 'khoi', 'mir'], ['ແດ່', 'dä', 'bitte']] },
      'Ich brauche einen Arzt.': { t: '„Mo“ ist der Arzt. Das Wort steckt auch im Krankenhaus.', b: [['ຂ້ອຍ', 'Khoi', 'ich'], ['ຕ້ອງການ', 'tong kaan', 'brauche'], ['ທ່ານໝໍ', 'taan mo', 'Arzt']] },
      'Wo ist eine Apotheke?': { t: 'Wörtlich „Laden, der Medizin verkauft“.', b: [['ຮ້ານ', 'Haan', 'Laden'], ['ຂາຍຢາ', 'khaai jaa', 'Medizin verkaufen'], ['ຢູ່ໃສ', 'juu ssai', 'wo?']] },
      'Wo ist das Krankenhaus?': { t: 'Nicht verwechseln: „Hong naam“ ist die Toilette, „Hong mo“ das Krankenhaus.', b: [['ໂຮງໝໍ', 'Hong mo', 'Krankenhaus'], ['ຢູ່ໃສ', 'juu ssai', 'wo?']] }
    }
  };

  /* ---------- Lektionen ----------
   * saetze: deutsche Sätze als Schlüssel, in allen drei Ländern gleich.
   * lagen: [Satz, Situation, unpassende Ablenker]
   */
  const LEKTIONEN = [
    {
      id: 'hallo', titel: 'Die ersten fünf Minuten', kurz: 'Grüßen, danken, ja und nein', motiv: { vn: 'lotus', kh: 'lotus', la: 'wat' },
      saetze: ['Hallo!', 'Danke!', 'Ja.', 'Nein.', 'Entschuldigung', 'Auf Wiedersehen!'],
      lagen: [
        ['Danke!', 'Die Kellnerin stellt euch das Frühstück hin.', ['Hallo!', 'Ja.']],
        ['Entschuldigung', 'Im Gedränge seid ihr jemandem auf den Fuß gestiegen.', []],
        ['Auf Wiedersehen!', 'Das Taxi wartet, die Koffer sind verstaut. Das halbe Hotel winkt.', ['Danke!']]
      ]
    },
    {
      id: 'tisch', titel: 'Zu Tisch', kurz: 'Bestellen, loben, zahlen', motiv: { vn: 'schale', kh: 'schale', la: 'schale' },
      saetze: ['Das hier, bitte.', 'Wasser, bitte.', 'Bitte nicht scharf.', 'Das schmeckt köstlich!', 'Die Rechnung, bitte.', 'Prost!'],
      lagen: [
        ['Das hier, bitte.', 'Die Karte könnt ihr nicht lesen. Aber am Nebentisch sieht etwas großartig aus.', ['Das schmeckt köstlich!']],
        ['Bitte nicht scharf.', 'Neben dem Wok steht eine Schüssel Chili. Die Hand der Köchin ist schon unterwegs.', []],
        ['Das schmeckt köstlich!', 'Die Köchin schaut neugierig, wie euch die Suppe bekommt.', ['Prost!']],
        ['Prost!', 'Am Nebentisch heben alle das Glas und schauen zu euch.', ['Das schmeckt köstlich!']]
      ]
    },
    { id: 'zahlen', titel: 'Eins bis zehn', kurz: 'Für Preise, Busse und Eiskaffee', motiv: { vn: 'phin', kh: 'drachenfrucht', la: 'drachenfrucht' }, zahlen: true },
    {
      id: 'markt', titel: 'Auf dem Markt', kurz: 'Fragen, staunen, handeln', motiv: { vn: 'sampan', kh: 'hut', la: 'hut' },
      saetze: ['Wie viel kostet das?', 'Zu teuer!', 'Geht es billiger?', 'Ich nehme das.', 'Ich schaue nur.', 'Sehr schön!'],
      lagen: [
        ['Ich schaue nur.', 'Jemand hält euch drei Hemden gleichzeitig hin. Ihr braucht keines.', ['Zu teuer!', 'Geht es billiger?']],
        ['Geht es billiger?', 'Der Hut gefällt euch. Über den Preis möchtet ihr noch reden.', ['Zu teuer!', 'Ich nehme das.', 'Wie viel kostet das?']],
        ['Ich nehme das.', 'Ihr habt euch geeinigt und greift zur Geldbörse.', ['Sehr schön!', 'Wie viel kostet das?']],
        ['Sehr schön!', 'Am Webstuhl entsteht gerade ein Seidentuch.', ['Ich schaue nur.', 'Wie viel kostet das?']]
      ]
    },
    {
      id: 'weg', titel: 'Von A nach B', kurz: 'Taxi, Tuk-Tuk und der Weg zum WC', motiv: { vn: 'korbboot', kh: 'angkor', la: 'elefant' },
      saetze: ['Links.', 'Rechts.', 'Geradeaus.', 'Bitte hier anhalten.', 'Zum Flughafen, bitte.', 'Wo ist die Toilette?'],
      lagen: [
        ['Bitte hier anhalten.', 'Euer Hotel zieht gerade am Fenster vorbei.', []],
        ['Wo ist die Toilette?', 'Der dritte Eiskaffee meldet sich.', ['Bitte hier anhalten.']],
        ['Zum Flughafen, bitte.', 'Die Koffer sind im Auto. Der Fahrer dreht sich fragend um.', []]
      ]
    },
    {
      id: 'plaudern', titel: 'Ins Gespräch kommen', kurz: 'Namen, Herkunft, gute Laune', motiv: { vn: 'lampion', kh: 'lampion', la: 'lampion' },
      saetze: ['Wie geht’s?', 'Ich heiße …', 'Wir kommen aus Österreich.', 'Darf ich ein Foto machen?', 'Macht nichts!', 'Ich verstehe nicht.'],
      lagen: [
        ['Macht nichts!', 'Jemand hat Tee über euren Stadtplan geschüttet und entschuldigt sich sehr.', ['Ich verstehe nicht.']],
        ['Darf ich ein Foto machen?', 'Eine alte Frau sortiert Kräuter. Das Licht ist perfekt.', []],
        ['Wir kommen aus Österreich.', 'Eine Schulklasse möchte wissen, woher ihr seid.', ['Ich heiße …']],
        ['Ich verstehe nicht.', 'Jemand erklärt euch sehr freundlich und sehr ausführlich den Weg. Kein Wort kommt euch bekannt vor.', ['Macht nichts!']]
      ]
    },
    {
      id: 'not', titel: 'Wenn es klemmt', kurz: 'Für alle Fälle', motiv: { vn: 'hut', kh: 'elefant', la: 'lotus' },
      saetze: ['Sprechen Sie Englisch?', 'Wo ist eine Apotheke?', 'Ich brauche einen Arzt.', 'Wo ist das Krankenhaus?', 'Hilfe!'],
      lagen: [
        ['Sprechen Sie Englisch?', 'An der Rezeption wird es kompliziert.', ['Hilfe!']],
        ['Wo ist eine Apotheke?', 'Der Magen streikt ein bisschen. Sonst ist alles gut.', ['Ich brauche einen Arzt.', 'Wo ist das Krankenhaus?']]
      ]
    }
  ];
  /* Sätze, die fast dasselbe bedeuten und deshalb nie gegeneinander antreten */
  const NAH = [['Das hier, bitte.', 'Ich nehme das.'], ['Zu teuer!', 'Geht es billiger?'], ['Wo ist das Krankenhaus?', 'Ich brauche einen Arzt.']];

  const ZAHLTIPP = {
    vn: ['Beim Anstoßen zählt man bis drei: mot, hai, ba.', 'Ab hier wird gebaut: 11 ist müöi mot, also zehn eins.'],
    kh: ['Mit einer Hand zählen und die Wörter mitnehmen. Ihr braucht sie gleich noch einmal.', 'Khmer rechnet mit der Hand: 6 ist fünf eins, 7 ist fünf zwei, 8 ist fünf drei.'],
    la: ['Jede Zahl hat nur eine Silbe. Das schafft man bis zur Landung.', 'Ab 11 wird gebaut: zehn und der Rest. Nur die Zwanzig tanzt aus der Reihe, sie heißt ssaao.']
  };

  const KLANG = {
    vn: {
      titel: 'So klingt Vietnamesisch',
      text: 'Die Tonhöhe gehört zum Wort. Dieselben zwei Buchstaben, sechs Bedeutungen. Keine Sorge: Im ganzen Satz versteht man euch auch mit schiefen Tönen.',
      toene: [
        ['ma', 'Geist', 'gleichmäßig', 'M6 18H54'], ['má', 'Mama', 'steigt', 'M6 26Q34 25 54 6'], ['mà', 'aber', 'sinkt sanft', 'M6 18Q30 24 54 32'],
        ['mả', 'Grab', 'fragt nach', 'M6 16Q26 40 36 30T54 13'], ['mã', 'Pferd', 'bricht und steigt', 'M6 20 26 24M34 18 54 5'], ['mạ', 'Reissetzling', 'fällt und stoppt', 'M6 18Q20 20 28 34']
      ],
      laute: [['kh', 'wie ch in „ach“'], ['ng', 'wie in „sing“, auch am Wortanfang'], ['ư, hier ü', 'ein u mit breitem Mund'], ['ơ, hier ö', 'wie das e in „bitte“, nur länger']],
      mehr: 'Đ mit Strich ist ein D. Ohne Strich klingt es im Norden wie ein weiches S, im Süden wie ein J.'
    },
    kh: {
      titel: 'So klingt Khmer',
      text: 'Gute Nachricht: Khmer hat keine Töne. Dafür viele Konsonanten am Wortanfang. Einfach durchrutschen, nicht einzeln sprechen.',
      laute: [['tl, pr, kr', 'in einem Zug, ohne Pause'], ['nj', 'wie gn in „Cognac“'], ['r am Ende', 'bleibt stumm'], ['aw', 'offenes o wie in „Orden“']],
      mehr: 'Die Schrift hat keine Lücken zwischen den Wörtern. Deshalb steht hier die Aussprache groß und die Schrift zum Herzeigen darüber.'
    },
    la: {
      titel: 'So klingt Laotisch',
      text: 'Auch Laotisch hat Töne. Für Reisende zählt der Zusammenhang, und ein Lächeln gleicht viel aus. Wer ein wenig singt, liegt meistens richtig.',
      laute: [['kh', 'ein k mit Hauch'], ['ng', 'wie in „sing“, auch am Wortanfang'], ['dä', 'macht jede Bitte höflich'], ['r', 'kommt kaum vor, oft wird ein h oder l daraus']],
      mehr: 'Doppelte Vokale wirklich lang sprechen. „Dii“ dauert doppelt so lange wie „di“.'
    }
  };
  const QUELLEN = {
    vn: [['Vietnam Tourism · 20 Sätze für die Reise', 'https://www.vietnamtourism.com/en/20-vietnamese-phrases-every-traveler-should-know-with-pronunciation'], ['Southeast Asia Backpacker · Vietnamesisch', 'https://southeastasiabackpacker.com/vietnamese-phrases/'], ['Migaku · Unterwegs und Essen', 'https://migaku.com/blog/language-fun/vietnamese-travel-phrases']],
    kh: [['Pebbls · Khmer', 'https://www.pebbls.com/phrasebook/khmer'], ['KhmerPod101 · Redewendungen', 'https://khmerpod101.com/khmer-phrases'], ['Michigan State University · Khmer-Lehrbuch', 'https://openbooks.lib.msu.edu/intkhmer/part/main-body/']],
    la: [['Pebbls · Laotisch', 'https://www.pebbls.com/phrasebook/lao'], ['Worldly · Laotisch', 'https://worldly.academy/words/lao'], ['Preply · Reisesätze auf Laotisch', 'https://preply.com/en/blog/lao-travel-phrases/']]
  };

  window.REISE_KURS = { saetze: NEU, hilfen: HILFEN, lektionen: LEKTIONEN, quellen: QUELLEN };

  const W = window.REISE_MODULE && window.REISE_MODULE.sprache;
  if (!W) return;
  const { Basis, store, esc, warte, hatNamen, namen } = window.REISE_MODULE.intern;
  const { mische, SCHRIFT, LAENDER, ZAHLEN } = W;
  const motiv = window.REISE_MODULE.motiv;

  /* ---------- Wissen: was sitzt, was wackelt ----------
   * stand: { 'vn:Hallo!': [Fach 1 bis 4, letzter Tag] }, fertig: { 'vn:hallo': true }
   */
  const lies = () => { const k = store.get('kurs', {}); return { stand: k.stand || {}, fertig: k.fertig || {} }; };
  const merke = (land, de, gewusst) => {
    const k = lies(), key = land + ':' + de, fach = (k.stand[key] || [0])[0];
    k.stand[key] = [gewusst ? Math.min(4, fach + 1) : 1, Date.now()];
    store.set('kurs', k);
  };
  const zahlen = land => ZAHLEN[land].slice(0, 10).map((z, i) => ({ de: String(i + 1), local: z.w, say: z.s, zeichen: z.z, zahl: true }));
  const finde = (land, de) => {
    if (/^\d+$/.test(de)) return zahlen(land)[de - 1];
    const p = W.saetze(land).find(x => x.de === de);
    return p && { ...p, ...((HILFEN[land] || {})[de] || {}) };
  };
  const inhalt = (land, l) => l.zahlen ? zahlen(land) : l.saetze.map(de => finde(land, de)).filter(Boolean);
  const gelernt = land => {
    const { stand } = lies();
    return LEKTIONEN.flatMap(l => inhalt(land, l)).filter(p => stand[land + ':' + p.de]);
  };
  const anders = (p, pool, n, nicht = []) => {
    const weg = new Set([p.de, ...nicht, ...NAH.filter(x => x.includes(p.de)).flat()]);
    const gesehen = new Set([p.say.toLowerCase()]);
    return mische(pool).filter(x => {
      const laut = x.say.toLowerCase();
      if (weg.has(x.de) || gesehen.has(laut)) return false;
      gesehen.add(laut);
      return true;
    }).slice(0, n);
  };

  /* Ablauf einer Lektion: immer zwei Sätze kennenlernen, gleich anwenden, am Ende alles mischen */
  function planLektion(land, l) {
    const alle = inhalt(land, l), plan = [];
    if (l.zahlen) {
      [alle.slice(0, 5), alle.slice(5)].forEach((teil, t) => {
        plan.push({ art: 'zahlen', liste: teil, t: ZAHLTIPP[land][t] });
        const m = mische(teil);
        m.slice(0, 3).forEach(p => plan.push({ art: 'verstehen', p, pool: t ? alle : teil }));
        m.slice(3).forEach(p => plan.push({ art: 'sagen', p, pool: t ? alle : teil }));
      });
      plan.push({ art: 'lage', p: alle[1], text: 'Ihr bestellt Eiskaffee für euch beide. Wie viele?', pool: alle });
      plan.push({ art: 'paare', liste: mische(alle).slice(0, 5) });
      return plan;
    }
    for (let i = 0; i < alle.length; i += 2) {
      const paar = alle.slice(i, i + 2);
      paar.forEach(p => plan.push({ art: 'karte', p }));
      plan.push({ art: 'verstehen', p: paar[0], pool: alle });
      if (paar[1]) plan.push({ art: 'sagen', p: paar[1], pool: alle });
      if (i >= 2) plan.push({ art: 'sagen', p: alle[i - 2], pool: alle });
    }
    mische(alle.filter(p => p.b && p.b.length > 2)).slice(0, 2).forEach(p => plan.push({ art: 'bauen', p, pool: alle }));
    mische(l.lagen).slice(0, 3).forEach(([de, text, nicht]) => {
      const p = alle.find(x => x.de === de);
      if (p) plan.push({ art: 'lage', p, text, pool: alle.filter(x => !nicht.includes(x.de)) });
    });
    plan.push({ art: 'paare', liste: mische(alle).slice(0, 5) });
    return plan;
  }

  /* Auffrischen: die wackligsten Sätze zuerst, bei Gleichstand die ältesten */
  function planFrisch(land) {
    const { stand } = lies(), alle = gelernt(land);
    const reihe = alle.slice().sort((a, b) => {
      const [fa, ta] = stand[land + ':' + a.de], [fb, tb] = stand[land + ':' + b.de];
      return fa - fb || ta - tb;
    }).slice(0, 8);
    const arten = ['sagen', 'verstehen'];
    const plan = mische(reihe).map((p, i) => {
      const pool = alle.filter(x => !!x.zahl === !!p.zahl);
      return p.b && p.b.length > 2 && i % 3 === 2 ? { art: 'bauen', p, pool } : { art: arten[i % 2], p, pool: pool.length > 3 ? pool : LEKTIONEN.filter(l => !l.zahlen === !p.zahl).flatMap(l => inhalt(land, l)) };
    });
    plan.push({ art: 'paare', liste: reihe.slice(0, 5) });
    return plan;
  }

  const KREUZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg>';
  const TON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5ZM15.5 9a4.5 4.5 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  class Kurs extends Basis {
    static observedAttributes = ['land'];
    static stil = `
      .buehne{max-width:620px;margin:0 auto;padding:0 0 12px}
      .auftakt{margin:18px 0 6px}.auftakt p{margin-top:8px;color:var(--leise)}
      .weg{margin-top:8px}
      .weg li{display:grid;grid-template-columns:64px 1fr auto;align-items:center;gap:4px 16px;padding:14px 0;border-top:1px solid var(--linie)}
      .weg li:first-child{border-top:2px solid var(--kohle)}
      .weg .holz{width:60px}
      .weg .offen .f{display:none}.weg .offen .l{stroke:#8b8177}.weg .offen .k{fill:#8b8177}.weg .offen .rot{stroke:#8b8177}
      .weg h4{font-size:20px}
      .weg p{font-size:15.5px;line-height:1.4;color:var(--leise);margin-top:3px}
      .weg button{min-width:92px;min-height:46px;padding:8px 14px;border-radius:6px;text-align:center;font-weight:600;border:1.5px solid var(--petrol);color:var(--petrol)}
      .weg .dran button{background:var(--petrol);color:#fff}
      .weg .ok{display:inline-flex;align-items:center;gap:6px;color:var(--petrol);font-weight:600}.ok svg{width:18px;height:18px}
      .mehr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}
      .mehr button{font-size:16px}
      .klang{margin-top:26px;border-top:2px solid var(--kohle)}
      .klang summary{min-height:56px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;font:400 20px/1.2 var(--titel);color:var(--petrol);list-style:none}
      .klang summary::-webkit-details-marker{display:none}
      .klang summary::after{content:"";width:9px;height:9px;margin:0 5px 4px 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}
      .klang[open] summary::after{transform:translateY(5px) rotate(225deg)}
      .toene{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0}
      .toene button{padding:10px 10px 12px;border:1.5px solid var(--linie);border-radius:6px;background:#fff;line-height:1.3}
      .toene svg{display:block;width:100%;max-width:74px;height:auto;margin-bottom:4px}
      .toene path{fill:none;stroke:var(--rot);stroke-width:3.5;stroke-linecap:round}
      .toene b{display:block;font:500 23px/1.3 ${SCHRIFT}}
      .toene span{display:block;font-size:14.5px}.toene .leise{font-size:14px}
      .toene button.an{border-color:var(--rot)}.toene .an path{stroke-dasharray:90;animation:zieh .8s ease-out}
      @keyframes zieh{from{stroke-dashoffset:90}to{stroke-dashoffset:0}}
      .laute{margin-top:14px}.laute li{display:grid;grid-template-columns:108px 1fr;gap:12px;padding:8px 0;border-top:1px solid var(--linie);font-size:16px}.laute b{color:var(--petrol)}
      .klang p+p,.laute+p{margin-top:12px}
      .fuss{margin-top:22px;font-size:15px;color:var(--leise)}.fuss a{color:var(--petrol)}

      dialog.kurs{width:100vw;height:100dvh;overflow:hidden}
      .rahmen{height:100%;display:flex;flex-direction:column;max-width:620px;margin:0 auto}
      .oben{flex:none;display:flex;align-items:center;gap:12px;padding:calc(8px + env(safe-area-inset-top)) 22px 8px 12px}
      .oben .zu{margin:0}
      .balken{flex:1;height:8px;border-radius:4px;background:#e6e1d5;overflow:hidden}.balken i{display:block;height:100%;width:0;border-radius:4px;background:var(--rot);transition:width .35s ease}
      .mitte{flex:1;overflow:auto;overscroll-behavior:contain;padding:14px 22px 22px;display:flex;flex-direction:column}
      .mitte>*{flex:none}
      .unten{flex:none;padding:14px 22px calc(18px + env(safe-area-inset-bottom));border-top:1px solid var(--linie)}
      .unten.gut{background:#e1eee6;border-color:#c3dacb}.unten.falsch{background:#ffead9;border-color:#f0cfb4}
      .urteil{margin-bottom:12px}.urteil b{display:block;font:400 22px/1.2 var(--titel);color:var(--petrol)}.falsch .urteil b{color:var(--rot)}
      .urteil span{display:block;margin-top:4px}
      .frage{font:400 25px/1.25 var(--titel);letter-spacing:-.02em;color:var(--petrol);text-wrap:balance}
      .auftrag{color:var(--leise);margin-bottom:6px;font-size:16px}
      .karte{margin:auto 0;padding:6px 0}
      .karte .de{font:400 25px/1.25 var(--titel);color:var(--petrol)}
      .wort{margin:20px 0 0}
      .wort .gross{display:block;font:600 clamp(30px,9.4vw,42px)/1.3 ${SCHRIFT};overflow-wrap:anywhere;text-wrap:balance}
      .wort .klein{display:block;margin-top:6px;font:500 22px/1.45 ${SCHRIFT};color:var(--petrol)}
      .wort .schrift{display:block;margin-bottom:8px;font:500 27px/1.55 ${SCHRIFT};color:var(--petrol)}
      .hoer{display:inline-flex;align-items:center;gap:8px;min-height:46px;margin-top:14px;padding:8px 16px;border:1.5px solid var(--petrol);border-radius:6px;color:var(--petrol);font-weight:600}.hoer svg{width:20px;height:20px}
      .teile{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
      .teile li{padding:8px 12px 9px;border-radius:6px;background:#f0ece2;line-height:1.3}
      .teile b{display:block;font-size:17px}.teile span{display:block;font-size:14.5px;color:var(--leise)}
      .tipp{margin-top:22px;padding-left:14px;border-left:4px solid var(--gelb)}
      .wahl{display:grid;gap:10px;margin-top:20px}
      .wahl button{min-height:64px;padding:12px 16px;border:1.5px solid #cfc8b9;border-radius:8px;background:#fff;line-height:1.35}
      .wahl b{display:block;font-size:19px}
      .wahl span{display:block;margin-top:2px;color:var(--leise);font:400 17px/1.45 ${SCHRIFT}}
      .wahl .gut,.paare .gut{border-color:var(--petrol);background:#e1eee6}.wahl .falsch{border-color:var(--rot);background:#ffead9}
      .wahl .matt{opacity:.45}
      .wahl.zahl{grid-template-columns:1fr 1fr}.wahl.zahl b{font:400 30px/1.2 var(--titel);text-align:center}
      .platz{display:flex;flex-wrap:wrap;gap:8px;min-height:74px;margin-top:20px;padding:8px 0;border-bottom:2px solid var(--kohle)}
      .steine{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
      .stein{min-height:58px;padding:8px 14px;border:1.5px solid #cfc8b9;border-bottom-width:3px;border-radius:8px;background:#fff;line-height:1.3}
      .stein b{display:block;font-size:18px}.stein span{display:block;color:var(--leise);font:400 15px/1.45 ${SCHRIFT}}
      .stein[disabled]{opacity:.25}
      .paare{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}
      .paare button{width:100%;height:100%;min-height:66px;padding:8px 12px;border:1.5px solid #cfc8b9;border-radius:8px;background:#fff;font-weight:600;line-height:1.3;font-size:16.5px;overflow-wrap:break-word}
      .paare ul{display:grid;gap:10px;grid-auto-rows:1fr}.paare .an{border-color:var(--gelb);background:#fdf3da}
      .paare .weg2{opacity:.4}.wackel{animation:wackel .32s}
      @keyframes wackel{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
      .zliste{margin-top:18px}.zliste li{display:grid;grid-template-columns:54px 1fr;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--linie)}
      .zliste .z{font:400 34px/1 var(--titel);font-variant-numeric:tabular-nums}.zliste b{display:block;font-size:21px}.zliste span{font:400 17px/1.5 ${SCHRIFT};color:var(--leise)}
      .ende{margin:auto 0;text-align:center}.ende .holz{width:150px;margin:0 auto 20px}.ende p{margin-top:10px}
      .ende ul{margin-top:20px;text-align:left}.ende li{display:flex;justify-content:space-between;gap:4px 16px;padding:10px 0;border-top:1px solid var(--linie)}.ende li b{text-align:right;color:var(--petrol)}
      .unten .zwei{display:grid;grid-template-columns:auto 1fr;gap:10px}.unten .zwei .leer{min-height:52px}
      .rolle{font:400 23px/1.3 var(--titel);color:var(--petrol)}
      @media (max-height:620px){.wort{margin-top:12px}.teile,.tipp{margin-top:14px}}
    `;

    get land() { const a = this.getAttribute('land'); return LAENDER[a] ? a : store.get('land', 'vn'); }
    attributeChangedCallback() { if (this.isConnected) this.zeige(); }
    connectedCallback() { super.connectedCallback(); W.stimmenLaden(); }

    /* ---- Übersicht ---- */

    zeige() {
      const land = this.land, { stand, fertig } = lies();
      const alle = LEKTIONEN.flatMap(l => inhalt(land, l));
      const kann = alle.filter(p => stand[land + ':' + p.de]).length;
      const dran = LEKTIONEN.find(l => !fertig[land + ':' + l.id]);
      const k = KLANG[land];
      this.male('<div class="auftakt"><h3>' + (!kann ? 'Ein kleiner Kurs für den Flug' : dran ? 'Schön, dass ihr weitermacht' : 'Alle Lektionen geschafft') + '</h3><p>' +
        (kann ? kann + ' von ' + alle.length + ' Wörtern und Sätzen kennt ihr schon. ' + (dran ? '' : 'Zwischendurch auffrischen genügt.') : 'Sieben Lektionen zu je drei Minuten. Nur das, was man wirklich braucht. Geht auch im Flugmodus.') + '</p></div>' +
        '<ol class="weg">' + LEKTIONEN.map(l => {
          const ok = fertig[land + ':' + l.id];
          return '<li class="' + (ok ? 'ok1' : 'offen') + (l === dran ? ' dran' : '') + '">' + motiv(l.motiv[land]) + '<div><h4>' + l.titel + '</h4><p>' + (ok ? '<span class="ok">' + HAKEN + 'Geschafft</span>' : l.kurz) + '</p></div><button data-l="' + l.id + '" aria-label="' + esc(l.titel) + (ok ? ' wiederholen' : ' starten') + '">' + (ok ? 'Nochmal' : 'Los') + '</button></li>';
        }).join('') + '</ol>' +
        '<div class="mehr"><button class="leer" data-frisch' + (kann < 4 ? ' disabled style="opacity:.45"' : '') + '>Auffrischen</button><button class="leer" data-zwei>Zu zweit üben</button></div>' +
        (kann < 4 ? '<p class="fuss">Auffrischen geht nach der ersten Lektion.</p>' : '') +
        '<details class="klang"><summary>' + k.titel + '</summary><p>' + k.text + '</p>' +
        (k.toene ? '<div class="toene">' + k.toene.map(([w, de, wie, d], i) => '<button data-ton="' + i + '"><svg viewBox="0 0 60 42" aria-hidden="true"><path d="' + d + '"/></svg><b lang="vi">' + w + '</b><span>' + de + '</span><span class="leise">' + wie + '</span></button>').join('') + '</div>' : '') +
        '<ul class="laute">' + k.laute.map(([a, b]) => '<li><b>' + a + '</b><span>' + b + '</span></li>').join('') + '</ul><p>' + k.mehr + '</p></details>' +
        '<p class="fuss">Die Aussprache ist an deutsches Lesen angenähert. ' + (land === 'vn' ? 'Im Norden und Süden klingt manches anders.' : 'Die Sätze sind mit mehreren Sprachführern abgeglichen, aber nicht von Muttersprachlern geprüft.') + '</p>');
      this.beiKlick('[data-l]', el => this.starte(LEKTIONEN.find(l => l.id === el.dataset.l)));
      this.beiKlick('[data-frisch]', () => this.uebe(planFrisch(land), null));
      this.beiKlick('[data-zwei]', () => this.zuZweit());
      this.beiKlick('[data-ton]', el => {
        this.$$('.an').forEach(x => x.classList.remove('an'));
        void el.offsetWidth;
        el.classList.add('an');
        W.sprich(k.toene[el.dataset.ton][0], 'vi-VN');
      });
    }

    starte(l) { this.uebe(planLektion(this.land, l), l); }

    rahmen() {
      const d = this.dialog('<div class="rahmen"><div class="oben"><button class="zu" data-zu aria-label="Beenden">' + KREUZ + '</button><div class="balken" aria-hidden="true"><i></i></div></div><div class="mitte" tabindex="-1"></div><div class="unten"></div></div>', 'kurs');
      d.addEventListener('close', () => { W.still(); if (this.isConnected) this.zeige(); });
      const q = s => d.querySelector(s);
      return {
        d,
        fortschritt: x => { q('.balken i').style.width = Math.round(x * 100) + '%'; },
        mitte: html => { q('.mitte').innerHTML = html; q('.mitte').scrollTop = 0; q('.mitte').focus({ preventScroll: true }); },
        unten: (html, klasse) => { q('.unten').className = 'unten ' + (klasse || ''); q('.unten').innerHTML = html; },
        $: q, $$: s => [...d.querySelectorAll(s)]
      };
    }

    /* Vietnamesisch liest man mit, bei Khmer und Laotisch steht die Aussprache groß */
    wort(p) {
      const land = this.land, l = { vn: 'vi', kh: 'km', la: 'lo' }[land];
      return land === 'vn'
        ? '<p class="wort"><span class="gross" lang="vi">' + esc(p.local) + '</span><span class="klein">' + esc(p.say) + '</span></p>'
        : '<p class="wort"><span class="schrift" lang="' + l + '">' + esc(p.local) + '</span><span class="gross">' + esc(p.say) + '</span></p>';
    }
    zeilen(say, local) {
      const l = { vn: 'vi', kh: 'km', la: 'lo' }[this.land];
      return this.land === 'vn' ? '<b lang="vi">' + esc(local) + '</b><span>' + esc(say) + '</span>' : '<b>' + esc(say) + '</b><span lang="' + l + '">' + esc(local) + '</span>';
    }
    get locale() { return ((window.WORDS || {})[this.land] || {}).locale || ''; }
    hoer() { return W.stimme(this.locale) ? '<button class="hoer" data-hoer>' + TON + 'Anhören</button>' : ''; }

    /* ---- Lektion ---- */

    uebe(plan, lektion) {
      const r = this.rahmen(), land = this.land;
      const gesehen = new Map();
      let i = 0;
      const weiter = () => { i++; zeig(); };
      const zeig = () => {
        r.fortschritt(i / plan.length);
        if (i >= plan.length) return this.ende(r, lektion, [...gesehen.values()]);
        const s = plan[i];
        if (s.p) gesehen.set(s.p.de, s.p);
        this[s.art](r, s, weiter, (p, gewusst) => {
          merke(land, p.de, gewusst);
          /* Was daneben ging, kommt vor der letzten Übung noch einmal */
          if (!gewusst && !s.nochmal) plan.splice(Math.max(i + 1, plan.length - 1), 0, { art: 'sagen', p, pool: s.pool, nochmal: true });
        });
        const h = r.$('[data-hoer]');
        if (h) h.addEventListener('click', () => W.sprich(s.p.local, this.locale));
      };
      zeig();
    }

    karte(r, { p }, weiter) {
      r.mitte('<div class="karte"><p class="de">' + esc(p.de) + '</p>' + this.wort(p) + this.hoer() +
        (p.b ? '<ul class="teile">' + p.b.map(([, say, de]) => '<li><b>' + esc(say) + '</b><span>' + esc(de) + '</span></li>').join('') + '</ul>' : '') +
        (p.t ? '<p class="tipp">' + esc(p.t) + '</p>' : '') + '</div>');
      r.unten('<button class="voll">Einmal laut gesagt, weiter</button>');
      r.$('.unten .voll').addEventListener('click', weiter);
    }

    zahlen(r, { liste, t }, weiter) {
      liste.forEach(p => merke(this.land, p.de, true));
      r.mitte('<p class="auftrag">Laut mitzählen</p><p class="frage">' + liste[0].de + ' bis ' + liste[liste.length - 1].de + '</p><ul class="zliste">' +
        liste.map(p => '<li><span class="z">' + p.de + '</span><div>' + this.zeilen(p.say, p.local + (p.zeichen ? '  ' + p.zeichen : '')) + '</div></li>').join('') + '</ul><p class="tipp">' + esc(t) + '</p>');
      r.unten('<button class="voll">Weiter</button>');
      r.$('.unten .voll').addEventListener('click', weiter);
    }

    urteil(r, p, gut, weiter) {
      const worte = gut ? ['Genau.', 'Sitzt.', 'Richtig.', 'So sagt man das.'] : ['Fast.', 'Noch nicht ganz.', 'Das üben wir noch einmal.'];
      r.unten('<div class="urteil" role="status"><b>' + worte[Math.floor(Math.random() * worte.length)] + '</b><span>' + esc(p.say) + ' <span class="sr">bedeutet</span><br>' + esc(p.de) + '</span></div><button class="voll' + (gut ? '' : ' rot') + '">Weiter</button>', gut ? 'gut' : 'falsch');
      const k = r.$('.unten .voll');
      k.addEventListener('click', weiter);
      k.focus({ preventScroll: true });
    }

    auswahl(r, p, liste, html, weiter, melde, klasse = '') {
      r.mitte(html + '<div class="wahl ' + klasse + '">' + liste.map((x, i) => '<button data-w="' + i + '">' + x.html + '</button>').join('') + '</div>');
      r.unten('<p class="leise">Tippt auf die passende Antwort.</p>');
      const knoepfe = r.$$('[data-w]');
      knoepfe.forEach(k => k.addEventListener('click', () => {
        const x = liste[+k.dataset.w], gut = x.p.de === p.de;
        knoepfe.forEach((b, i) => { b.disabled = true; b.classList.add(liste[i].p.de === p.de ? 'gut' : b === k ? 'falsch' : 'matt'); });
        melde(p, gut);
        this.urteil(r, p, gut, weiter);
      }));
    }

    verstehen(r, { p, pool }, weiter, melde) {
      const liste = mische([p, ...anders(p, pool, 3)]).map(x => ({ p: x, html: '<b>' + esc(x.de) + '</b>' }));
      this.auswahl(r, p, liste, '<p class="auftrag">Was bedeutet das?</p>' + this.wort(p) + '<div>' + this.hoer() + '</div>', weiter, melde, p.zahl ? 'zahl' : '');
    }

    sagen(r, { p, pool }, weiter, melde) {
      const liste = mische([p, ...anders(p, pool, 2)]).map(x => ({ p: x, html: this.zeilen(x.say, x.local) }));
      this.auswahl(r, p, liste, '<p class="auftrag">Wie sagt ihr das?</p><p class="frage">' + esc(p.de) + '</p>', weiter, melde);
    }

    lage(r, { p, pool, text }, weiter, melde) {
      const liste = mische([p, ...anders(p, pool, 2)]).map(x => ({ p: x, html: this.zeilen(x.say, x.local) }));
      this.auswahl(r, p, liste, '<p class="auftrag">Was sagt ihr?</p><p class="frage">' + esc(text) + '</p>', weiter, melde);
    }

    bauen(r, { p, pool }, weiter, melde) {
      const eigene = new Set(p.b.map(b => b[0].toLowerCase()));
      const fremd = mische(pool.filter(x => x.b && x.de !== p.de).flatMap(x => x.b)).filter(b => !eigene.has(b[0].toLowerCase())).slice(0, 2);
      const steine = mische([...p.b, ...fremd]);
      const gelegt = [];
      const stein = (b, attr) => '<button class="stein" ' + attr + '>' + this.zeilen(b[1], b[0]) + '</button>';
      r.mitte('<p class="auftrag">Baut den Satz</p><p class="frage">' + esc(p.de) + '</p><p class="leise">' + p.b.map(b => esc(b[2])).join(' · ') + '</p><div class="platz" aria-label="Euer Satz"></div><div class="steine">' + steine.map((b, i) => stein(b, 'data-st="' + i + '"')).join('') + '</div>');
      const male = () => {
        r.$('.platz').innerHTML = gelegt.map((n, i) => stein(steine[n], 'data-raus="' + i + '"')).join('');
        r.$$('[data-raus]').forEach(k => k.addEventListener('click', () => { gelegt.splice(+k.dataset.raus, 1); male(); }));
        r.$$('[data-st]').forEach(k => { k.disabled = gelegt.includes(+k.dataset.st); });
        const voll = gelegt.length === p.b.length;
        r.unten('<button class="voll"' + (voll ? '' : ' disabled style="opacity:.4"') + '>Prüfen</button>');
        r.$('.unten .voll').addEventListener('click', () => {
          const gut = gelegt.every((n, i) => steine[n][0].toLowerCase() === p.b[i][0].toLowerCase());
          r.$$('.stein').forEach(k => { k.disabled = true; k.style.opacity = k.dataset.raus ? 1 : .25; });
          melde(p, gut);
          this.urteil(r, p, gut, weiter);
        });
      };
      r.$$('[data-st]').forEach(k => k.addEventListener('click', () => { if (gelegt.length < p.b.length) { gelegt.push(+k.dataset.st); male(); } }));
      male();
    }

    paare(r, { liste }, weiter, melde) {
      const links = mische(liste), rechts = mische(liste), fehler = new Set();
      let wahl = null, offen = liste.length;
      r.mitte('<p class="auftrag">Zum Schluss</p><p class="frage">Was gehört zusammen?</p><div class="paare"><ul>' +
        links.map((p, i) => '<li><button data-a="' + i + '">' + esc(p.say) + '</button></li>').join('') + '</ul><ul>' +
        rechts.map((p, i) => '<li><button data-b="' + i + '">' + esc(p.de) + '</button></li>').join('') + '</ul></div>');
      r.unten('<p class="leise">Erst links, dann rechts tippen. Oder umgekehrt.</p>');
      const von = k => k.dataset.a !== undefined ? links[k.dataset.a] : rechts[k.dataset.b];
      r.$$('.paare button').forEach(k => k.addEventListener('click', async () => {
        if (wahl === k) { k.classList.remove('an'); wahl = null; return; }
        if (!wahl || (wahl.dataset.a !== undefined) === (k.dataset.a !== undefined)) {
          if (wahl) wahl.classList.remove('an');
          wahl = k; k.classList.add('an'); return;
        }
        const a = wahl; wahl = null; a.classList.remove('an');
        if (von(a).de === von(k).de) {
          [a, k].forEach(x => { x.disabled = true; x.classList.add('gut', 'weg2'); });
          if (!fehler.has(von(k).de)) melde(von(k), true);
          if (!--offen) {
            r.unten('<div class="urteil" role="status"><b>Alles beisammen.</b></div><button class="voll">Weiter</button>', 'gut');
            r.$('.unten .voll').addEventListener('click', weiter);
          }
        } else {
          fehler.add(von(a).de);
          [a, k].forEach(x => x.classList.add('wackel'));
          await warte(340);
          [a, k].forEach(x => x.classList.remove('wackel'));
        }
      }));
    }

    ende(r, lektion, liste) {
      const land = this.land;
      if (lektion) { const k = lies(); k.fertig[land + ':' + lektion.id] = true; store.set('kurs', k); }
      const { fertig } = lies();
      const naechste = lektion && LEKTIONEN.find(l => !fertig[land + ':' + l.id]);
      const zeigen = lektion ? inhalt(land, lektion) : liste;
      r.mitte('<div class="ende">' + motiv(lektion ? lektion.motiv[land] : 'lotus') + '<h3>' + (lektion ? esc(lektion.titel) + ': geschafft' : 'Frisch poliert') + '</h3><p>' + (lektion ? 'Das könnt ihr ab jetzt sagen:' : 'Diese Wörter sitzen wieder ein Stück besser:') + '</p><ul>' +
        zeigen.map(p => '<li><span>' + esc(p.de) + '</span><b>' + esc(p.say) + '</b></li>').join('') + '</ul></div>');
      r.unten(naechste ? '<div class="zwei"><button class="leer" data-zu>Genug für jetzt</button><button class="voll" data-n>Nächste Lektion</button></div>' : '<button class="voll" data-zu>Zur Übersicht</button>');
      const n = r.$('[data-n]');
      if (n) n.addEventListener('click', () => { r.d.close(); this.starte(naechste); });
    }

    /* ---- Zu zweit: vorsprechen und raten ---- */

    zuZweit() {
      const land = this.land, r = this.rahmen();
      const bekannt = gelernt(land).filter(p => !p.zahl);
      const runden = mische(bekannt.length >= 8 ? bekannt : inhalt(land, LEKTIONEN[0]).concat(inhalt(land, LEKTIONEN[1]))).slice(0, 8);
      const wer = hatNamen() ? namen() : ['Person 1', 'Person 2'];
      const punkte = [0, 0];
      let i = -1;
      const zeig = () => {
        r.fortschritt(Math.max(0, i) / runden.length);
        if (i < 0) {
          r.mitte('<div class="karte"><p class="de">Eine spricht, einer rät</p><p style="margin-top:14px">Wer das Handy hält, liest den Satz vor. Der oder die andere schaut weg und sagt, was er bedeutet. Dann wandert das Handy weiter.</p><p class="tipp">Im Flugzeug ist Flüstern erlaubt. Es macht die Sache nur lustiger.</p></div>');
          r.unten('<button class="voll">' + esc(wer[0]) + ' beginnt</button>');
        } else if (i >= runden.length) {
          const [a, b] = punkte;
          r.mitte('<div class="ende">' + motiv('lampion') + '<h3>' + (a === b ? 'Unentschieden' : esc(wer[a > b ? 0 : 1]) + ' hat das bessere Ohr') + '</h3><p>' + esc(wer[0]) + ': ' + a + ' · ' + esc(wer[1]) + ': ' + b + '</p></div>');
          r.unten('<div class="zwei"><button class="leer" data-zu>Fertig</button><button class="voll" data-neu>Noch eine Runde</button></div>');
          r.$('[data-neu]').addEventListener('click', () => { r.d.close(); this.zuZweit(); });
          return;
        } else {
          const p = runden[i], spricht = i % 2, raet = 1 - spricht;
          r.mitte('<p class="auftrag">' + (i + 1) + ' von ' + runden.length + '</p><p class="rolle">' + esc(wer[spricht]) + ' liest vor, ' + esc(wer[raet]) + ' rät</p><div class="karte">' + this.wort(p) + this.hoer() + '<p class="tipp">Gesucht ist: <b>' + esc(p.de) + '</b></p></div>');
          r.unten('<div class="zwei"><button class="leer" data-p="0">Nicht erraten</button><button class="voll" data-p="1">Erraten</button></div>');
          r.$$('[data-p]').forEach(k => k.addEventListener('click', () => { punkte[raet] += +k.dataset.p; merke(land, p.de, k.dataset.p === '1'); i++; zeig(); }));
          const h = r.$('[data-hoer]');
          if (h) h.addEventListener('click', () => W.sprich(p.local, this.locale));
          return;
        }
        r.$('.unten .voll').addEventListener('click', () => { i++; zeig(); });
      };
      zeig();
    }
  }

  window.REISE_KURS.test = { planLektion, planFrisch, inhalt, anders, KLANG, ZAHLTIPP, NAH };
  if (!customElements.get('reise-kurs')) customElements.define('reise-kurs', Kurs);
})();
