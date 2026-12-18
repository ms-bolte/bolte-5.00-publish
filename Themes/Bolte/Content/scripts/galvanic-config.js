// galvanic-config.js

const standardDefinitions = {
  BOLT: [
    "MBN 10105", "DIN 6921", "EN 1665", "ISO 4162", "88913", "88933",
    "DIN 601", "ISO 4016", "DIN 931", "ISO 4014", "DIN 933", "ISO 4017",
    "DIN 960", "ISO 8765", "DIN 961", "ISO 8676", "DIN 444", "DIN 580",
    "89601", "DIN 7969", "DIN 7990", "DIN 7964", "DIN 2510", "DIN 404",
    "DIN 3570", "ISO 7380-1", "ISO 7380-2", "ISO 12474", "DIN 912",
    "ISO 4762", "88912", "DIN 7984", "DIN 6912", "ISO 10642", "DIN 7991",
    "ISO 14579", "ISO 14581", "DIN 261", "DIN 480", "DIN 479", "DIN 478",
    "DIN 186", "DIN 22424", "DIN 787", "DIN 608", "DIN 605", "DIN 603",
    "DIN 607", "ISO 8677", "DIN 604", "DIN 464", "DIN 653", "DIN 84",
    "ISO 1207", "88107", "DIN 921", "DIN 920", "ISO 7045", "DIN 85",
    "ISO 1580", "DIN 7985", "ISO 14583", "DIN 965", "DIN 963", "ISO 2009",
    "DIN 966", "ISO 2010", "ISO 7047", "ISO 7046"
  ],

  MOETRIK: [
    "DIN 1479", "84032", "DIN 928", "DIN 929", "DIN 577", "88109",
    "DIN 562", "DIN 6923", "EN 1663", "EN 1661", "88087", "DIN 6924",
    "ISO 10512", "DIN 982", "ISO 7040", "DIN 6330", "DIN 6925",
    "ISO 7042", "DIN 980", "EN 14399-4", "DIN 439", "ISO 4035",
    "DIN 937", "DIN 979", "DIN 6334", "DIN 28129", "88934", "DIN 985",
    "ISO 10511", "EN 1664", "DIN 981", "ISO 8673", "DIN 6331",
    "DIN 546", "DIN 555", "DIN 934", "ISO 10513", "ISO 4032",
    "DIN 74361", "ISO 4033", "DIN 917", "DIN 508", "DIN 986",
    "DIN 1587", "DIN 80705", "ISO 8675", "DIN 936", "DIN 315",
    "88215", "DIN 582"
  ],

  GEVINDSTANG: [
    "DIN 975", "DIN 976", "DIN 976-1"
  ],

  SKIVE: [
    "DIN 7349", "DIN 1440", "DIN 6340", "DIN 433", "DIN 125",
    "ISO 7089", "ISO 7092", "ISO 7094", "ISO 7091", "DIN 126",
    "88104", "DIN 9021", "ISO 7093", "DIN 137", "DIN 127",
    "DIN 128", "DIN 7980", "DUB 74361", "DIN 6796", "DIN 2093",
    "EN 16983", "DIN 6917", "DIN 6918", "DIN 435", "DIN 434",
    "DIN 470", "DIN 7603", "89184", "ISO 7090", "EN 14399-6",
    "DIN 7989", "ISO 8738", "DIN 1441", "DIN 436", "DIN 440",
    "DIN 1052", "DIN 988", "DIN 3568"
  ]
};

const validAssemblyPairs = {
  BOLT: ["MOETRIK", "SKIVE"],
  GEVINDSTANG: ["MOETRIK", "SKIVE"],
  MOETRIK: ["BOLT", "GEVINDSTANG", "SKIVE"],
  SKIVE: ["BOLT", "GEVINDSTANG", "MOETRIK"]
};

const surfaceDefinitions = {
  ZINK: [
    "Elforzinket",
    "Elforzinket (120 timer)",
    "Elforzinket (264 timer)",
    "Varmforzinket",
    "Zinkflake Behandlet"
  ],
  UBEHANDLET: [
    "Ubehandlet"
  ]
};

const materialDefinitions = {
  STAAL: [
    "Stål",
    "Fjederstål"
  ],
  RUSTFRI: [
    "Rustfri",
    "Rustfri-Syrefast",
    "A2",
    "A2-70",
    "A4",
    "A4-70",
    "A4-80",
    "Duplex",
    "Super Duplex"
  ],
  KOBBER: [
    "Messing",
    "Kobber"
  ],
  ALUMINIUM: [
    "Aluminium"
  ],
  PLAST: [
    "Plastik PA",
    "Polyamid",
    "Plastik PA (Polyamid)"
  ]
};

const galvanicPriority = {
  ZINK: 20,
  ALUMINIUM: 30,
  STAAL: 40,
  KOBBER: 70,
  RUSTFRI: 80,
  PLAST: 0
};

const riskMatrix = {
  "ZINK:RUSTFRI": "MEDIUM",
  "ZINK:KOBBER": "HIGH",
  "ALUMINIUM:RUSTFRI": "HIGH",
  "ALUMINIUM:KOBBER": "HIGH",
  "STAAL:RUSTFRI": "MEDIUM",
  "STAAL:KOBBER": "MEDIUM"
};

const specialRules = {
  "EN 14399-4": {
    note: "Møtrik må kun bruges sammen med EN 14399 boltserie"
  }
};
