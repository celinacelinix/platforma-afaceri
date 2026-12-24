# Panoul de conținut

Panoul este o pagină privată în contul Claude (sursa: `panou/index.html`), nu face parte din site. Datele se salvează acolo, colecția `domenii`.

Slug: `5e9c6cd0-0119-4794-a8fe-e6d1a482d8bb`

Când se cere „Publică din panou: X”:
1. Citește documentul din `domenii` și pune-l în `documente.json` ca `{ "<id>": {...} }`.
2. `node scripts/admin/aplica.js documente.json <id>` verifică datele și scrie `configs/continut.json`.
3. tsc, build, probă la 390 px pe `/?tip=<id>`, apoi merge și push.
4. Pune `admin: "publicat"` pe documentul din panou.

Când se schimbă textele sau cifrele din cod, `baza.json` se reface cu `exporta-baza.ts` și `aduna-texte.js`, apoi se actualizează panoul.
