// DIBUAT OTOMATIS oleh uji/buat_data.mjs: hasil kode web, dipakai uji Flutter.

const acuanSholat = <String, List<int>>{
  "2026-12-26": [264, 723, 929, 1095, 1170],
  "2027-03-15": [289, 731, 916, 1095, 1163],
  "2027-06-21": [285, 724, 926, 1079, 1153],
  "2027-09-23": [274, 715, 903, 1078, 1146],
  "2028-02-29": [290, 735, 920, 1101, 1170],
};

const acuanHijriah = <String, String>{
  "2026-12-26": "17 Rajab 1448 H",
  "2027-02-08": "1 Ramadhan 1448 H",
  "2027-03-10": "2 Syawal 1448 H",
  "2027-08-01": "28 Safar 1449 H",
  "2028-01-01": "4 Sya'ban 1449 H",
};

const acuanAyat = <String, String>{
  "30:1": "An-Naba' 1",
  "30:345": "An-Nas 6",
  "29:150": "Nuh 27",
  "1:16": "Al-Baqarah 6",
  "1:179": "Al-Baqarah 88",
  "15:300": "Al-Kahf 74",
};

/// pilihan "Hari ini" 11 Jan 2027 menurut web: [ayat, doa, kalam]
const acuanHarian = [87, 47, 118];
const panjangHarian = [97, 174, 177];
