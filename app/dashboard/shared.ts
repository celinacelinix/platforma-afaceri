'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { Canale, normalizeazaCanale, aplicaCanale, livrari } from '@/lib/canale';
import { useState, useMemo, Suspense, useEffect, useRef, useCallback } from 'react';
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import engine from '@/engine/src/engine.js';
import verdict from '@/engine/src/verdict.js';
import config from '@/engine/configs/restaurant.test.json';
import Capitol, { FieldDef } from '../components/Capitol';
import Capitol2Ghidat from '../components/Capitol2Ghidat';

import {
  asambleazaCapitol1, asambleazaCapitol2, asambleazaCapitol3,
  asambleazaCapitol4, asambleazaCapitol5, asambleazaCapitol8, asambleazaCapitol10
} from '../../lib/asambleazaPlan';
import { createClient } from '@/lib/supabase';


import { StatusDot } from './Chrome';

const { calculeaza } = engine;
const { evalueazaVerdict } = verdict;

export const cap2Fields: FieldDef[] = [
  { id: 'concept', label: 'Descrie conceptul în 1-2 propoziții', type: 'textarea' },
  { id: 'clienti', label: 'Ce tip de clienți vizezi?', type: 'text' },
  { id: 'program', label: 'Care e programul de funcționare?', type: 'text' },
  { id: 'diferentiator', label: 'Ce te diferențiază de concurență?', type: 'textarea', aiPrompt: 'Idei diferențiatori' }
];

export const cap3Fields: FieldDef[] = [
  { id: 'trafic', label: 'Descrie zona și traficul pietonal', type: 'textarea' },
  { id: 'clienti', label: 'Cine sunt clienții tăi tipici?', type: 'text' },
  { id: 'teren', label: 'Ce ai observat la concurență pe teren?', type: 'textarea' }
];

export const cap4Fields: FieldDef[] = [
  { id: 'concurenti', label: 'Listează principalii concurenți', type: 'textarea' },
  { id: 'puncteSlabe', label: 'Care sunt punctele lor slabe?', type: 'textarea', aiPrompt: 'Sugerează puncte slabe tipice' },
  { id: 'diferentiere', label: 'Cum te diferențiezi față de fiecare?', type: 'textarea' }
];

export const cap5Fields: FieldDef[] = [
  { id: 'zi', label: 'Descrie o zi tipică de funcționare', type: 'textarea' },
  { id: 'ture', label: 'Cum organizezi turele de personal?', type: 'text' },
  { id: 'furnizori', label: 'Cine sunt furnizori principali?', type: 'text' },
  { id: 'riscuri', label: 'Care sunt riscurile operaționale principale?', type: 'textarea' }
];

export const cap8Fields: FieldDef[] = [
  { id: 'canale', label: 'Ce canale de marketing vei folosi?', type: 'checkboxes', options: ['Social media', 'Google Ads', 'Flyere', 'Word of mouth', 'Parteneriate', 'Altele'] },
  { id: 'buget', label: 'Care e bugetul lunar de marketing? (lei)', type: 'text' },
  { id: 'zile30', label: 'Ce vei face în primele 30 de zile de la deschidere?', type: 'textarea', aiPrompt: 'Idei pentru primele 30 zile' }
];

export const cap10Fields: FieldDef[] = [
  { id: 'pasi', label: 'Care sunt primii 5 pași înainte de deschidere?', type: 'list', aiPrompt: 'Pași tipici pentru tipul meu de afacere' },
  { id: 'data_tinta', label: 'Care e data țintă de deschidere?', type: 'text' }
];

export const TAXE = { contributii_angajator: { cam_pct: 2.25 } };
export const ACCENT = '#0f766e';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type MenuItem      = { id: number; nume: string; pret: number; cost: number; mix_pct: number; compo?: string[] };
export type CashPoint     = { luna: number; cash: number; preDeschidere: boolean };
export type TipCheltuiala = 'fix' | 'pct_venit';
export type CheltuialaItem = {
  id: number; nume: string; categorie: string; valoare: number; tip: TipCheltuiala;
  origine?: 'sursa' | 'estimat'; nota?: string; sursaId?: string;
};
export type StocItem = {
  id: number; categorie: string; pct_din_marfa: number;
  zile_stoc: number; pierderi_pct: number; termen_plata_zile: number;
};

export type ChapterStatus = 'green' | 'yellow' | 'gray';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const CAT_LABELS: Record<string, string> = {
  cost_marfa:   'Cost marfă',
  personal:     'Personal',
  spatiu:       'Spațiu',
  operational:  'Operațional',
  marketing:    'Marketing',
  financiar:    'Financiar',
  neprevazute:  'Neprevăzute',
};
export const CAT_ORDER = Object.keys(CAT_LABELS);


export const DEFAULT_MENU: MenuItem[] = [
  { id: 1, nume: 'Fel principal', pret: 40, cost: 15, mix_pct: 60 },
  { id: 2, nume: 'Băutură',       pret: 12, cost: 3,  mix_pct: 40 },
];

export const DEFAULT_CHELTUIELI: CheltuialaItem[] = [
  { id: 1, nume: 'Chirie',        categorie: 'spatiu',      valoare: 8100, tip: 'fix' },
  { id: 2, nume: 'Utilități',     categorie: 'spatiu',      valoare: 3000, tip: 'fix' },
  { id: 4, nume: 'Comision card', categorie: 'operational', valoare: 1.5,  tip: 'pct_venit' },
  { id: 5, nume: 'Contabilitate', categorie: 'financiar',   valoare: 800,  tip: 'fix' },
  { id: 6, nume: 'Marketing',     categorie: 'marketing',   valoare: 1200, tip: 'fix' },
];

export const DEFAULT_STOCURI: StocItem[] = [
  { id: 1, categorie: 'Perisabil',       pct_din_marfa: 60, zile_stoc: 3,  pierderi_pct: 8, termen_plata_zile: 7  },
  { id: 2, categorie: 'Uscat / băuturi', pct_din_marfa: 40, zile_stoc: 21, pierderi_pct: 2, termen_plata_zile: 30 },
];

export const CHAPTERS: { id: number; title: string; defaultStatus: ChapterStatus }[] = [
  { id: 0,  title: 'Localul tău',           defaultStatus: 'gray'   },
  { id: 1,  title: 'Rezumat executiv',      defaultStatus: 'gray'   },
  { id: 2,  title: 'Descrierea afacerii',   defaultStatus: 'gray'   },
  { id: 3,  title: 'Piața și locația',      defaultStatus: 'gray'   },
  { id: 4,  title: 'Analiza concurenței',   defaultStatus: 'gray'   },
  { id: 5,  title: 'Plan operațional',      defaultStatus: 'gray'   },
  { id: 6,  title: 'Autorizații',           defaultStatus: 'gray'   },
  { id: 7,  title: 'Plan financiar',        defaultStatus: 'green'  },
  { id: 8,  title: 'Marketing',             defaultStatus: 'gray'   },
  { id: 9,  title: 'Risc și exit',          defaultStatus: 'green'  },
  { id: 10, title: 'Plan de acțiune',       defaultStatus: 'gray'   },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function fmt(n: number) {
  return Math.round(n).toLocaleString('ro-RO');
}

export function buildState(
  buget: number, suprafata: number, meniu: MenuItem[], cheltuieli: CheltuialaItem[],
  stocuri: StocItem[], clientiZi: number, pierderiPct: number, rampaMuni: number,
  preDeschidereMuni: number, angajati: number, salariuMediu: number,
  scenariu: 'pesimist' | 'realist' | 'optimist' = 'realist',
  investitie?: { nume: string; valoare: number }[],
  taxe?: { platitorTva: boolean; cotaTva: number; regim: 'micro' | 'profit'; cotaImpozit: number },
  zileLucrate?: number,
  canale?: Canale
) {
  const cn = normalizeazaCanale(canale);
  const ap = aplicaCanale(cn, clientiZi);
  const lv = livrari(cn, taxe ? taxe.cotaTva : 0, taxe ? taxe.platitorTva : false);
  // Chiria o calculează motorul separat (chirie_per_mp); o scoatem din lista de cheltuieli ca să nu fie dublată.
  // Dacă nu există linie de chirie, folosim o zonă inexistentă în config, ca motorul să nu adauge o chirie din configul de test.
  const idxChirie = cheltuieli.findIndex(c => c.tip !== 'pct_venit' && /^chirie/i.test((c.nume || '').trim()));
  const chirieLunara = idxChirie >= 0 ? Number(cheltuieli[idxChirie].valoare) || 0 : 0;
  const cheltuieliFaraChirie = idxChirie >= 0 ? cheltuieli.filter((_, i) => i !== idxChirie) : cheltuieli;
  const mpEf = suprafata || 90;
  return {
    domeniu: 'restaurant', tip_zona: 'fara_config', tier: 'tier_3',
    meniu: meniu.map(({ nume, pret, cost, mix_pct }) => ({ nume, pret, cost, mix_pct })),
    clienti_zi: ap.clientiZi, sezonalitate_luni: ap.sezonalitate, luna_start: ap.lunaStart, zile_lucrate_luna: zileLucrate && zileLucrate > 0 ? zileLucrate : 28, pierderi_pct: pierderiPct,
    rampa_luni: rampaMuni, pre_deschidere_luni: preDeschidereMuni, orizont_luni: 36,
    angajati, salariu_mediu_brut: salariuMediu,
    cheltuieli: [
      ...cheltuieliFaraChirie.map(({ nume, categorie, valoare, tip }) => ({ nume, categorie, valoare, tip })),
      ...(lv.cost > 0 ? [{ nume: 'Livrări: comision, ambalaje, marfă', categorie: 'operational', valoare: lv.cost, tip: 'fix' }] : []),
    ],
    stocuri: stocuri.map(({ categorie, pct_din_marfa, zile_stoc, pierderi_pct, termen_plata_zile }) =>
      ({ categorie, pct_din_marfa, zile_stoc, pierderi_pct: undefined, termen_plata_zile })),
    investitie: investitie && investitie.length > 0
      ? investitie.map(({ nume, valoare }) => ({ nume, valoare }))
      : [{ nume: 'echipament', valoare: buget * 0.7 }],
    capital_initial: buget, suprafata_mp: mpEf, chirie_per_mp: chirieLunara / mpEf,
    scenariu, mod_flux: 'medie', platitor_tva: taxe ? taxe.platitorTva : false, cota_tva: taxe ? taxe.cotaTva : 0,
    cota_impozit: taxe ? taxe.cotaImpozit : 16, regim_impozit: taxe ? taxe.regim : 'profit', venituri_extra: lv.venitBrut > 0 ? [{ nume: 'Livrări', unitati: cn.delivery.comenzi, pret_unitar: cn.delivery.bon }] : [], surse: {},
  };
}

// ---------------------------------------------------------------------------
// StatusDot
// ---------------------------------------------------------------------------

