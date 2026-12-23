import comun from '@/configs/comun/taxe.json';

// Regim fiscal: se alege automat din venitul estimat, dar utilizatorul poate schimba orice.
export type SetariTaxe = {
  mod: 'auto' | 'manual';
  regim: 'micro' | 'profit';
  platitorTva: boolean;
  cotaTva: number;       // cota pe mancare / servicii (ex. 11)
  pondere21: number;     // % din vanzari la cota standard (alcool, racoritoare cu zahar)
  cotaImpozit: number;   // folosit doar in modul manual
};

export type TaxeEfective = {
  platitorTva: boolean; cotaTva: number; regim: 'micro' | 'profit'; cotaImpozit: number;
  venitAnualLei: number; venitAnualEur: number; pesteMicro: boolean; pesteTva: boolean;
  motive: string[];
};

export const TAXE_COMUN = comun;
export const SETARI_TAXE_IMPLICITE: SetariTaxe = {
  mod: 'auto', regim: 'profit', platitorTva: true,
  cotaTva: comun.tva.redus_horeca.valoare, pondere21: 10, cotaImpozit: comun.profit.cota.valoare,
};

export const cotaTvaMedie = (s: SetariTaxe) =>
  s.cotaTva * (1 - s.pondere21 / 100) + comun.tva.standard.valoare * (s.pondere21 / 100);

export function deriveazaTaxe(venitBrutLunar: number, s: SetariTaxe, angajati: number, cursEurRon: number): TaxeEfective {
  const cota = cotaTvaMedie(s);
  // cifra de afaceri pentru plafoane se socoteste fara TVA
  const lunarFaraTva = venitBrutLunar / (1 + cota / 100);
  const anual = lunarFaraTva * 12;
  const anualEur = cursEurRon > 0 ? anual / cursEurRon : 0;
  const plafonTva = comun.tva.plafon_scutire_lei.valoare;
  const plafonMicro = comun.micro.plafon_eur.valoare;
  const pesteTva = anual > plafonTva;
  const pesteMicro = anualEur > plafonMicro;
  const motive: string[] = [];
  let platitorTva: boolean; let regim: 'micro' | 'profit'; let cotaImpozit: number;

  if (s.mod === 'manual') {
    platitorTva = s.platitorTva; regim = s.regim; cotaImpozit = s.cotaImpozit;
    motive.push('Setări alese de tine.');
    if (!platitorTva && pesteTva) motive.push(`Atenție: venitul anual estimat depășește plafonul de ${plafonTva.toLocaleString('ro-RO')} lei, deci înregistrarea ca plătitor de TVA ar fi obligatorie.`);
    if (regim === 'micro' && pesteMicro) motive.push(`Atenție: venitul anual estimat depășește plafonul micro de ${plafonMicro.toLocaleString('ro-RO')} EUR. Peste plafon firma trece la impozit pe profit.`);
  } else {
    platitorTva = pesteTva;
    motive.push(pesteTva
      ? `Venitul anual estimat (${Math.round(anual).toLocaleString('ro-RO')} lei fără TVA) depășește plafonul de ${plafonTva.toLocaleString('ro-RO')} lei, deci ești plătitor de TVA.`
      : `Venitul anual estimat (${Math.round(anual).toLocaleString('ro-RO')} lei fără TVA) e sub plafonul de ${plafonTva.toLocaleString('ro-RO')} lei, deci poți fi neplătitor de TVA.`);
    if (!pesteMicro && angajati >= comun.micro.min_angajati.valoare) {
      regim = 'micro'; cotaImpozit = comun.micro.cota.valoare;
      motive.push(`Sub plafonul micro de ${plafonMicro.toLocaleString('ro-RO')} EUR și cu cel puțin un angajat: impozit micro ${cotaImpozit}% din venit.`);
    } else {
      regim = 'profit'; cotaImpozit = comun.profit.cota.valoare;
      motive.push(pesteMicro
        ? `Venitul anual estimat (${Math.round(anualEur).toLocaleString('ro-RO')} EUR) depășește plafonul micro de ${plafonMicro.toLocaleString('ro-RO')} EUR: impozit pe profit ${cotaImpozit}%.`
        : `Fără cel puțin un angajat nu se aplică regimul micro: impozit pe profit ${cotaImpozit}%.`);
    }
  }
  return { platitorTva, cotaTva: platitorTva ? cota : 0, regim, cotaImpozit, venitAnualLei: anual, venitAnualEur: anualEur, pesteMicro, pesteTva, motive };
}
