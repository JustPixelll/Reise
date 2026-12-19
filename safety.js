// Stand 19.12.2026. Nur lokale Kurzwahlen oder internationale Nummern.
// Kurzwahlen je Land zuerst. Konsularischer 24h-Dienst unter at.
window.SAFETY = {
  vn: {
    numbers: [
      { label: 'Rettung', tel: '115', note: 'Medizinischer Notfall in Vietnam' },
      { label: 'Polizei', tel: '113', note: 'Gefahr oder Straftat' },
      { label: 'Feuerwehr', tel: '114', note: 'Brand oder technische Rettung' },
      { label: 'Katastrophenschutz', tel: '112', note: 'Landesweit bei Unglücken und Naturkatastrophen' },
      { label: 'Hanoi · Notfallklinik', tel: '+84944431919', note: 'Family Medical Practice · privat, 24 Stunden' },
      { label: 'Saigon · Notfallklinik', tel: '+842837449000', note: 'Family Medical Practice · privat, 24 Stunden' },
      { label: 'Österr. Botschaft Hanoi', tel: '+84903424443', note: 'Nur für konsularische Notfälle außerhalb der Amtszeiten' }
    ],
    advice: [
      'Bittet bei Sprachproblemen die Reiseleitung oder Rezeption um Hilfe. Auf dem Schiff sofort die Crew verständigen.',
      'Pass oder Wertsachen verloren? Meldet den Verlust gleich bei der Polizei am Ort des Vorfalls, noch vor der Weiterreise.',
      'Bei Passverlust die Botschaft kontaktieren. Für die Ausreise mit einem österreichischen Notpass ist zusätzlich ein Ausreisevisum nötig.'
    ],
    sources: [
      { title: 'BMEIA · Reisehinweise Vietnam', url: 'https://www.bmeia.gv.at/reise-services/reiseinformation/land/vietnam' },
      { title: 'Ho-Chi-Minh-Stadt · Notrufnummern', url: 'https://hello.hochiminhcity.gov.vn/en/help' },
      { title: 'Vietnam · Katastrophenschutz', url: 'https://en.mae.gov.vn/hotline-to-receive-disaster-and-emergency-reports-nationwide-9018.htm' },
      { title: 'Family Medical Practice · Notdienste', url: 'https://www.vietnammedicalpractice.com/locations/ha-noi/hanoi/' },
      { title: 'Österreichische Botschaft Hanoi', url: 'https://www.bmeia.gv.at/oeb-hanoi' }
    ]
  },
  kh: {
    numbers: [
      { label: 'Rettung', tel: '119', note: 'Medizinischer Notfall in Kambodscha' },
      { label: 'Polizei', tel: '117', note: 'Gefahr oder Straftat' },
      { label: 'Feuerwehr', tel: '118', note: 'Brand' },
      { label: 'Siem Reap · Notaufnahme', tel: '+85563761888', note: 'Royal Angkor International Hospital · 24 Stunden' },
      { label: 'Polizei für Reisende', tel: '+855312012345', note: 'Hotline für ausländische Gäste · 24 Stunden' },
      { label: 'Österr. Botschaft Bangkok', tel: '+66819036516', note: 'Für Kambodscha · nur konsularische Notfälle außerhalb der Amtszeiten' }
    ],
    advice: [
      'Das BMEIA warnt vor Reisen in den 50 km breiten Grenzstreifen zu Thailand. Prüft vor Ausflügen die aktuelle Lage.',
      'Auch in der Provinz Siem Reap besteht abseits der erschlossenen Wege Minengefahr. Bleibt auf den markierten Wegen und nutzt ortskundige Guides.',
      'Bei einem Klinikaufenthalt möglichst früh die Notfallzentrale der Reiseversicherung kontaktieren.'
    ],
    sources: [
      { title: 'BMEIA · Reisehinweise Kambodscha', url: 'https://www.bmeia.gv.at/reise-services/reiseinformation/land/kambodscha' },
      { title: 'Kambodschas Telekombehörde · Notrufe', url: 'https://www.trc.gov.kh/en/resources/emergency-numbers/' },
      { title: 'Royal Angkor · Notaufnahme', url: 'https://www.royalangkorhospital.com/center-and-clinic/38' },
      { title: 'Österreichische Botschaft Bangkok', url: 'https://www.bmeia.gv.at/oeb-bangkok' }
    ]
  },
  la: {
    numbers: [
      { label: 'Rettung', tel: '1195', note: 'Medizinischer Notfall in Laos' },
      { label: 'Polizei', tel: '1191', note: 'Gefahr oder Straftat' },
      { label: 'Feuerwehr', tel: '1190', note: 'Brand' },
      { label: 'Luang Prabang · Notaufnahme', tel: '+856305715738', note: 'Provincial Hospital, Ban Phoumok · 24 Stunden, mit Rettungsdienst' },
      { label: 'Österr. Botschaft Bangkok', tel: '+66819036516', note: 'Für Laos · nur konsularische Notfälle außerhalb der Amtszeiten' }
    ],
    advice: [
      'Kurzwahlen können unbeantwortet bleiben. Bittet sofort auch die Rezeption oder Reiseleitung um Hilfe. In Luang Prabang könnt ihr die Notaufnahme direkt anrufen.',
      'Österreichischen Pass verloren? Erstattet Anzeige bei der nächsten regulären Polizeistelle. Die Touristenpolizei kann diese Meldung nicht übernehmen. Kontaktiert die Botschaft in Bangkok.',
      'Bleibt auf markierten Wegen. Abseits davon können Minen liegen. Plant Überlandfahrten bei Tageslicht.'
    ],
    sources: [
      { title: 'BMEIA · Reisehinweise Laos', url: 'https://www.bmeia.gv.at/reise-services/reiseinformation/land/laos' },
      { title: 'Laos · Ministerium für öffentliche Sicherheit', url: 'https://laosecurity.gov.la/?page_id=2739' },
      { title: 'Britische Botschaft · Kliniken in Laos', url: 'https://www.gov.uk/government/publications/laos-list-of-medical-facilities/list-of-medical-facilities-practitioners-in-laos' },
      { title: 'Britisches Außenministerium · Erreichbarkeit', url: 'https://www.gov.uk/foreign-travel-advice/laos/safety-and-security' },
      { title: 'Österreichische Botschaft Bangkok', url: 'https://www.bmeia.gv.at/oeb-bangkok' }
    ]
  },
  at: {
    numbers: [
      { label: 'Außenministerium Wien', tel: '+435011504411', note: '24 Stunden für Österreicherinnen und Österreicher in Not im Ausland' }
    ],
    advice: [
      'Bei akuter Gefahr zuerst den örtlichen Notruf wählen. Nennt den genauen Standort, was passiert ist und wie viele Menschen Hilfe brauchen.',
      'Für die Botschaft Namen, Rückrufnummer und Aufenthaltsort bereithalten. Bei Passverlust eine schriftliche Anzeige der Polizei besorgen.'
    ],
    sources: [
      { title: 'BMEIA · 24-Stunden-Notruf', url: 'https://www.bmeia.gv.at/servicenummern' },
      { title: 'BMEIA · Hilfe im Notfall', url: 'https://www.bmeia.gv.at/reise-services/auslandsservice/notfalltipps' },
      { title: 'BMEIA · Zuständigkeit für Laos und Kambodscha', url: 'https://www.bmeia.gv.at/oeb-bangkok/ueber-uns/amtsbereich' }
    ]
  }
};
