export type Locale = "hu" | "en";

export const MESSAGES: Record<Locale, unknown> = {
  hu: {
    "site": {
      "name": "Petrik Lajos Két Tanítási Nyelvű Technikum",
      "description": "Vegyipari Környezetvédelmi és Informatikai Technikum a város szívében.",
      "logoAlt": "Petrik Logo"
    },
    "nav": {
      "eighthGraders": "Nyolcadikosoknak",
      "contact": "Kapcsolat",
      "staff": "Tanári kar",
      "substitutions": "Helyettesítés",
      "calendar": "Eseménynaptár",
      "timetable": "Órarend",
      "documents": "Dokumentumtár",
      "privacy": "Adatvédelem",
      "kreta": "Kréta",
      "mail": "Levelezés",
      "privacyNotice": "Adatkezelési tájékoztató",
      "openMenu": "Menü megnyitása"
    },
    "footer": {
      "schoolLine1": "Budapesti Műszaki SZC Petrik Lajos",
      "schoolLine2": "Két Tanítási Nyelvű Technikum",
      "omId": "OM azonosító: 203 058",
      "techCode": "Technikai kód: 520413",
      "address": "1146 Budapest, Thököly út 48–54.",
      "email": "info@petrik.hu",
      "copyright": "© 2026 Budapesti Műszaki SZC Petrik Lajos Két Tanítási Nyelvű Technikum · Minden jog fenntartva."
    },
    "home": {
      "eyebrow": "Budapesti Műszaki SZC · OM 203 058 · Budapest, XIV. kerület",
      "headline": "Több mint 140 éve az érték a mérték.",
      "lead": "Vegyipari, környezetvédelmi és informatikai képzés a főváros szívében – két tanítási nyelven, ipari partnerekkel és gyakorlatközeli projektekkel, nyolcadikosoktól a felnőttoktatásig.",
      "explore": "Képzéseink megismerése",
      "statYears": "Év szakmai hagyomány",
      "statStudents": "Diák a Petriken",
      "statBilingual": "Kéttannyelvű képzésben",
      "latestNews": "Aktuális hírek",
      "details": "Részletek →",
      "allNews": "Összes hír megtekintése →",
      "programmes": "Képzési kínálatunk",
      "programmesLead": "Vegyipar – a jövő a te kezedben. Környezetvédelem és vízügy – a jövőről te gondoskodsz. Informatika és távközlés – a jövő egy kattintásra tőled.",
      "chemistry": "Vegyipar",
      "chemistryText": "A jövő gyógyszeripari vagy vegyipari szakembereként szeretnél hozzájárulni ahhoz, hogy az emberiség leküzdhesse az őt sújtó betegségeket, járványokat vagy egyre környezetbarátabb technológiákkal tegye kényelmesebbé a mindennapi életet? Több mint 140 éves hagyományokra visszatekintő vegyészeti képzésünk, amelynek része a két tanítási nyelvű képzés is, csak rád vár!",
      "environment": "Környezetvédelem és vízügy",
      "environmentText": "Ha törődsz a környezeteddel, de szeretnél többet tenni a megóvásáért, akkor a környezetvédelmi szakirány az, ami neked való. A környezetvédelem hivatás és tudomány is egyben. Gyakorlati tudásalapú képzésünk garancia arra, hogy a jövő környezetvédelmi szakemberévé válhass.",
      "it": "Informatika és távközlés",
      "itText": "Informatikai szakirányunk képzései a jövő munkaerő-piacára készítik fel a tanulóinkat: gyakorlatorientált környezetben az elméleti, gyakorlati tantárgyakat az idegen nyelv tanulásával ötvözve olyan projektalapú oktatásban részesülhetsz, mely hidat képez a munka világa és az iskola között.",
      "learnMore": "Tudj meg róla többet →",
      "whyUs": "Miért jelentkezz hozzánk?",
      "reason1Title": "Több mint 140 éves iskola",
      "reason1Text": "Hagyományaink nagy múltra tekintenek vissza.",
      "reason2Title": "Izgalmas projektek és programok a 21. századi készségek fejlesztéséért",
      "reason2Text": "Híd az iskola és a munka világa között.",
      "reason3Title": "A szakképzést nemzetközi szintre emeljük",
      "reason3Text": "Erasmus és eTwinning projektek részese lehetsz.",
      "reason4Title": "Dinamikus együttműködés a pedagógusok és a tanulók között",
      "reason4Text": "Itt számít, mit gondolsz!",
      "reason5Title": "Pezsdítő sportélet",
      "reason5Text": "Sokféle sportprogramon vagy szakkörön kamatoztathatod az eddig elsajátított tudásod, vagy léphetsz a következő szintre.",
      "reason6Title": "Hogy egy igazi közösség tagjává válhass",
      "reason6Text": "Programok és hagyományok, amelyek közösséggé kovácsolják az iskolát.",
      "projectsTitle": "Partnerek, Projektek, Szakmai programok",
      "projectsLead": "Diákjaink nemzetközi cserekapcsolatokban, digitális projektekben és versenyeken vesznek részt – az iskola Örökös Ökoiskola címet visel.",
      "logoMupa": "MÜPA Partneriskola",
      "logoLanguageCert": "LanguageCert Partnerintézmény",
      "logoTempus": "Tempus Közalapítvány",
      "logoErasmus": "Erasmus+",
      "logoPenz7": "Pénz7 Iskola",
      "logoEtwinning": "eTwinning School",
      "logoDigitalis": "Digitális Témahét 2023",
      "logoCodeweek": "CodeWeek",
      "logoOtpFay": "OTP Fáy Alapítvány Partneriskola",
      "logoProsuli": "ProSuli",
      "partnersTitle": "Szakmai partnerek",
      "aboutTitle": "Rólunk – Aki Petrikes lesz…",
      "videoTitle": "Válaszd a Petriket!",
      "aboutText": "… részévé válik egy több mint 140 éve létező hagyománynak, amit a Petrik neve fémjelez. Aki Petrikes lesz, egy elfogadó, egymást támogató iskolai közösség tagja lesz. Aki Petrikes lesz, olyan szaktudást kap, amellyel könnyedén elhelyezkedhet a munka világában, hiszen a Petrik neve garancia a kiemelkedő szaktudásra. Ha Petrikes leszel, olyan életre szóló élményekkel fogsz gazdagodni, amelyekre mindig vidáman és szeretettel gondolsz majd vissza. Mire vársz még?",
      "counterStudents": "Diák",
      "counterTeachers": "Oktató",
      "counterClassrooms": "Tanterem",
      "counterLabs": "Labor",
      "counterGoal": "Cél"
    }
  },
  en: {
    "site": {
      "name": "Petrik Lajos Bilingual Technical School",
      "description": "Chemical, Environmental and IT technical school in the heart of the city.",
      "logoAlt": "Petrik Logo"
    },
    "nav": {
      "eighthGraders": "For 8th graders",
      "contact": "Contact",
      "staff": "Teaching staff",
      "substitutions": "Substitutions",
      "calendar": "Event calendar",
      "timetable": "Timetable",
      "documents": "Documents",
      "privacy": "Privacy",
      "kreta": "Kréta",
      "mail": "Webmail",
      "privacyNotice": "Privacy notice",
      "openMenu": "Open menu"
    },
    "footer": {
      "schoolLine1": "Budapest Technical VTC Petrik Lajos",
      "schoolLine2": "Bilingual Technical School",
      "omId": "OM ID: 203 058",
      "techCode": "Technical code: 520413",
      "address": "1146 Budapest, Thököly út 48–54, Hungary",
      "email": "info@petrik.hu",
      "copyright": "© 2026 Budapest Technical VTC Petrik Lajos Bilingual Technical School · All rights reserved."
    },
    "home": {
      "eyebrow": "Budapest Technical VTC · OM 203 058 · Budapest",
      "headline": "Over 140 years of value as the measure.",
      "lead": "Chemical industry, environmental and IT training in the heart of the capital – in two languages, with industry partners and hands-on projects, from 8th graders to adult education.",
      "explore": "Explore our programmes",
      "statYears": "Years of vocational tradition",
      "statStudents": "Students at Petrik",
      "statBilingual": "In bilingual education",
      "latestNews": "Latest news",
      "details": "Details →",
      "allNews": "View all news →",
      "programmes": "Our programmes",
      "programmesLead": "Chemical industry – the future is in your hands. Environmental protection and water management – you take care of the future. IT and telecommunications – the future is one click away.",
      "chemistry": "Chemical industry",
      "chemistryText": "As a future pharmaceutical or chemical industry professional, would you like to help humanity overcome diseases and epidemics, or make everyday life more comfortable with ever more environmentally friendly technologies? Our chemistry programme, with a tradition of more than 140 years and including a bilingual stream, is waiting for you!",
      "environment": "Environmental protection and water management",
      "environmentText": "If you care about the environment and want to do more to protect it, the environmental protection track is for you. Environmental protection is both a vocation and a science. Our practice-based training guarantees that you can become a future environmental professional.",
      "it": "IT and telecommunications",
      "itText": "Our IT track prepares students for the labour market of the future: in a practice-oriented environment, combining theoretical and practical subjects with foreign-language learning, you receive project-based education that bridges the world of work and the school.",
      "learnMore": "Learn more →",
      "whyUs": "Why apply to us?",
      "reason1Title": "A school with over 140 years of history",
      "reason1Text": "Our traditions have a long past.",
      "reason2Title": "Exciting projects and programmes to develop 21st-century skills",
      "reason2Text": "A bridge between school and the world of work.",
      "reason3Title": "We take vocational training to an international level",
      "reason3Text": "You can take part in Erasmus and eTwinning projects.",
      "reason4Title": "Dynamic cooperation between teachers and students",
      "reason4Text": "Here, what you think matters!",
      "reason5Title": "A lively sports life",
      "reason5Text": "Put your skills to use in a wide range of sports programmes and clubs, or step up to the next level.",
      "reason6Title": "So that you can become part of a real community",
      "reason6Text": "Programmes and traditions that forge the school into a community.",
      "projectsTitle": "Partners, Projects, Vocational programmes",
      "projectsLead": "Our students take part in international exchanges, digital projects and competitions – the school holds the title of Permanent Eco-School.",
      "logoMupa": "MÜPA Partner School",
      "logoLanguageCert": "LanguageCert Partner Institution",
      "logoTempus": "Tempus Public Foundation",
      "logoErasmus": "Erasmus+",
      "logoPenz7": "Money7 School",
      "logoEtwinning": "eTwinning School",
      "logoDigitalis": "Digital Theme Week 2023",
      "logoCodeweek": "CodeWeek",
      "logoOtpFay": "OTP Fáy Foundation Partner School",
      "logoProsuli": "ProSuli",
      "partnersTitle": "Professional partners",
      "aboutTitle": "About us – Whoever becomes a Petrik student…",
      "videoTitle": "Choose Petrik!",
      "aboutText": "… becomes part of a tradition that has existed for more than 140 years and is hallmarked by the Petrik name. Whoever becomes a Petrik student joins an accepting, mutually supportive school community. They gain professional skills that make it easy to find a job, because the Petrik name is a guarantee of outstanding expertise. If you become a Petrik student, you will be enriched with lifelong experiences you will always remember with joy and affection. What are you waiting for?",
      "counterStudents": "Students",
      "counterTeachers": "Teachers",
      "counterClassrooms": "Classrooms",
      "counterLabs": "Laboratories",
      "counterGoal": "Goal"
    }
  },
};

function lookup(tree: unknown, key: string): string | undefined {
  let node: unknown = tree;
  for (const part of key.split(".")) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  return typeof node === "string" ? node : undefined;
}

export function translator(locale: Locale) {
  const messages = MESSAGES[locale];
  return (key: string) => lookup(messages, key) ?? lookup(MESSAGES.hu, key) ?? key;
}

export const TRANSLATIONS: { hu: string; en: string }[] = [
  { hu: "bemutatkozas", en: "about-us" },
  { hu: "nyolcadikos", en: "admissions" },
  { hu: "elerhetoseg", en: "contact" },
];
