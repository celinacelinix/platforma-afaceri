/** @jsxImportSource @/lib/jsx */
'use client';

import { setDomeniuActiv, modelStd, cuChelt, cuEchipa, continutActiv, cheiVizibile, capitoleDomeniu } from '@/lib/continut';
import { Ghid } from './Ghid';
import { VenituriPensiune, VenituriSalon, GhidPensiune, GhidSalon } from './DomeniuNou';
import { ModelPensiune, ModelSalon, PENSIUNE_IMPLICIT, SALON_IMPLICIT, pensiuneMeniu, pensiuneClienti, comisionPlatformePct, salonMeniu, salonCalc, pensiunePersonal, salonPersonal, devizPensiune, devizSalon, GRUPURI_PENSIUNE, GRUPURI_SALON } from '@/lib/modeleDomenii';
import { VarianteBar } from './Variante';
import { VenituriSpalatorie, VenituriConstructii, GhidSpalatorie, GhidConstructii } from './DomeniuNou2';
import { ModelSpalatorie, ModelConstructii, SPALATORIE_IMPLICIT, CONSTRUCTII_IMPLICIT, spalatorieMeniu, spalatorieCalc, spalatoriePersonal, devizSpalatorie, GRUPURI_SPALATORIE, constructiiMeniu, constructiiClienti, constructiiPersonal, devizConstructii, GRUPURI_CONSTRUCTII } from '@/lib/modeleDomenii2';
import { DomeniuDash as Domeniu, domeniuDin, numeDomeniu, UNITATE, etichete, scenarii as scenariiDom, arePropriu } from '@/lib/domenii';
import { VenituriDigital, GhidDigital, VenituriB2b, GhidB2b, VenituriAtelier, GhidAtelier } from './Lunar';
import { CtxLunar, Scen, ModelDigital, ModelB2b, ModelAtelier, VarDigital, VarB2b, VarAtelier, VAR_DIGITAL, VAR_B2B, VAR_ATELIER, digitalNou, b2bNou, atelierNou, digitalRezultat, b2bRezultat, atelierRezultat, digitalPersonal, b2bPersonal, atelierPersonal, devizDigital, devizB2b, devizAtelier, cheltuieliLunar, GRUPURI_LUNAR, ID_PROD } from '@/lib/lunar';
import { VenituriMagazin, GhidMagazin, VenituriAgentie, GhidAgentie } from './DomeniuNou3';
import { VenituriRetail, GhidRetail } from './Retail';
import { VenituriAgro, GhidAgro } from './Agro';
import { ModelAgro, AGRO_IMPLICIT, agroNou, agroRezultat, agroPersonal, devizAgro, GRUPURI_AGRO, tplDin, UNITATE_NUME, grupuriAgro, bazaAgro, AgroCtx } from '@/lib/agro';
import { ModelRetail, RETAIL_IMPLICIT, retailNou, retailMeniu, retailStocuri, retailCalc, retailPersonal, devizRetail, GRUPURI_RETAIL, PROGRAM_TIP, NUME_TIP, TipRetail } from '@/lib/retail';
import { ModelMagazin, ModelAgentie, MAGAZIN_IMPLICIT, AGENTIE_IMPLICIT, magazinMeniu, magazinComenziLuna, magazinPersonal, devizMagazin, GRUPURI_MAGAZIN, agentieMeniu, agentieRezervariLuna, agentieVolumPropriuLuna, agentiePersonal, devizAgentie, GRUPURI_AGENTIE } from '@/lib/modeleDomenii3';
import { listaLocale, citesteLocal, salveazaLocal, idCurent, idNou, aceeasiBaza } from '@/lib/proiecteLocale';
import { Varianta, listeazaVariante, citesteVarianta, salveazaVarianta, LOCURI_INCLUSE } from '@/lib/variante';
import { LocalTau } from './LocalTau';
import { LocalCfg, localImplicit, normalizeazaLocal, GRUPURI_GHID, ROTATII_MAX } from '@/lib/ghidLocal';
import { conceptKey } from '@/lib/financiar';
import { InfoPlan, INFO_IMPLICIT, normalizeazaInfo, infoPentru, FirmaCard, PiataCard, SwotCard, OrganigramaCard } from './InfoPlan';
import { Capacitate, CAPACITATE_IMPLICITA } from './Capacitate';
import { Finantare, FINANTARE_IMPLICITA, normalizeazaFinantare, evalueaza } from '@/lib/decizie';
import { Canale, CANALE_IMPLICIT, normalizeazaCanale, livrari } from '@/lib/canale';
import { useSearchParams, useRouter } from 'next/navigation';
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
import { construiesteRezumat, CfgRezumat } from '@/lib/rezumatExecutiv';
import PlanDocument from '../components/PlanDocument';
import PlanActiune from '../components/PlanActiune';
import CapitolBlocuri, { CapitolCfg, SurseMap, LinieCheltuiala } from '../components/CapitolBlocuri';
import { getConfigDomeniu } from '@/lib/configDomeniu';
import { deriveazaTaxe, cotaTvaMedie, SETARI_TAXE_IMPLICITE, SetariTaxe, TAXE_COMUN } from '@/lib/taxe';
import { NUME_CONCEPT, derivaRestaurant, locuriPentru, agregaPersonal, zileLucrateLuna, Program, recalculeazaCosuri, ProdusMeniu, SURSE_FINANCIAR, CURS_EUR_RON, LinieInvestitie, PostPersonal } from '@/lib/financiar';


import { CAT_LABELS, CHAPTERS, ChapterStatus, CheltuialaItem, DEFAULT_CHELTUIELI, DEFAULT_MENU, DEFAULT_STOCURI, MenuItem, StocItem, TAXE, buildState, cap10Fields, cap3Fields, cap4Fields, cap5Fields, cap8Fields } from './shared';
import { MobileChapterStrip, Sidebar, StatusDot } from './Chrome';
import { ChapterPlaceholder } from './AIGenerator';
import { Chapter7 } from './Chapter7';
import { Chapter9 } from './Chapter9';
import { ScenariuSwitcher } from './Scenariu';
import { ch7, lay, t } from './styles';

const { calculeaza } = engine;
const { evalueazaVerdict } = verdict;

function DashboardInner() {
  const params      = useSearchParams();
  const router      = useRouter();

  const bugetParam  = Number(params.get('buget')       || 200000);
  const suprafataParam = Number(params.get('suprafata')   || 90);
  const conceptParam  = params.get('concept')     || '';
  const localitateParam = params.get('localitate')  || '';
  const tipAfacereParam = params.get('tip_afacere') || 'restaurant';
  const proiectIdParam = params.get('proiect_id') || null;
  const variantaParam = params.get('varianta') || null;
  const localParam = params.get('local') || null;

  const [buget, setBuget] = useState(bugetParam);
  const [suprafata, setSuprafata] = useState(suprafataParam);
  const tipZonaParam = params.get('tip_zona') || '';
  const [taxeSetari, setTaxeSetari] = useState<SetariTaxe>(SETARI_TAXE_IMPLICITE);
  const [tipZona, setTipZona] = useState(tipZonaParam);
  const [concept, setConcept] = useState(conceptParam);
  const numeLocalParam = params.get('nume_local') || '';
  const [numeLocal, setNumeLocal] = useState(numeLocalParam);
  const [localitate, setLocalitate] = useState(localitateParam);
  const [tipAfacere, setTipAfacere] = useState(tipAfacereParam);
  setDomeniuActiv(tipAfacere); // textele și listele din panou pentru domeniul deschis
  const domeniu: Domeniu = domeniuDin(tipAfacere);
  const capCfg = useMemo(() => { setDomeniuActiv(tipAfacere); return capitoleDomeniu(domeniuDin(tipAfacere)); }, [tipAfacere]);
  const [modelSpalatorie, setModelSpalatorie] = useState<ModelSpalatorie>(SPALATORIE_IMPLICIT);
  const [modelConstructii, setModelConstructii] = useState<ModelConstructii>(CONSTRUCTII_IMPLICIT);
  const [modelMagazin, setModelMagazin] = useState<ModelMagazin>(MAGAZIN_IMPLICIT);
  const [modelAgentie, setModelAgentie] = useState<ModelAgentie>(AGENTIE_IMPLICIT);
  const [modelRetail, setModelRetail] = useState<ModelRetail>(RETAIL_IMPLICIT);
  const [modelAgro, setModelAgro] = useState<ModelAgro>(AGRO_IMPLICIT);
  const [modelDigital, setModelDigital] = useState<ModelDigital>(() => digitalNou('saas'));
  const [modelB2b, setModelB2b] = useState<ModelB2b>(() => b2bNou('marketing'));
  const [modelAtelier, setModelAtelier] = useState<ModelAtelier>(() => atelierNou('mobilier'));
  const [modelPensiune, setModelPensiune] = useState<ModelPensiune>(PENSIUNE_IMPLICIT);
  const [modelSalon, setModelSalon] = useState<ModelSalon>(SALON_IMPLICIT);

  const [descriere, setDescriere] = useState<any>({
    concept_tip: '',
    concept_personalizat: '',
    public_tinta: [],
    public_personalizat: '',
    diferentiator: [],
    diferentiator_personalizat: '',
    text_generat: '',
    text_final: '',
    status: 'none'
  });

  const [user, setUser] = useState<any>(null);
  useEffect(() => { const supabase = createClient(); supabase.auth.getUser().then(({ data }) => setUser(data.user)); }, []);
  // TODO: REACTIVEAZĂ VERIFICAREA DE ACCES ÎNAINTE DE LANSARE
  const isPreview = false; const isPaid = true; const isAdmin = true; const showUnlockModal = false; const setShowUnlockModal = (v: any) => {};
  
  const [showUnlockedToast, setShowUnlockedToast] = useState(false);

  const handleUnlock = useCallback(() => {
    const currentParams = params.toString();
    // TODO: RE-ACTIVEAZĂ AUTENTIFICAREA ÎNAINTE DE LANSARE
    // if (!user) { ... }
    //   router.push(...)
    // } else {
      router.push(`/checkout?pret=149&${currentParams}`);
    // }
  }, [user, params, router]);

  useEffect(() => {
    // If the user just arrived and is logged in + paid, maybe show a toast if we want to.
    // The prompt says "Un mesaj verde discret timp de 3 secunde: ✓ Simulare deblocată — bine ai venit!"
    // But how do we know they JUST unlocked? We don't, unless we use a query param `?unlocked=true`.
    if (isPaid && params.get('unlocked') === 'true') {
      setShowUnlockedToast(true);
      setTimeout(() => setShowUnlockedToast(false), 3000);
      router.replace(`/dashboard?proiect_id=${proiectIdParam}`); // clean URL
    }
  }, [isPaid, params, router, proiectIdParam]);

  const renderBlurred = (content: React.ReactNode) => { return <>{content}</>; };

  // ──  //  Project save/load 
  const [proiectId, setProiectId] = useState<string | null>(proiectIdParam);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [loaded, setLoaded] = useState(false);
  const [blocata, setBlocata] = useState<Varianta | null>(null);
  const [localId, setLocalId] = useState<string | null>(localParam);
  const [variante, setVariante] = useState<Varianta[]>([]);
  const [locuriVariante, setLocuriVariante] = useState(LOCURI_INCLUSE);
  const [chaptersData, setChaptersData] = useState<Record<number, { formData: any, assembledData: any, isSaved: boolean }>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeChapter, setActiveChapter] = useState(0);
  const [statuses, setStatuses] = useState<Record<number, ChapterStatus>>(() => {
    const m: Record<number, ChapterStatus> = {};
    CHAPTERS.forEach(ch => { m[ch.id] = ch.defaultStatus; });
    return m;
  });

  const [chapterCompletion, setChapterCompletion] = useState<Record<number, boolean>>({});
  
  const handleCompletionChange = (nr: number, isComplete: boolean) => {
    setChapterCompletion(prev => ({ ...prev, [nr]: isComplete }));
    setStatuses(prev => ({ ...prev, [nr]: isComplete ? 'green' : 'yellow' }));
  };

  const handleChapterDataChange = (nr: number, data: { formData: any; assembledData: any; isSaved: boolean }) => {
    setChaptersData(prev => ({ ...prev, [nr]: data }));
  };

  // Dupa reincarcare, capitolele confirmate raman complete chiar daca nu au fost redeschise
  useEffect(() => {
    const salvate = Object.entries(chaptersData).filter(([, d]) => (d as { isSaved?: boolean } | undefined)?.isSaved).map(([k]) => Number(k));
    if (!salvate.length) return;
    setChapterCompletion(prev => salvate.every(n => prev[n]) ? prev : { ...prev, ...Object.fromEntries(salvate.map(n => [n, true])) });
    setStatuses(prev => salvate.every(n => prev[n] === 'green') ? prev : { ...prev, ...Object.fromEntries(salvate.map(n => [n, 'green' as ChapterStatus])) });
  }, [chaptersData]);

  const narrativeChapters = [2, 3, 4, 5, 8, 10];
  const allNarrativeCompleted = narrativeChapters.every(nr => chapterCompletion[nr]);

  const [showFullPlanPreview, setShowFullPlanPreview] = useState(false);
  const [showChapterDrawer, setShowChapterDrawer] = useState(false);
  const [fullPlanText, setFullPlanText] = useState("");

  const handleAssembleFullPlan = () => { setShowFullPlanPreview(true); };



  const [missionStatus, setMissionStatus] = useState<Record<string, 'estimat' | 'verificat'>>({
    pret_mediu: 'estimat',
    clienti_zi: 'estimat',
    chirie: 'estimat',
    salarii: 'estimat',
    cost_echipament: 'estimat'
  });

  const [meniu, setMeniu]                           = useState<MenuItem[]>(DEFAULT_MENU);
  const [program, setProgram] = useState<Program>({ zile: 7, ore: 12 });
  const [canale, setCanale] = useState<Canale>(CANALE_IMPLICIT);
  const [finantare, setFinantare] = useState<Finantare>(FINANTARE_IMPLICITA);
  const [capacitate, setCapacitate] = useState<Capacitate>(CAPACITATE_IMPLICITA);
  const [infoPlan, setInfoPlan] = useState<InfoPlan>(INFO_IMPLICIT);
  const [localCfg, setLocalCfg] = useState<LocalCfg | null>(null);
  const [produse, setProduseRaw]                     = useState<ProdusMeniu[]>([]);
  const setProduse = (p: ProdusMeniu[]) => {
    setProduseRaw(p);
    setMeniu(prev => recalculeazaCosuri(p, prev));
  };
  const [cheltuieli, setCheltuieli]                 = useState<CheltuialaItem[]>(DEFAULT_CHELTUIELI);
  const [stocuri, setStocuri]                       = useState<StocItem[]>(DEFAULT_STOCURI);
  const [clientiZi, setClientiZi]                   = useState(80);
  const [pierderiPct, setPierderiPct]               = useState(6);
  const [rampaMuni, setRampaMuni]                   = useState(5);
  const [preDeschidereMuni, setPreDeschidereMuni]   = useState(3);
  const [angajati, setAngajati]                     = useState(6);
  const [salariuMediu, setSalariuMediu]             = useState(4000);
  const [scenariu, setScenariu]                     = useState<'pesimist' | 'realist' | 'optimist'>('realist');
  const [personal, setPersonalRaw] = useState<PostPersonal[]>([
    { id: 'medie', nume: 'Personal (medie)', nr: 6, brut: 4000, origine: 'estimat' },
  ]);
  const [investitie, setInvestitie] = useState<LinieInvestitie[]>([
    { id: 'echipament', nume: 'Echipamente și amenajare', valoare: bugetParam * 0.7, origine: 'estimat' },
  ]);
  const setPersonal = (p: PostPersonal[]) => {
    setPersonalRaw(p);
    const a = agregaPersonal(p);
    setAngajati(a.angajati);
    setSalariuMediu(a.salariuMediu);
  };

  // ── Load project from Supabase ──
  useEffect(() => {
    const applyState = (s: any) => {
      if (s.buget != null) setBuget(s.buget as number);
      if (s.suprafata != null) setSuprafata(s.suprafata as number);
      if (s.concept != null) setConcept(s.concept as string);
      if (s.localitate != null) setLocalitate(s.localitate as string);
      if (s.numeLocal != null) setNumeLocal(s.numeLocal as string);
      if (s.tipAfacere != null) setTipAfacere(s.tipAfacere as string);
      if (s.descriere) setDescriere(s.descriere as any);
      if (s.chaptersData) setChaptersData(s.chaptersData as any);
      if (s.meniu) setMeniu(s.meniu as MenuItem[]);
      if (s.produse) setProduseRaw(s.produse as ProdusMeniu[]);
      if (s.program) setProgram(s.program as Program);
      if (s.canale) setCanale(normalizeazaCanale(s.canale as Partial<Canale>));
      if (s.finantare) setFinantare(normalizeazaFinantare(s.finantare as Partial<Finantare>));
      if (s.localCfg) { setLocalCfg(s.localCfg as LocalCfg); if ((s.localCfg as LocalCfg).completat) setActiveChapter(7); }
      if (s.modelPensiune) setModelPensiune({ ...PENSIUNE_IMPLICIT, ...(s.modelPensiune as Partial<ModelPensiune>) });
      if (s.modelSalon) setModelSalon({ ...SALON_IMPLICIT, ...(s.modelSalon as Partial<ModelSalon>) });
      if (s.modelSpalatorie) setModelSpalatorie({ ...SPALATORIE_IMPLICIT, ...(s.modelSpalatorie as Partial<ModelSpalatorie>) });
      if (s.modelMagazin) setModelMagazin({ ...MAGAZIN_IMPLICIT, ...(s.modelMagazin as Partial<ModelMagazin>) });
      if (s.modelDigital) setModelDigital({ ...digitalNou('saas'), ...(s.modelDigital as Partial<ModelDigital>) });
      if (s.modelB2b) setModelB2b({ ...b2bNou('marketing'), ...(s.modelB2b as Partial<ModelB2b>) });
      if (s.modelAtelier) setModelAtelier({ ...atelierNou('mobilier'), ...(s.modelAtelier as Partial<ModelAtelier>) });
      if (s.modelAgro) setModelAgro({ ...AGRO_IMPLICIT, ...(s.modelAgro as Partial<ModelAgro>) });
      if (s.modelRetail) setModelRetail({ ...RETAIL_IMPLICIT, ...(s.modelRetail as Partial<ModelRetail>) });
      if (s.modelAgentie) setModelAgentie({ ...AGENTIE_IMPLICIT, ...(s.modelAgentie as Partial<ModelAgentie>) });
      if (s.modelConstructii) setModelConstructii({ ...CONSTRUCTII_IMPLICIT, ...(s.modelConstructii as Partial<ModelConstructii>) });
      if (s.infoPlan) setInfoPlan(normalizeazaInfo(s.infoPlan as Partial<InfoPlan>));
      if (s.capacitate) setCapacitate({ ...CAPACITATE_IMPLICITA, ...(s.capacitate as Partial<Capacitate>) });
      if (s.cheltuieli) setCheltuieli(s.cheltuieli as CheltuialaItem[]);
      if (s.stocuri) setStocuri(s.stocuri as StocItem[]);
      if (s.clientiZi != null) setClientiZi(s.clientiZi as number);
      if (s.pierderiPct != null) setPierderiPct(s.pierderiPct as number);
      if (s.rampaMuni != null) setRampaMuni(s.rampaMuni as number);
      if (s.preDeschidereMuni != null) setPreDeschidereMuni(s.preDeschidereMuni as number);
      if (s.angajati != null) setAngajati(s.angajati as number);
      if (s.salariuMediu != null) setSalariuMediu(s.salariuMediu as number);
      // scenariul global ramane mereu 'realist'; comparatia e in Simulare si Cash-flow
      if (s.tipZona != null) setTipZona(s.tipZona as string);
      if (s.taxeSetari) setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, ...(s.taxeSetari as Partial<SetariTaxe>) });
      setPersonalRaw((s.personal as PostPersonal[]) ?? [
        { id: 'medie', nume: 'Personal (medie)', nr: Number(s.angajati ?? 6), brut: Number(s.salariuMediu ?? 4000), origine: 'estimat' },
      ]);
      // Proiecte salvate înainte de listele detaliate: refacem listele de pornire
      const invSalvata = s.investitie as LinieInvestitie[] | undefined;
      const veche = !invSalvata || !invSalvata.some(l => l.grup);
      // Listele vechi pe lei/mp: le înlocuim cu devizul pe lucrări, păstrând actele, sistemele și ce a adăugat utilizatorul
      const peMp = !!invSalvata && invSalvata.some(l => ['i_finisaje', 'i_pardoseala', 'i_electric', 'i_sanitar', 'i_ventilatie'].includes(String(l.id))) && !invSalvata.some(l => String(l.id).startsWith('g_'));
      if (peMp && !veche) {
        const d0 = derivaRestaurant({ concept: String(s.concept ?? conceptParam ?? 'bistro'), localitate: String(s.localitate ?? ''), tipZona: String(s.tipZona ?? 'centru'), suprafata: Number(s.suprafata ?? suprafataParam) || 90 });
        const pastrate = invSalvata!.filter(l => l.grup === 'sisteme' || String(l.id).startsWith('nou_') || l.id === 'depozit_chirie');
        s.investitie = [...d0.investitie.filter(l => l.grup !== 'sisteme' && l.id !== 'depozit_chirie'), ...pastrate];
      }
      const faraProduse = !s.produse;
      const faraProgram = !s.program;
      if ((veche || faraProduse || faraProgram) && String(s.tipAfacere ?? 'restaurant').toLowerCase().includes('restaurant')) {
        const d = derivaRestaurant({
          concept: String(s.concept ?? conceptParam ?? 'bistro'), localitate: String(s.localitate ?? localitateParam ?? ''),
          tipZona: String(s.tipZona ?? tipZonaParam ?? 'centru'), suprafata: Number(s.suprafata ?? suprafataParam) || 90,
        });
        if (faraProduse) { setProduseRaw(d.produse); setMeniu(d.meniu); }
        if (faraProgram) {
          setProgram(d.program); setPersonalRaw(d.personal);
          const a = agregaPersonal(d.personal); setAngajati(a.angajati); setSalariuMediu(a.salariuMediu);
        }
        if (veche) {
          setInvestitie(d.investitie);
          setCheltuieli(d.cheltuieli);
          return;
        }
      }
      setInvestitie((s.investitie as LinieInvestitie[]) ?? [
        { id: 'echipament', nume: 'Echipamente și amenajare', valoare: Number(s.buget ?? bugetParam) * 0.7, origine: 'estimat' },
      ]);
    };

    // Proiect nou venit din formular: valori de pornire calculate din oras, zona, suprafata, concept
    const aplicaDerivate = () => {
      const d = derivaRestaurant({ concept: conceptParam, localitate: localitateParam, tipZona: tipZonaParam, suprafata: suprafataParam });
      setMeniu(d.meniu);
      setProduseRaw(d.produse);
      setProgram(d.program);
      setCheltuieli(cuChelt(d.cheltuieli));
      setClientiZi(d.clientiZi);
      setInvestitie(d.investitie);
      const ech = cuEchipa(d.personal);
      setPersonalRaw(ech);
      const a = agregaPersonal(ech);
      setAngajati(a.angajati);
      setSalariuMediu(a.salariuMediu);
    };

    // Pensiune / salon: pornim din modelul implicit al domeniului
    const aplicaDerivateDomeniu = (dom: Exclude<Domeniu, 'restaurant'>) => {
      if (dom === 'retail') { aplicaDerivateRetail(); return; }
      if (dom === 'agro') { aplicaDerivateAgro(); return; }
      if (dom === 'digital' || dom === 'b2b' || dom === 'atelier') { aplicaDerivateLunar(dom); return; }
      if (dom === 'spalatorie' || dom === 'constructii' || dom === 'magazin' || dom === 'agentie') { aplicaDerivateServicii(dom); return; }
      const d = derivaRestaurant({ concept: 'bistro', localitate: localitateParam, tipZona: tipZonaParam, suprafata: suprafataParam });
      // Costuri pe mp mai mici decât la restaurant (fără bucătărie mare); estimări
      const mpE = Math.max(Number(suprafataParam) || 90, 15);
      const peMp: Record<number, number> = dom === 'pensiune' ? { 2: 5, 3: 6, 4: 2, 5: 1 } : { 2: 8, 4: 3, 5: 1 };
      const excl = dom === 'pensiune' ? [16, 18] : [3, 16, 18];
      let ch = d.cheltuieli.filter(c => !excl.includes(c.id)).map(c => peMp[c.id] != null
        ? { ...c, valoare: Math.round(mpE * peMp[c.id]), nume: c.id === 3 && dom === 'pensiune' ? 'Încălzire (gaz sau altă sursă)' : c.nume, nota: `Estimare: ${peMp[c.id]} lei pe mp pe lună.` }
        : c.id === 7 ? { ...c, valoare: dom === 'pensiune' ? 150 : 120, nume: dom === 'pensiune' ? 'Program de rezervări și casă de marcat' : c.nume, nota: 'Estimare, abonament lunar.' } : { ...c });
      if (dom === 'pensiune') {
        const nrDuble = Math.max(2, Math.round(mpE / 30) - 2);
        const mod: ModelPensiune = { ...modelStd(PENSIUNE_IMPLICIT), camere: modelStd(PENSIUNE_IMPLICIT).camere.map(c => c.id === 'dubla' ? { ...c, nr: nrDuble } : c), locuriMicDejun: Math.round((nrDuble * 2 + 8) * 0.7) };
        setModelPensiune(mod);
        ch = ch.map(c => c.id === 1 ? { ...c, valoare: modelStd(PENSIUNE_IMPLICIT).proprie ? 0 : c.valoare, nota: modelStd(PENSIUNE_IMPLICIT).proprie ? 'Clădirea e a ta: fără chirie. Schimbă dacă închiriezi.' : c.nota } : c);
        ch.push({ id: 9101, nume: 'Comision platforme de rezervări', categorie: 'marketing', valoare: comisionPlatformePct(modelStd(PENSIUNE_IMPLICIT)), tip: 'pct_venit', origine: 'estimat', nota: 'Calculat din Venituri → Rezervări prin platforme.' });
        ch.push({ id: 9102, nume: 'Spălătorie externă / întreținere lenjerii', categorie: 'operational', valoare: 0, tip: 'fix', origine: 'estimat', nota: 'Dacă nu speli în casă.' });
        setProgram({ zile: 7, ore: 24 });
        setMeniu(pensiuneMeniu(mod)); setClientiZi(pensiuneClienti(mod));
        setInvestitie(devizPensiune(mod, mpE)); setPersonalRaw(pensiunePersonal(mod));
        const ap = agregaPersonal(pensiunePersonal(mod)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      } else {
        ch.push({ id: 9201, nume: 'Comision specialiști (din încasări)', categorie: 'personal', valoare: modelStd(SALON_IMPLICIT).comision, tip: 'pct_venit', origine: 'estimat', nota: 'Calculat din Venituri → Cum plătești echipa.' });
        ch.push({ id: 9202, nume: 'Aplicație de programări (abonament)', categorie: 'operational', valoare: 150, tip: 'fix', origine: 'estimat', nota: 'Estimare.' });
        setProgram({ zile: 6, ore: 10 });
        setMeniu(salonMeniu(modelStd(SALON_IMPLICIT), 10)); setClientiZi(salonCalc(modelStd(SALON_IMPLICIT), 10).programari);
        setInvestitie([...devizSalon(modelStd(SALON_IMPLICIT)), ...d.investitie.filter(l => l.id === 'depozit_chirie')]); setPersonalRaw(salonPersonal(modelStd(SALON_IMPLICIT)));
      }
      setCheltuieli(cuChelt(ch));
      setProduseRaw([]);
      if (dom === 'salon') { const a = agregaPersonal(salonPersonal(modelStd(SALON_IMPLICIT))); setAngajati(a.angajati); setSalariuMediu(a.salariuMediu); }
    };

    // Spălătorie auto / construcții: cheltuieli proprii domeniului (estimări)
    const aplicaDerivateServicii = (dom: 'spalatorie' | 'constructii' | 'magazin' | 'agentie') => {
      if (dom === 'magazin' || dom === 'agentie') { aplicaDerivateComert(dom); return; }
      const d = derivaRestaurant({ concept: 'bistro', localitate: localitateParam, tipZona: tipZonaParam, suprafata: suprafataParam });
      const mpE = Math.max(Number(suprafataParam) || 300, 15);
      const pastreaza = dom === 'spalatorie' ? [1, 2, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 17, 19] : [1, 2, 6, 8, 11, 12, 13, 17, 19];
      let ch = d.cheltuieli.filter(c => pastreaza.includes(c.id)).map(c => ({ ...c }));
      if (dom === 'spalatorie') {
        const m = modelStd(SPALATORIE_IMPLICIT);
        ch = ch.map(c => c.id === 1 ? { ...c, valoare: Math.round(mpE * 8), nume: 'Chirie teren', nota: 'Estimare: 8 lei pe mp de teren pe lună. Pune 0 dacă terenul e al tău.' }
          : c.id === 2 ? { ...c, valoare: 2500, nota: 'Estimare; pompele și apa caldă consumă mult. Partea pe spălare e deja în costul pe spălare.' }
          : c.id === 4 ? { ...c, valoare: 600, nota: 'Abonament și parte fixă; apa pe spălare e în costul pe spălare.' }
          : c.id === 5 ? { ...c, nume: 'Salubritate și golire separator / nămol', valoare: 600, nota: 'Estimare; nămolul se ridică de firme autorizate.' }
          : c.id === 7 ? { ...c, valoare: 250, nume: 'Program de plăți și gestiune', nota: 'Estimare, abonament lunar.' }
          : c.id === 19 ? { ...c, nume: 'Service echipamente și piese de schimb', nota: 'Pompele și duzele se uzează.' } : c);
        ch.push({ id: 9401, nume: 'Analize ale apei uzate', categorie: 'operational', valoare: 150, tip: 'fix', origine: 'estimat', nota: 'Dacă autorizația de mediu le cere; estimare.' });
        setModelSpalatorie(m);
        setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: 100 });
        setProgram({ zile: 7, ore: 14 });
        setMeniu(spalatorieMeniu(m, 14)); setClientiZi(spalatorieCalc(m, 14).spalari);
        setInvestitie(devizSpalatorie(m)); setPersonalRaw(spalatoriePersonal(m, { zile: 7, ore: 14 }));
        const ap = agregaPersonal(spalatoriePersonal(m, { zile: 7, ore: 14 })); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      } else {
        const m = modelStd(CONSTRUCTII_IMPLICIT);
        ch = ch.map(c => c.id === 1 ? { ...c, valoare: 2500, nume: 'Chirie depozit / birou', nota: 'Estimare. Pune 0 dacă nu ai.' }
          : c.id === 2 ? { ...c, valoare: 300, nota: 'Pentru depozit; estimare.' }
          : c.id === 13 ? { ...c, valoare: 600, nume: 'Asigurări (răspundere civilă profesională, scule)', nota: 'Estimare; cere o ofertă.' }
          : c.id === 19 ? { ...c, nume: 'Reparații scule și utilaje', valoare: 1, nota: 'Procent din încasări.' } : c);
        ch.push({ id: 9301, nume: 'Combustibil autoutilitare', categorie: 'operational', valoare: 1800 * m.autoutilitare, tip: 'fix', origine: 'estimat', nota: 'Estimare, circa 1.800 lei pe mașină pe lună.' });
        ch.push({ id: 9302, nume: 'Leasing, asigurări auto, ITP, rovinietă', categorie: 'operational', valoare: 900 * m.autoutilitare, tip: 'fix', origine: 'estimat', nota: 'Estimare pe mașină; pune rata reală dacă iei în leasing.' });
        ch.push({ id: 9303, nume: 'Subcontractori (din încasări)', categorie: 'operational', valoare: m.subcontractPct, tip: 'pct_venit', origine: 'estimat', nota: 'Calculat din Venituri → Subcontractori.' });
        ch.push({ id: 9304, nume: 'Transport materiale, moloz, scule închiriate', categorie: 'operational', valoare: 1.5, tip: 'pct_venit', origine: 'estimat', nota: 'Estimare, procent din încasări.' });
        setModelConstructii(m);
        setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: 100 });
        ch = ch.filter(c => c.id !== 8); // clienții plătesc de obicei prin transfer
        setProgram({ zile: 5, ore: 9 });
        const zl = zileLucrateLuna({ zile: 5, ore: 9 });
        setMeniu(constructiiMeniu(m, zl)); setClientiZi(constructiiClienti(m, zl));
        setInvestitie(devizConstructii(m)); setPersonalRaw(constructiiPersonal(m));
        const ap = agregaPersonal(constructiiPersonal(m)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      }
      setCheltuieli(cuChelt(ch));
      setProduseRaw([]);
    };

    // Digital / servicii B2B / atelier (estimări): varianta vine din „concept”
    const aplicaDerivateLunar = (dom: 'digital' | 'b2b' | 'atelier') => {
      const mpE = Math.max(Number(params.get('suprafata')) || 100, 15);
      const oamP = Math.round(Number(params.get('oameni')) || 0);
      const rasp = <T extends object>(v: T, imp: keyof T): keyof T => { const vis = cheiVizibile(Object.keys(v)); return (vis.includes(conceptParam) ? conceptParam : continutActiv().nou && vis.length ? vis[0] : imp) as keyof T; };
      let pers: PostPersonal[]; let inv: LinieInvestitie[]; let chirie = 0;
      if (dom === 'digital') {
        const m = digitalNou(rasp(VAR_DIGITAL, 'saas') as VarDigital); setModelDigital(m); pers = digitalPersonal(); inv = devizDigital(m);
      } else if (dom === 'b2b') {
        const v = rasp(VAR_B2B, 'marketing') as VarB2b; const m = b2bNou(v), n = oamP || VAR_B2B[v].oameni;
        setModelB2b(m); pers = b2bPersonal(m, n); inv = devizB2b(m, n);
      } else {
        const v = rasp(VAR_ATELIER, 'mobilier') as VarAtelier; const m = atelierNou(v), n = oamP || VAR_ATELIER[v].oameni;
        setModelAtelier(m); pers = atelierPersonal(m, n); inv = devizAtelier(m, mpE); chirie = Math.round(mpE * 25);
      }
      setProgram({ zile: 5, ore: 8 }); setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: 100 });
      setStocuri([] as unknown as typeof stocuri); setPierderiPct(0); setRampaMuni(1); setPreDeschidereMuni(0);
      setInvestitie(inv); setPersonalRaw(pers);
      const ap = agregaPersonal(pers); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      setCheltuieli(cuChelt(cheltuieliLunar(dom, { chirie, mp: mpE })));
      setProduseRaw([]);
    };

    // Fermă (estimări): varianta vine din „concept”, cultura și terenul din formular
    const aplicaDerivateAgro = () => {
      const gr = grupuriAgro(); const v = gr.find(x => x === conceptParam) ?? gr[0] ?? 'cereale';
      const teren = params.get('teren');
      const m = agroNou(v, params.get('cultura') ?? undefined, Number(suprafataParam) || undefined, teren ? teren === 'propriu' : undefined);
      const t = tplDin(m);
      const asig = t.unitate === 'ha' ? Math.round(m.unitati * 60 / 12) : t.unitate === 'mp' ? Math.round(m.unitati * 0.5 / 12) : Math.round(m.unitati * 10 / 12);
      const ch: CheltuialaItem[] = [
        { id: 11, nume: 'Contabilitate', categorie: 'financiar', valoare: 600, tip: 'fix', origine: 'estimat', nota: 'Estimare.' },
        { id: 12, nume: 'Comisioane bancare', categorie: 'financiar', valoare: 50, tip: 'fix', origine: 'estimat', nota: 'Estimare.' },
        { id: 6, nume: 'Telefon și internet', categorie: 'operational', valoare: 100, tip: 'fix', origine: 'estimat', nota: 'Estimare.' },
        { id: 13, nume: 'Asigurare culturi / stupi / bunuri', categorie: 'operational', valoare: asig, tip: 'fix', origine: 'estimat', nota: 'Estimare; prima anuală împărțită pe luni. Cere o ofertă.' },
        { id: 9701, nume: 'Întreținere și reparații utilaje, unelte', categorie: 'operational', valoare: bazaAgro(v) === 'cereale' ? 300 : 150, tip: 'fix', origine: 'estimat', nota: 'Estimare; cu utilaje proprii, crește.' },
        { id: 9702, nume: 'Transport și comisioane la vânzare', categorie: 'operational', valoare: 2, tip: 'pct_venit', origine: 'estimat', nota: 'Estimare, procent din încasări.' },
      ];
      setModelAgro(m); setProgram({ zile: 6, ore: 8 });
      setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: 0 });
      setStocuri([] as unknown as typeof stocuri); setPierderiPct(0); setRampaMuni(1); setPreDeschidereMuni(0);
      setInvestitie(devizAgro(m)); setPersonalRaw(agroPersonal(m));
      const ap = agregaPersonal(agroPersonal(m)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      setCheltuieli(cuChelt(ch));
      setProduseRaw([]);
    };

    // Retail fizic (estimări); subtipul vine din „concept” dacă îl recunoaștem
    const aplicaDerivateRetail = () => {
      const d = derivaRestaurant({ concept: 'bistro', localitate: localitateParam, tipZona: tipZonaParam, suprafata: suprafataParam });
      const mpE = Math.max(Number(suprafataParam) || 80, 15);
      const cp = String(conceptParam || '');
      const vis = cheiVizibile(Object.keys(NUME_TIP) as TipRetail[]);
      const tip: TipRetail = vis.includes(cp as TipRetail) ? cp as TipRetail : continutActiv().nou && vis.length ? vis[0] : /b[aă]c[aă]n/i.test(cp) ? 'bacanie' : /pet/i.test(cp) ? 'petshop' : /plafar|natur/i.test(cp) ? 'plafar' : /neperisab|en-?gros/i.test(cp) ? 'neperisabile' : 'proximitate';
      const m = retailNou(tip, mpE); const prog = PROGRAM_TIP[tip];
      const zl = zileLucrateLuna(prog);
      const k = retailCalc(m, zl, mpE);
      let ch = d.cheltuieli.filter(c => [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19].includes(c.id)).map(c => ({ ...c }));
      ch = ch.map(c => c.id === 2 ? { ...c, valoare: Math.round(mpE * 5 + m.vitrineFrig * 350), nota: 'Estimare: 5 lei pe mp și circa 350 lei pe lună pentru fiecare frigider comercial.' }
        : c.id === 4 ? { ...c, valoare: 100, nota: 'Estimare.' }
        : c.id === 5 ? { ...c, nume: 'Salubritate și reciclare ambalaje', valoare: Math.round(150 + mpE), nota: 'Estimare.' }
        : c.id === 7 ? { ...c, nume: 'Program de gestiune și casă (abonament)', valoare: 250, nota: 'Estimare.' }
        : c.id === 10 && !(tip === 'proximitate' || tip === 'bacanie' || tip === 'neperisabile') ? { ...c, valoare: 100 } : c);
      setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: k.pondere21 });
      setModelRetail(m); setProgram(prog);
      setMeniu(retailMeniu(m)); setClientiZi(m.bonuriZi); setStocuri(retailStocuri(m) as unknown as typeof stocuri); setPierderiPct(Math.round(k.pierderi * 10) / 10);
      setInvestitie([...devizRetail(m, mpE, zl, prog), ...d.investitie.filter(l => l.id === 'depozit_chirie')]); setPersonalRaw(retailPersonal(m, prog));
      const ap = agregaPersonal(retailPersonal(m, prog)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      setCheltuieli(cuChelt(ch));
      setProduseRaw([]);
    };

    // Magazin online / agenție de turism (estimări)
    const aplicaDerivateComert = (dom: 'magazin' | 'agentie') => {
      const d = derivaRestaurant({ concept: 'bistro', localitate: localitateParam, tipZona: tipZonaParam, suprafata: suprafataParam });
      const pastreaza = dom === 'magazin' ? [1, 2, 6, 11, 12, 13, 17] : [1, 2, 6, 7, 8, 11, 12, 13, 14, 17];
      let ch = d.cheltuieli.filter(c => pastreaza.includes(c.id)).map(c => ({ ...c }));
      setTaxeSetari({ ...SETARI_TAXE_IMPLICITE, pondere21: 100 });
      if (dom === 'magazin') {
        const m = modelStd(MAGAZIN_IMPLICIT);
        ch = ch.map(c => c.id === 1 ? { ...c, valoare: 0, nume: 'Chirie depozit', nota: 'Pune chiria dacă închiriezi un depozit.' }
          : c.id === 2 ? { ...c, valoare: 150, nota: 'Estimare.' }
          : c.id === 13 ? { ...c, valoare: 100, nota: 'Estimare (marfă, răspundere).' }
          : c.id === 17 ? { ...c, nume: 'Alt marketing (influenceri, e-mail, conținut)', valoare: 500, tip: 'fix', nota: 'Reclamele plătite sunt pe un rând separat, calculate din Venituri.' } : c);
        ch.push({ id: 9502, nume: 'Comisioane plăți și marketplace', categorie: 'financiar', valoare: m.comisionPlataPct + m.marketplacePct, tip: 'pct_venit', origine: 'estimat', nota: 'Calculat din Venituri → Comisioane.' });
        ch.push({ id: 9503, nume: 'Abonament platformă magazin și aplicații', categorie: 'operational', valoare: 300, tip: 'fix', origine: 'estimat', nota: 'Estimare.' });
        setModelMagazin(m); setProgram({ zile: 7, ore: 24 });
        setMeniu(magazinMeniu(m)); setClientiZi(Math.round(magazinComenziLuna(m) / zileLucrateLuna({ zile: 7, ore: 24 }) * 1000) / 1000);
        setInvestitie(devizMagazin(m)); setPersonalRaw(magazinPersonal(m));
        const ap = agregaPersonal(magazinPersonal(m)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      } else {
        const m = modelStd(AGENTIE_IMPLICIT);
        const mpE = Math.max(Number(suprafataParam) || 30, 10);
        ch = ch.map(c => c.id === 1 ? { ...c, valoare: Math.round(c.valoare * (m.punct === 'birou' ? 0.5 : 1)), nota: m.punct === 'birou' ? 'Birou, fără vitrină: am pus jumătate din chiria unui spațiu stradal. Estimare.' : c.nota }
          : c.id === 2 ? { ...c, valoare: Math.round(mpE * 4), nota: 'Estimare: 4 lei pe mp pe lună.' }
          : c.id === 7 ? { ...c, valoare: 400, nume: 'Sisteme de rezervare și CRM', nota: 'Estimare; unele platforme ale touroperatorilor sunt gratuite.' }
          : c.id === 17 ? { ...c, valoare: 2000, tip: 'fix', nota: 'Estimare; o agenție fără vitrină are nevoie de mai mult.' } : c);
        ch.push({ id: 9601, nume: 'Asigurare de insolvență (pachete proprii)', categorie: 'financiar', valoare: 0, tip: 'fix', origine: 'estimat', nota: 'Calculată din pachetele tale proprii; doar la agenția organizatoare.' });
        ch.push({ id: 9602, nume: 'Asigurare de răspundere profesională', categorie: 'operational', valoare: 150, tip: 'fix', origine: 'estimat', nota: 'Estimare.' });
        setModelAgentie(m); setProgram({ zile: 6, ore: 9 });
        const zl = zileLucrateLuna({ zile: 6, ore: 9 });
        setMeniu(agentieMeniu(m)); setClientiZi(Math.round(agentieRezervariLuna(m) / zl * 1000) / 1000);
        setInvestitie([...devizAgentie(m), ...d.investitie.filter(l => l.id === 'depozit_chirie')]); setPersonalRaw(agentiePersonal(m));
        const ap = agregaPersonal(agentiePersonal(m)); setAngajati(ap.angajati); setSalariuMediu(ap.salariuMediu);
      }
      setCheltuieli(cuChelt(ch));
      setProduseRaw([]);
    };

    // Fără cont: fiecare proiect din formular e un proiect separat în acest browser
    const fallbackLocal = () => {
      const deschide = (id: string) => { const pl = citesteLocal(id); if (!pl) return false; applyState(pl.state); setLocalId(pl.id); return true; };
      if (localParam && deschide(localParam)) { setLoaded(true); return; }
      if (params.get('buget')) {
        const cur = idCurent();
        const pl = cur ? citesteLocal(cur) : null;
        if (pl && aceeasiBaza(pl.state, { tip: tipAfacereParam, localitate: localitateParam, suprafata: suprafataParam, concept: conceptParam, cultura: params.get('cultura'), nume: params.get('nume_local') })) {
          applyState(pl.state); setLocalId(pl.id);
        } else {
          const id = idNou();
          setLocalId(id);
          if (tipAfacereParam === 'restaurant') aplicaDerivate();
          else if (domeniuDin(tipAfacereParam) !== 'restaurant') aplicaDerivateDomeniu(domeniuDin(tipAfacereParam) as Exclude<Domeniu, 'restaurant'>);
          try { localStorage.setItem('proiect_local_id', id); } catch { /* */ }
          const u = new URL(window.location.href); u.searchParams.set('local', id); window.history.replaceState(null, '', u.pathname + u.search);
        }
      } else {
        const cur = idCurent();
        if (!(cur && deschide(cur))) { const prim = listaLocale()[0]; if (prim) deschide(prim.id); }
      }
      setLoaded(true);
    };

    if (variantaParam) {
      citesteVarianta(proiectIdParam ?? localParam, variantaParam, !!proiectIdParam).then(v => {
        if (v) { applyState(v.stare); setBlocata(v); setLoaded(true); }
        else fallbackLocal();
      });
      return;
    }
    if (!proiectIdParam) {
      fallbackLocal();
      return;
    }
    const supabase = createClient();
    supabase.from('proiecte').select('*').eq('id', proiectIdParam).single()
      .then(({ data, error }) => {
        if (error || !data) {
          fallbackLocal();
          return;
        }
        const s = data.state as Record<string, unknown>;
        setLocuriVariante(LOCURI_INCLUSE + (Number((data as { locuri_extra?: number }).locuri_extra) || 0));
        applyState(s);
        localStorage.setItem('proiect_curent', JSON.stringify(s));
        setLoaded(true);
      });
   
  }, [proiectIdParam]);

  // ── Auto-create project when arriving from form (no proiect_id) ──
  useEffect(() => {
    if (!loaded || !user || proiectId) return;
    // Only auto-create if we came from the form (has form params in URL)
    if (!params.get('buget') && !proiectIdParam) return;
    const supabase = createClient();
    const projectState = {
      buget, suprafata, concept, localitate, tipAfacere, descriere, chaptersData,
      meniu, cheltuieli, stocuri, clientiZi, pierderiPct, rampaMuni, preDeschidereMuni,
      angajati, salariuMediu, scenariu, tipZona, personal, investitie, taxeSetari, produse, numeLocal, program, canale, finantare, capacitate, infoPlan, localCfg, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier,
    };
    const numeProiect = [tipAfacere, concept, localitate].filter(Boolean).join(' · ') || 'Proiect nou';
    supabase.from('proiecte').insert({
      user_id: user.id,
      state: projectState,
      nume: numeProiect,
      domeniu: tipAfacere,
      localitate: localitate || null,
      platit: isAdmin,
      platit_la: isAdmin ? new Date().toISOString() : null,
      pret_platit: isAdmin ? 0 : null,
    }).select('id').single().then(({ data }) => {
      if (data) setProiectId(data.id);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, user]);

  // ── Save function (called by debounce) ──
  const doSave = useCallback(async () => {
    setSaveStatus('saving');
    
    const projectState = {
      buget, suprafata, concept, localitate, tipAfacere, descriere, chaptersData,
      meniu, cheltuieli, stocuri, clientiZi, pierderiPct,
      rampaMuni, preDeschidereMuni, angajati, salariuMediu, scenariu,
      tipZona, personal, investitie, taxeSetari, produse, numeLocal, program, canale, finantare, capacitate, infoPlan, localCfg, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier,
    };
    
    // Always save to localStorage as backup
    if (!proiectId) salveazaLocal(localId ?? 'local', projectState as unknown as Record<string, unknown>);
    else { try { localStorage.setItem('proiect_curent', JSON.stringify(projectState)); } catch(e) {} }

    // If no user or no project ID, we only rely on localStorage (e.g. admin mode or new user)
    if (!user || !proiectId) {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
      return;
    }

    try {
      const supabase = createClient();
      const numeProiect = [tipAfacere, concept, localitate].filter(Boolean).join(' - ') || 'Proiect nou';
      const { error } = await supabase.from('proiecte').update({
        state: projectState,
        nume: numeProiect,
        domeniu: tipAfacere,
        localitate: localitate || null,
        actualizat_la: new Date().toISOString(),
      }).eq('id', proiectId);
      
      if (error) throw error;
      setSaveStatus('saved');
    } catch (e) {
      console.error(e);
      setSaveStatus('error');
    }
    setTimeout(() => setSaveStatus('idle'), 2000);
  }, [user, proiectId, localId, buget, suprafata, concept, localitate, tipAfacere, descriere, chaptersData,
      meniu, cheltuieli, stocuri, clientiZi, pierderiPct,
      rampaMuni, preDeschidereMuni, angajati, salariuMediu, scenariu, tipZona, personal, investitie, taxeSetari, produse, numeLocal, program, canale, finantare, capacitate, infoPlan, localCfg, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier]);

  // ── Auto-save debounce (3s after any data change) ──
  useEffect(() => {
    if (!loaded || blocata) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSave();
    }, 3000);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buget, suprafata, concept, localitate, tipAfacere, descriere, chaptersData, meniu, cheltuieli, stocuri, clientiZi, pierderiPct,
      rampaMuni, preDeschidereMuni, angajati, salariuMediu, scenariu, tipZona, personal, investitie, taxeSetari, produse, numeLocal, program, canale, finantare, capacitate, infoPlan, localCfg, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier, loaded, proiectId, blocata]);

  // ── Pensiune / salon: modelul se traduce în intrările motorului ──
  useEffect(() => {
    if (!loaded || blocata || domeniu === 'restaurant') return;
    if (arePropriu(domeniu)) {
      // motorul primește doar media lunară cu TVA, ca să aleagă regimul de TVA și de impozit
      const zr = Math.max(1, zileLucrateLuna(program));
      const ra = rezPropriu({})!;
      const brut = ra.venitLunar * (1 + cotaTvaMedie(taxeSetari) / 100);
      const ma = [{ id: 900, nume: 'Medie pe lună', pret: Math.round(brut / zr * 100) / 100, cost: 0, mix_pct: 100 }];
      if (JSON.stringify(ma) !== JSON.stringify(meniu)) setMeniu(ma);
      if (clientiZi !== 1) setClientiZi(1);
      return;
    }
    if (domeniu === 'retail') {
      const zr = zileLucrateLuna(program);
      const mr = retailMeniu(modelRetail); const st = retailStocuri(modelRetail); const kr = retailCalc(modelRetail, zr, suprafata);
      if (JSON.stringify(mr) !== JSON.stringify(meniu)) setMeniu(mr);
      if (modelRetail.bonuriZi !== clientiZi) setClientiZi(modelRetail.bonuriZi);
      if (JSON.stringify(st) !== JSON.stringify(stocuri)) setStocuri(st as unknown as typeof stocuri);
      const pr = Math.round(kr.pierderi * 10) / 10; if (pr !== pierderiPct) setPierderiPct(pr);
      if (taxeSetari.pondere21 !== kr.pondere21) setTaxeSetari({ ...taxeSetari, pondere21: kr.pondere21 });
      return;
    }
    const zl = zileLucrateLuna(program);
    const m = domeniu === 'pensiune' ? pensiuneMeniu(modelPensiune) : domeniu === 'salon' ? salonMeniu(modelSalon, program.ore)
      : domeniu === 'spalatorie' ? spalatorieMeniu(modelSpalatorie, program.ore) : domeniu === 'constructii' ? constructiiMeniu(modelConstructii, zl)
      : domeniu === 'magazin' ? magazinMeniu(modelMagazin) : agentieMeniu(modelAgentie);
    const cz = domeniu === 'pensiune' ? pensiuneClienti(modelPensiune) : domeniu === 'salon' ? salonCalc(modelSalon, program.ore).programari
      : domeniu === 'spalatorie' ? spalatorieCalc(modelSpalatorie, program.ore).spalari : domeniu === 'constructii' ? constructiiClienti(modelConstructii, zl)
      : Math.round((domeniu === 'magazin' ? magazinComenziLuna(modelMagazin) : agentieRezervariLuna(modelAgentie)) / Math.max(1, zl) * 1000) / 1000;
    if (JSON.stringify(m) !== JSON.stringify(meniu)) setMeniu(m);
    if (cz !== clientiZi) setClientiZi(cz);
    if (domeniu === 'spalatorie') return;
    if (domeniu === 'magazin' || domeniu === 'agentie') {
      const tinte: Record<number, number> = domeniu === 'magazin'
        ? { 9502: modelMagazin.comisionPlataPct + modelMagazin.marketplacePct }
        : { 9601: Math.round(agentieVolumPropriuLuna(modelAgentie) * modelAgentie.insolventaPct / 100) };
      if (cheltuieli.some(c => tinte[c.id] != null && c.valoare !== tinte[c.id])) setCheltuieli(cheltuieli.map(c => tinte[c.id] != null ? { ...c, valoare: tinte[c.id] } : c));
      return;
    }
    const idC = domeniu === 'pensiune' ? 9101 : domeniu === 'salon' ? 9201 : 9303;
    const val = domeniu === 'pensiune' ? comisionPlatformePct(modelPensiune) : domeniu === 'salon' ? (modelSalon.plata === 'comision' ? modelSalon.comision : 0) : modelConstructii.subcontractPct;
    const ex = cheltuieli.find(c => c.id === idC);
    if (ex && ex.valoare !== val) setCheltuieli(cheltuieli.map(c => c.id === idC ? { ...c, valoare: val } : c));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, blocata, domeniu, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier, program.ore, program.zile, personal, cheltuieli, investitie, buget, taxeSetari]);

  // ── Variante salvate ──
  useEffect(() => { if (loaded) listeazaVariante(proiectId ?? localId, !!(user && proiectId)).then(setVariante); }, [loaded, proiectId, localId, user]);
  const stareCurenta = () => ({
    buget, suprafata, concept, localitate, tipAfacere, descriere, chaptersData,
    meniu, cheltuieli, stocuri, clientiZi, pierderiPct, rampaMuni, preDeschidereMuni, angajati, salariuMediu, scenariu,
    tipZona, personal, investitie, taxeSetari, produse, numeLocal, program, canale, finantare, capacitate, infoPlan, localCfg, modelPensiune, modelSalon, modelSpalatorie, modelConstructii, modelMagazin, modelAgentie, modelRetail, modelAgro, modelDigital, modelB2b, modelAtelier,
  });
  const urlFara = (cheie: string) => { const u = new URL(window.location.href); u.searchParams.delete(cheie); return u.pathname + u.search; };

  const onConfirmMission = (key: string, val: number) => {
    setMissionStatus(prev => ({ ...prev, [key]: 'verificat' }));
    if (key === 'clienti_zi') setClientiZi(val);
    else if (key === 'salarii') setSalariuMediu(val);
    else if (key === 'chirie') {
      setCheltuieli(prev => prev.map(c => c.nume.toLowerCase().includes('chiri') ? { ...c, valoare: val } : c));
    } else if (key === 'cost_echipament') {
      const totalAcum = investitie.reduce((s, l) => s + (Number(l.valoare) || 0), 0) || 1;
      const r = val / totalAcum;
      setInvestitie(investitie.map(l => ({ ...l, valoare: Math.round(l.valoare * r), origine: 'estimat' })));
    } else if (key === 'pret_mediu') {
      const oldPretMediu = meniu.reduce((s, r) => s + (r.pret * r.mix_pct / 100), 0) || 1;
      const ratio = val / oldPretMediu;
      const pNou = produse.map(p => ({ ...p, pret: Math.round(p.pret * ratio * 10) / 10 }));
      setProduseRaw(pNou);
      setMeniu(prev => recalculeazaCosuri(pNou, prev.map(r => r.compo?.length ? r : { ...r, pret: Math.round(r.pret * ratio) })));
    }
  };

  // Taxe: regimul se alege din venitul brut estimat (care nu depinde de taxe), apoi se aplica in calcul
  const params_baza = [buget, suprafata, meniu, cheltuieli, stocuri, clientiZi,
    pierderiPct, rampaMuni, preDeschidereMuni, angajati, salariuMediu, scenariu, investitie] as const;
  const zileLuna = zileLucrateLuna(program);
  const rezBaza = useMemo(
    () => calculeaza(buildState(...params_baza, undefined, zileLuna, canale), config, TAXE, []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...params_baza, zileLuna, canale],
  );
  // un post cu salariu 0 (proprietarul neplătit) nu e angajat, deci nu deschide regimul micro
  const angajatiPlatiti = arePropriu(domeniu) ? personal.reduce((a, x) => a + (Number(x.brut) > 0 ? Number(x.nr) || 0 : 0), 0) : angajati;
  const taxeEf = useMemo(
    () => deriveazaTaxe(Number(rezBaza.venitBrut) || 0, taxeSetari, angajatiPlatiti, CURS_EUR_RON),
    [rezBaza.venitBrut, taxeSetari, angajatiPlatiti],
  );
  const taxeState = useMemo(
    () => ({ platitorTva: taxeEf.platitorTva, cotaTva: taxeEf.cotaTva, regim: taxeEf.regim, cotaImpozit: taxeEf.cotaImpozit }),
    [taxeEf],
  );
  const params_op = [...params_baza, taxeState, zileLuna, canale] as const;
  const costLivrari = livrari(canale, taxeState.cotaTva, taxeState.platitorTva).cost;

  // ── Fermă: calculul agro înlocuiește cash-flow-ul și rezultatele motorului ──
  const ctxAgro = (): AgroCtx => ({
    personalLuna: personal.reduce((a, x) => a + (Number(x.nr) || 0) * (Number(x.brut) || 0) * 1.0225, 0),
    fixeLuna: cheltuieli.filter(c => c.tip === 'fix').reduce((a, c) => a + (Number(c.valoare) || 0), 0),
    pctVenit: cheltuieli.filter(c => c.tip === 'pct_venit').reduce((a, c) => a + (Number(c.valoare) || 0), 0),
    investitie: investitie.reduce((a, l) => a + (Number(l.valoare) || 0), 0),
    capital: buget, regim: taxeEf.regim, cotaImpozit: taxeEf.cotaImpozit,
  });
  const oameniProd = (id: string) => personal.filter(x => x.id === id).reduce((a, x) => a + (Number(x.nr) || 0), 0);
  const setOameni = (dom: 'b2b' | 'atelier') => (n: number) => {
    const id = ID_PROD[dom];
    if (personal.some(x => x.id === id)) setPersonal(personal.map(x => x.id === id ? { ...x, nr: n } : x));
    else setPersonal([...personal, ...(dom === 'b2b' ? b2bPersonal(modelB2b, n) : atelierPersonal(modelAtelier, n)).filter(x => x.id === id)]);
  };
  const ctxLunar = (x: { scen?: Scen; clienti?: number; pret?: number } = {}): CtxLunar => ({
    ...ctxAgro(), chirieLuna: cheltuieli.filter(c => c.tip === 'fix' && /^chirie/i.test(c.nume.trim())).reduce((a, c) => a + (Number(c.valoare) || 0), 0),
    platitorTva: taxeEf.platitorTva, cotaTva: taxeEf.cotaTva, zileLuna, lunaStart: canale.lunaStart ?? 0,
    oameni: domeniu === 'b2b' || domeniu === 'atelier' ? oameniProd(ID_PROD[domeniu]) : 0, scen: x.scen, factorV: x.clienti, factorP: x.pret,
  });
  type ModSc = { clienti?: number; pret?: number; scen?: Scen };
  // rezultatul domeniilor cu calcul propriu; null pentru cele care merg pe motorul general
  const rezPropriu = (m: ModSc) => {
    if (domeniu === 'agro') {
      const fR = (m.clienti ?? 1) * (m.scen === 'pesimist' ? 1 - modelAgro.seceta / 100 : m.scen === 'optimist' ? 1 + modelAgro.anBun / 100 : 1);
      const fP = (m.pret ?? 1) * (m.scen === 'pesimist' ? 1 - modelAgro.pretMic / 100 : 1);
      return agroRezultat(modelAgro, { ...ctxAgro(), factorR: fR, factorP: fP, faraSprijin: m.scen === 'pesimist' });
    }
    if (domeniu === 'digital') return digitalRezultat(modelDigital, ctxLunar(m));
    if (domeniu === 'b2b') return b2bRezultat(modelB2b, ctxLunar(m));
    if (domeniu === 'atelier') return atelierRezultat(modelAtelier, ctxLunar(m));
    return null;
  };
  const patchPropriu = (r: Record<string, unknown>, m: ModSc = {}): Record<string, unknown> => {
    const x = rezPropriu(m);
    return x ? { ...r, ...x, sensibilitate: [] } : r;
  };

  // ── Simulări "ce-ar fi dacă" (pentru fila Rezultate) ──
  const personalMinusUnu = (pp: PostPersonal[]): PostPersonal[] | null => {
    const candidati = pp.filter(x => x.zona !== 'conducere' && (Number(x.nr) || 0) > 1);
    if (candidati.length === 0) return null;
    const tinta = candidati.find(x => x.id === 'ospatar') ?? candidati.sort((a, b) => b.nr - a.nr)[0];
    return pp.map(x => x.id === tinta.id ? { ...x, nr: x.nr - 1 } : x);
  };
  const calcCu = (m: { clienti?: number; pret?: number; marfa?: number; chirie?: number; personalMinus?: boolean; scen?: 'pesimist' | 'realist' | 'optimist' }) => {
    const meniuM = meniu.map(r => ({ ...r, pret: r.pret * (m.pret ?? 1), cost: r.cost * (m.marfa ?? 1) }));
    const chM = m.chirie ? cheltuieli.map(c => (c.tip === 'fix' && /^chirie/i.test(c.nume.trim())) ? { ...c, valoare: c.valoare * m.chirie! } : c) : cheltuieli;
    let ang = angajati, sal = salariuMediu;
    if (m.personalMinus) {
      const pp = personalMinusUnu(personal);
      if (pp) { const a = agregaPersonal(pp); ang = a.angajati; sal = a.salariuMediu; }
    }
    const st = buildState(buget, suprafata, meniuM, chM, stocuri, clientiZi * (m.clienti ?? 1), pierderiPct, rampaMuni, preDeschidereMuni, ang, sal, m.scen ?? scenariu, investitie, taxeState, zileLuna, canale);
    return patchPropriu(calculeaza(st, config, TAXE, []) as unknown as Record<string, unknown>, m);
  };
  const rezRealist = calcCu({ scen: 'realist' });
  const conceptAfisat = domeniu === 'agro' ? tplDin(modelAgro).nume : domeniu === 'digital' ? VAR_DIGITAL[modelDigital.varianta].nume : domeniu === 'b2b' ? VAR_B2B[modelB2b.varianta].nume : domeniu === 'atelier' ? VAR_ATELIER[modelAtelier.varianta].nume : domeniu === 'retail' ? NUME_TIP[modelRetail.tip] ?? concept : NUME_CONCEPT[concept] && concept.includes('__') ? NUME_CONCEPT[concept] : concept;
  const faraSpatiu = domeniu === 'digital' || domeniu === 'b2b' || domeniu === 'constructii' || domeniu === 'magazin';
  const marime = domeniu === 'agro' ? `${modelAgro.unitati} ${UNITATE_NUME[tplDin(modelAgro).unitate].scurt}` : faraSpatiu ? '' : suprafata ? `${suprafata} mp` : '';
  const pctPersonalVenit = (Number(rezRealist.venitLunar) || 0) > 0 ? personal.reduce((a, x) => a + x.nr * x.brut * 1.0225, 0) / (Number(rezRealist.venitLunar) || 1) * 100 : 0;
  const rezPesimist = calcCu({ scen: 'pesimist' });
  const rezOptimist = calcCu({ scen: 'optimist' });
  const pragTxt = () => {
    if (domeniu === 'restaurant') return undefined;
    const fx = Number(rezRealist.cheltuieliFixe) || 0, ct = (Number(rezRealist.profitOperational) || 0) + fx, vol = Number(rezRealist.clientiZiFinal) || 0;
    if (fx <= 0 || ct <= 0 || vol <= 0) return null;
    const U = UNITATE[domeniu], f = U.per === 'lună' ? zileLuna : 1, z = (x: number) => (Math.round(x * f * 10) / 10).toLocaleString('ro-RO');
    return `Ca să nu pierzi bani îți trebuie cel puțin ${z(fx * vol / ct)} ${U.plural} pe ${U.per}; tu ai estimat ${z(vol)}.`;
  };
  const pragRo = () => pragTxt()?.replace(/^Ca să nu pierzi bani îți trebuie cel puțin (.*); tu ai estimat (.*)\.$/, 'Pragul de rentabilitate este de $1, față de $2 estimat.') ?? null;
  const sceDom = scenariiDom(domeniu);
  const verdict = evalueaza(rezRealist, rezPesimist, buget, finantare, { prost: sceDom.prost, prag: pragTxt(), ani: arePropriu(domeniu) ? 5 : 3 });
  const scenariiDecizie = [
    { eticheta: 'Dacă merge prost', nota: sceDom.prost, r: rezPesimist },
    { eticheta: 'Estimarea de bază', nota: 'cifrele estimate de tine', r: rezRealist },
    { eticheta: 'Dacă merge bine', nota: sceDom.bun, r: rezOptimist },
  ].map(x => ({ eticheta: x.eticheta, nota: x.nota, profit: Number(x.r.profitNet) || 0, rec: x.r.lunaRecuperare as number | null, lipsa: Math.ceil(Math.max(0, -(Number(x.r.cashMinim) || 0)) / 1000) * 1000, venit: Number(x.r.venitLunar) || 0, cashMinim: Number(x.r.cashMinim) || 0 }));
  const [snapshot, setSnapshot] = useState<{ produse: ProdusMeniu[]; meniu: MenuItem[]; personal: PostPersonal[]; clientiZi: number } | null>(null);
  const aplicaActiune = (id: string) => {
    setSnapshot({ produse, meniu, personal, clientiZi });
    if (id === 'pret' || id === 'marfa') {
      const camp = id === 'pret' ? 'pret' : 'cost';
      const f = id === 'pret' ? 1.05 : 0.95;
      if (produse.length > 0) setProduse(produse.map(x => ({ ...x, [camp]: Math.round(x[camp] * f * 100) / 100 })));
      else setMeniu(meniu.map(x => ({ ...x, [camp]: Math.round(x[camp] * f * 100) / 100 })));
    } else if (id === 'clienti') {
      setClientiZi(Math.round(clientiZi * 1.1));
    } else if (id === 'personal') {
      const pp = personalMinusUnu(personal);
      if (pp) setPersonal(pp);
    }
  };
  const anuleazaActiune = () => {
    if (!snapshot) return;
    setProduseRaw(snapshot.produse); setMeniu(snapshot.meniu); setPersonal(snapshot.personal); setClientiZi(snapshot.clientiZi);
    setSnapshot(null);
  };

  const aplicaAutorizatii = (valoare: number, nota: string) => {
    const linie: LinieInvestitie = { id: 'autorizatii', nume: 'Autorizații, avize și casă de marcat', valoare, origine: 'estimat', nota };
    setInvestitie([...investitie.filter(l => l.id !== 'sisteme' && l.id !== 'autorizatii'), linie]);
  };

  const aplicaCheltuiala = (l: LinieCheltuiala) => {
    setCheltuieli(prev => {
      const ramase = prev.filter(c => !(l.inlocuieste.categorie ? c.categorie === l.inlocuieste.categorie : c.nume === l.inlocuieste.nume));
      const id = Math.max(0, ...prev.map(c => c.id)) + 1;
      return [...ramase, { id, nume: l.nume, categorie: l.categorie, valoare: l.valoare, tip: l.tip }];
    });
  };

  const grupuriInv = useMemo(
    () => { if (domeniu === 'pensiune') return GRUPURI_PENSIUNE; if (domeniu === 'salon') return GRUPURI_SALON; if (domeniu === 'spalatorie') return GRUPURI_SPALATORIE; if (domeniu === 'constructii') return GRUPURI_CONSTRUCTII; if (domeniu === 'magazin') return GRUPURI_MAGAZIN; if (domeniu === 'retail') return GRUPURI_RETAIL; if (domeniu === 'agro') return GRUPURI_AGRO; if (arePropriu(domeniu)) return GRUPURI_LUNAR; if (domeniu === 'agentie') return GRUPURI_AGENTIE; const d = derivaRestaurant({ concept, localitate, tipZona, suprafata }).grupuri; const ids = GRUPURI_GHID.map(g => g.id); return [...GRUPURI_GHID.map(g => d.find(x => x.id === g.id) ? { ...g, reperLei: null } : g), ...d.filter(x => !ids.includes(x.id))]; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [concept, localitate, tipZona, suprafata, domeniu],
  );
  const rezervaRestaurant = useMemo(
    () => derivaRestaurant({ concept, localitate, tipZona, suprafata }).rezervaRecomandata,
    [concept, localitate, tipZona, suprafata],
  );

  // restul domeniilor: cât coboară contul sub ce rămâne după investiție, în primul an
  const rezervaRecomandata = domeniu === 'restaurant' ? rezervaRestaurant : (() => {
    const dupa = buget - investitie.reduce((x, l) => x + (Number(l.valoare) || 0), 0);
    const an1 = ((rezRealist.serieCash as { luna: number; cash: number }[]) || []).filter(x => x.luna < 12).map(x => x.cash);
    return Math.ceil(Math.max(0, dupa - Math.min(dupa, ...an1)) / 1000) * 1000;
  })();
  const rezMotor = useMemo(
    () => calculeaza(buildState(...params_op), config, TAXE, []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...params_op],
  );
  const rez = arePropriu(domeniu) ? patchPropriu(rezMotor as unknown as Record<string, unknown>) as unknown as typeof rezMotor : rezMotor;

  const alerte = useMemo(
    () => evalueazaVerdict(rez, buildState(...params_op), config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rez, ...params_op],
  );

  const subtitle = [tipAfacere.charAt(0).toUpperCase() + tipAfacere.slice(1), concept, localitate]
    .filter(Boolean).join(' · ');

  const activeChapterObj = CHAPTERS.find(ch => ch.id === activeChapter)!;

  return (
    <div style={lay.root} className="dashboard-root">
      {/* ── Mobile chapter strip (below KPI bar, hidden on desktop) ── */}
      <div style={lay.mobileStripWrapper} className="mobile-strip-wrapper">
        <MobileChapterStrip pas0={etichete(domeniu).pas0}
          activeChapter={activeChapter}
          statuses={statuses}
          onSelect={setActiveChapter}
        />
      </div>

      {/* ── Page header ── */}
      <header style={lay.pageHeader} className="page-header">
        <div style={lay.pageHeaderInner} className="page-header-inner">
          <div>
            <h1 style={{ ...lay.pageTitle, fontSize: '1.0625rem' }}>
              {numeLocal
                ? `Planul pentru ${numeLocal}`
                : etichete(domeniu).titlu}
            </h1>
            <p style={{ ...lay.pageSub, margin: 0 }}>
              {[conceptAfisat, localitate, tipZona, marime, buget ? `buget ${buget.toLocaleString('ro-RO')} lei` : ''].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }} className="header-actions">
            {saveStatus !== 'idle' && (
              <span style={{
                fontSize: '0.75rem',
                color: saveStatus === 'saved' ? '#16a34a' : saveStatus === 'error' ? '#dc2626' : '#9ca3af',
                fontWeight: 500,
              }}>
                {saveStatus === 'saving' ? '⏳ Se salvează...' : saveStatus === 'error' ? '⚠ Nesalvat' : '✓ Salvat'}
              </span>
            )}
            {user && (
              <button onClick={() => router.push(isAdmin ? '/dashboard' : '/checkout?pret=99')} style={{ ...lay.backBtn, color: '#0f766e', fontWeight: 600 }}>
                + Proiect nou
              </button>
            )}
            {user && (
              <button onClick={() => router.push('/proiecte')} style={lay.backBtn}>
                📋 Proiectele mele
              </button>
            )}
            {isAdmin && (
              <span className="admin-badge" style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#0f766e', backgroundColor: '#ccfbf1', padding: '4px 10px', borderRadius: 999 }}>
                👑 Admin
              </span>
            )}
            <button 
              onClick={async () => {
                const supabase = createClient();
                await supabase.auth.signOut();
                router.push('/login');
              }} 
              style={{ ...lay.backBtn, color: '#ef4444' }}
              className="logout-btn-desktop"
            >
              Ieși din cont
            </button>
          </div>
        </div>
      </header>

      {/* ── Body: sidebar + content ── */}
      <div style={lay.body}>
        {/* Sidebar (desktop only) */}
        <div style={lay.sidebarWrapper} className="sidebar-wrapper">
          <Sidebar pas0={etichete(domeniu).pas0}
            activeChapter={activeChapter}
            statuses={statuses}
            onSelect={setActiveChapter}
          />
        </div>

        {/* Main content */}
        <main style={lay.content} className={blocata ? 'blocat' : undefined}>
          <div style={{ maxWidth: 960, margin: '0 auto', padding: '16px 28px 0', boxSizing: 'border-box' }} className="ghid-wrap">
            <VarianteBar variante={variante} locuri={locuriVariante} blocata={blocata}
              sugestieTitlu={`${concept || tipAfacere} cu ${personal.reduce((a, x) => a + x.nr, 0)} angajați, investiție ${Math.round(investitie.reduce((a, l) => a + l.valoare, 0) / 1000)} mii lei`}
              onSalveaza={async (titlu) => {
                const r = await salveazaVarianta(proiectId ?? localId, !!(user && proiectId), user?.id ?? null, titlu, stareCurenta(), {
                  venit: Number(rez.venitLunar) || 0, profit: Number(rez.profitNet) || 0, investitie: investitie.reduce((a, l) => a + l.valoare, 0),
                  angajati: personal.reduce((a, x) => a + x.nr, 0), clientiZi,
                }, locuriVariante);
                if (!r.ok) return r.motiv;
                setVariante(v => [...v, r.v]);
                return null;
              }}
              onDeschide={(v) => { const u = new URL(window.location.href); u.searchParams.set('varianta', v.id); window.location.href = u.pathname + u.search; }}
              onInapoi={() => { window.location.href = urlFara('varianta'); }}
              onPornesteDeAici={() => { setBlocata(null); window.history.replaceState(null, '', urlFara('varianta')); }} />
          </div>
          <div className="ghid-wrap" style={{ maxWidth: 960, margin: '0 auto', padding: '16px 28px 0', boxSizing: 'border-box' }}>
            <Ghid pas0={etichete(domeniu).pas0} capitolActiv={activeChapter} completate={narrativeChapters.filter(n => chapterCompletion[n]).length} total={narrativeChapters.length}
              mergi={(n: number) => { if (n === 2) { const urm = narrativeChapters.find(x => !chapterCompletion[x]); setActiveChapter(urm ?? 2); } else setActiveChapter(n); }}
              deschidePdf={handleAssembleFullPlan} />
          </div>
          {activeChapter === 7 ? (
            <Chapter7
              rez={rez as Record<string, unknown>}
              alerte={alerte as { id: string; nivel: string; mesaj: string }[]}
              meniu={meniu} setMeniu={setMeniu} produse={produse} setProduse={setProduse} program={program} setProgram={setProgram} canale={canale} setCanale={setCanale} costLivrari={costLivrari}
              finantare={finantare} setFinantare={setFinantare} verdict={verdict} scenariiDecizie={scenariiDecizie}
              calcCu={calcCu} aplicaActiune={aplicaActiune} anuleazaActiune={anuleazaActiune} poateAnula={!!snapshot} personalMinusPosibil={personalMinusUnu(personal) !== null} scenariu={scenariu}
              propuneEchipa={() => setPersonal(domeniu === 'pensiune' ? pensiunePersonal(modelPensiune) : domeniu === 'salon' ? salonPersonal(modelSalon) : domeniu === 'spalatorie' ? spalatoriePersonal(modelSpalatorie, program) : domeniu === 'constructii' ? constructiiPersonal(modelConstructii) : domeniu === 'magazin' ? magazinPersonal(modelMagazin) : domeniu === 'retail' ? retailPersonal(modelRetail, program) : domeniu === 'agro' ? agroPersonal(modelAgro) : domeniu === 'digital' ? digitalPersonal() : domeniu === 'b2b' ? b2bPersonal(modelB2b, oameniProd(ID_PROD.b2b) || VAR_B2B[modelB2b.varianta].oameni) : domeniu === 'atelier' ? atelierPersonal(modelAtelier, oameniProd(ID_PROD.atelier) || VAR_ATELIER[modelAtelier.varianta].oameni) : domeniu === 'agentie' ? agentiePersonal(modelAgentie) : cuEchipa(derivaRestaurant({ concept, localitate, tipZona, suprafata, program, locuri: capacitate.locuri ?? undefined }).personal))} locuri={capacitate.locuri ?? locuriPentru(concept, suprafata)}
              domeniu={domeniu}
              venituriDomeniu={domeniu === 'pensiune'
                ? <VenituriPensiune rez={rez as Record<string, unknown>} m={modelPensiune} setM={setModelPensiune} canale={canale} setCanale={setCanale} program={program} zileLuna={zileLuna} />
                : domeniu === 'salon' ? <VenituriSalon rez={rez as Record<string, unknown>} m={modelSalon} setM={setModelSalon} canale={canale} setCanale={setCanale} program={program} setProgram={setProgram} zileLuna={zileLuna} />
                : domeniu === 'spalatorie' ? <VenituriSpalatorie rez={rez as Record<string, unknown>} m={modelSpalatorie} setM={setModelSpalatorie} canale={canale} setCanale={setCanale} program={program} setProgram={setProgram} zileLuna={zileLuna} />
                : domeniu === 'constructii' ? <VenituriConstructii rez={rez as Record<string, unknown>} m={modelConstructii} setM={setModelConstructii} canale={canale} setCanale={setCanale} program={program} setProgram={setProgram} zileLuna={zileLuna} />
                : domeniu === 'magazin' ? <VenituriMagazin rez={rez as Record<string, unknown>} m={modelMagazin} setM={setModelMagazin} canale={canale} setCanale={setCanale} program={program} zileLuna={zileLuna} />
                : domeniu === 'retail' ? <VenituriRetail rez={rez as Record<string, unknown>} m={modelRetail} setM={setModelRetail} canale={canale} setCanale={setCanale} program={program} setProgram={setProgram} zileLuna={zileLuna} suprafata={suprafata} />
                : domeniu === 'digital' ? <VenituriDigital m={modelDigital} setM={setModelDigital} ctx={ctxLunar()} />
                : domeniu === 'b2b' ? <VenituriB2b m={modelB2b} setM={setModelB2b} ctx={ctxLunar()} setOameni={setOameni('b2b')} />
                : domeniu === 'atelier' ? <VenituriAtelier m={modelAtelier} setM={setModelAtelier} ctx={ctxLunar()} setOameni={setOameni('atelier')} />
                : domeniu === 'agro' ? <VenituriAgro m={modelAgro} setM={setModelAgro} ctx={ctxAgro()} />
                : domeniu === 'agentie' ? <VenituriAgentie rez={rez as Record<string, unknown>} m={modelAgentie} setM={setModelAgentie} canale={canale} setCanale={setCanale} zileLuna={zileLuna} /> : null}
              mergiLocal={() => { setActiveChapter(0); window.scrollTo({ top: 0 }); }} maxClienti={Math.round((capacitate.locuri ?? locuriPentru(concept, suprafata)) * (ROTATII_MAX[conceptKey(concept)] ?? 3) + (canale.terasaActiva === false ? 0 : canale.terasa.locuri) * (ROTATII_MAX[conceptKey(concept)] ?? 3) * 0.8)}
              capacitate={capacitate} setCapacitate={setCapacitate} suprafata={suprafata} locuriImplicit={locuriPentru(concept, suprafata)}
              echipaPentru={(l: number) => derivaRestaurant({ concept, localitate, tipZona, suprafata, program, locuri: l }).personal}
              cheltuieli={cheltuieli} setCheltuieli={setCheltuieli}
              stocuri={stocuri} setStocuri={setStocuri}
              clientiZi={clientiZi} setClientiZi={setClientiZi}
              pierderiPct={pierderiPct} setPierderiPct={setPierderiPct}
              rampaMuni={rampaMuni} setRampaMuni={setRampaMuni}
              preDeschidereMuni={preDeschidereMuni} setPreDeschidereMuni={setPreDeschidereMuni}
              angajati={angajati} setAngajati={setAngajati}
              salariuMediu={salariuMediu} setSalariuMediu={setSalariuMediu}
              personal={personal} setPersonal={setPersonal}
              taxe={taxeEf} taxeSetari={taxeSetari} setTaxeSetari={setTaxeSetari}
              investitie={investitie} setInvestitie={setInvestitie}
              buget={buget} rezervaRecomandata={rezervaRecomandata} grupuriInv={grupuriInv}
              missionStatus={missionStatus}
              onConfirmMission={onConfirmMission}
              renderBlurred={renderBlurred}
              
              
            />
          ) : activeChapter === 0 && domeniu !== 'restaurant' ? (
            <div style={ch7.wrap}>
              {domeniu === 'pensiune'
                ? <GhidPensiune m={modelPensiune} setM={setModelPensiune} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={(zero) => setCheltuieli(cheltuieli.map(c => c.id === 1 ? { ...c, valoare: zero ? 0 : derivaRestaurant({ concept: 'bistro', localitate, tipZona, suprafata }).chirieLunara } : c))} />
                : domeniu === 'spalatorie' ? <GhidSpalatorie m={modelSpalatorie} setM={setModelSpalatorie} program={program} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={(zero) => setCheltuieli(cheltuieli.map(c => c.id === 1 ? { ...c, valoare: zero ? 0 : Math.round(suprafata * 8) } : c))} />
                : domeniu === 'constructii' ? <GhidConstructii m={modelConstructii} setM={setModelConstructii} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={(zero) => setCheltuieli(cheltuieli.map(c => c.id === 1 ? { ...c, valoare: zero ? 0 : 2500 } : c))} />
                : domeniu === 'magazin' ? <GhidMagazin m={modelMagazin} setM={setModelMagazin} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={(zero) => setCheltuieli(cheltuieli.map(c => c.id === 1 ? { ...c, valoare: zero ? 0 : 2500 } : c))} />
                : domeniu === 'retail' ? <GhidRetail m={modelRetail} setM={setModelRetail} program={program} setProgram={setProgram} zileLuna={zileLuna} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />
                : domeniu === 'digital' ? <GhidDigital m={modelDigital} setM={setModelDigital} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />
                : domeniu === 'b2b' ? <GhidB2b m={modelB2b} setM={setModelB2b} oameni={oameniProd(ID_PROD.b2b)} setOameni={setOameni('b2b')} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={(zero) => setCheltuieli(cheltuieli.map(c => c.id === 1 ? { ...c, valoare: zero ? 0 : 2500 } : c))} />
                : domeniu === 'atelier' ? <GhidAtelier m={modelAtelier} setM={setModelAtelier} oameni={oameniProd(ID_PROD.atelier)} setOameni={setOameni('atelier')} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />
                : domeniu === 'agro' ? <GhidAgro m={modelAgro} setM={setModelAgro} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />
                : domeniu === 'agentie' ? <GhidAgentie m={modelAgentie} setM={setModelAgentie} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />
                : <GhidSalon m={modelSalon} setM={setModelSalon} suprafata={suprafata} investitie={investitie} setInvestitie={setInvestitie} setPersonal={setPersonal}
                    onCompletat={() => setLocalCfg({ ...normalizeazaLocal(localCfg, suprafata, concept), completat: true })} mergiLa={() => { setActiveChapter(7); window.scrollTo({ top: 0 }); }}
                    setChirieZero={() => {}} />}
            </div>
          ) : activeChapter === 0 ? (
            <div style={ch7.wrap}>
              {renderBlurred(<LocalTau cfg={normalizeazaLocal(localCfg, suprafata, concept)} setCfg={setLocalCfg} suprafata={suprafata} conceptKey={conceptKey(concept)} concept={concept}
                cap={capacitate} setCap={setCapacitate} locuriImplicit={locuriPentru(concept, suprafata)}
                terasaActiva={canale.terasaActiva === true || (canale.terasaActiva !== false && canale.terasa.locuri > 0)} locuriTerasa={canale.terasa.locuri}
                setTerasa={(a: boolean, l: number) => setCanale({ ...canale, terasaActiva: a, terasa: { ...canale.terasa, locuri: l } })}
                clientiZi={clientiZi} program={program} investitie={investitie} setInvestitie={setInvestitie} cheltuieli={cheltuieli} setCheltuieli={setCheltuieli}
                echipaPentru={(l: number) => derivaRestaurant({ concept, localitate, tipZona, suprafata, program, locuri: l }).personal} setPersonal={setPersonal}
                mergiLa={(n: number) => { setActiveChapter(n); window.scrollTo({ top: 0 }); }} />)}
            </div>
          ) : activeChapter === 9 ? (
            renderBlurred(<Chapter9 rez={rez as Record<string, unknown>} buget={buget} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} missionStatus={missionStatus} onConfirmMission={onConfirmMission} />)
          ) : activeChapter === 1 ? (
            <div style={ch7.wrap}>
              {renderBlurred(<Capitol nr={1} title="Rezumat executiv" fields={[]} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={() => construiesteRezumat((getConfigDomeniu(tipAfacere) as unknown as { rezumat: CfgRezumat }).rezumat, chaptersData, { altDomeniu: domeniu === 'restaurant' ? undefined : { nume: numeDomeniu(tipAfacere), prag: pragRo(), ani: arePropriu(domeniu) ? 5 : 3, atentie: verdict.conditii }, rez: rez as unknown as Record<string, unknown>, concept: conceptAfisat, localitate, suprafata, capital: buget, locuri: locuriPentru(concept, suprafata), alerte: alerte as unknown as { nivel: string; mesaj: string }[] })} isAutoGenerated isBlocked={!allNarrativeCompleted} blockedMessage="Acest capitol se generează automat pe baza celorlalte capitole. Asigură-te că ai completat toate celelalte capitole înainte de a-l asambla." onCompletionChange={(val) => handleCompletionChange(1, val)} chapterData={chaptersData[1]} onChangeChapterData={(d) => handleChapterDataChange(1, d)} />)}
            </div>
          ) : activeChapter === 2 ? (
            <div style={ch7.wrap}>
              <FirmaCard info={infoPentru(infoPlan, domeniu === 'restaurant')} setInfo={setInfoPlan} rest={domeniu === 'restaurant'} />
              {(capCfg.capitol2 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={2} title="Concept și poziționare" cfg={capCfg.capitol2 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata, localitate, locuri: locuriPentru(concept, suprafata) }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[2]} onChangeChapterData={(d) => handleChapterDataChange(2, d)} onComplete={(val) => handleCompletionChange(2, val)} />)
                : renderBlurred(<Capitol2Ghidat nr={2} title="Concept și poziționare" state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} descriere={descriere} onChangeDescriere={setDescriere} onComplete={(val) => handleCompletionChange(2, val)} />)}
            </div>
          ) : activeChapter === 3 ? (
            <div style={ch7.wrap}>
              <PiataCard rest={domeniu === 'restaurant'} info={infoPlan} setInfo={setInfoPlan} />
              {(capCfg.capitol3 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={3} title="Piața și locația" cfg={capCfg.capitol3 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[3]} onChangeChapterData={(d) => handleChapterDataChange(3, d)} onComplete={(val) => handleCompletionChange(3, val)} />)
                : renderBlurred(<Capitol nr={3} title="Piața și locația" fields={cap3Fields} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={asambleazaCapitol3} onCompletionChange={(val) => handleCompletionChange(3, val)} chapterData={chaptersData[3]} onChangeChapterData={(d) => handleChapterDataChange(3, d)} />)}
            </div>
          ) : activeChapter === 4 ? (
            <div style={ch7.wrap}>
              {(capCfg.capitol4 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={4} title="Analiza concurenței" cfg={capCfg.capitol4 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[4]} onChangeChapterData={(d) => handleChapterDataChange(4, d)} onComplete={(val) => handleCompletionChange(4, val)} />)
                : renderBlurred(<Capitol nr={4} title="Analiza concurenței" fields={cap4Fields} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={asambleazaCapitol4} onCompletionChange={(val) => handleCompletionChange(4, val)} chapterData={chaptersData[4]} onChangeChapterData={(d) => handleChapterDataChange(4, d)} />)}
              <div style={{ marginTop: 20 }}><SwotCard rest={domeniu === 'restaurant'} info={infoPlan} setInfo={setInfoPlan} rez={rez as Record<string, unknown>} pctPersonal={pctPersonalVenit} foodCost={Number((rez as { meniu?: { foodCostPct?: number } }).meniu?.foodCostPct) || 0} /></div>
            </div>
          ) : activeChapter === 5 ? (
            <div style={ch7.wrap}>
              {(capCfg.capitol5 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={5} title="Plan operațional" cfg={capCfg.capitol5 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[5]} onChangeChapterData={(d) => handleChapterDataChange(5, d)} onComplete={(val) => handleCompletionChange(5, val)} />)
                : renderBlurred(<Capitol nr={5} title="Plan operațional" fields={cap5Fields} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={asambleazaCapitol5} onCompletionChange={(val) => handleCompletionChange(5, val)} chapterData={chaptersData[5]} onChangeChapterData={(d) => handleChapterDataChange(5, d)} />)}
              <div style={{ marginTop: 20 }}><OrganigramaCard rest={domeniu === 'restaurant'} info={infoPlan} setInfo={setInfoPlan} personal={personal} /></div>
            </div>
          ) : activeChapter === 6 ? (
            <div style={ch7.wrap}>
              {(capCfg.capitol6 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={6} title="Autorizații" cfg={capCfg.capitol6 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[6]} onChangeChapterData={(d) => handleChapterDataChange(6, d)} onComplete={(val) => handleCompletionChange(6, val)} surseMap={getConfigDomeniu(tipAfacere).surse_autorizatii as unknown as SurseMap} onAplicaInvestitie={aplicaAutorizatii} />)
                : renderBlurred(<Capitol nr={6} title="Autorizații" fields={[]} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={() => [{ titlu: "", text: "Sistemul a generat automat lista de autorizații necesare din configurație." }]} isAutoGenerated onCompletionChange={(val) => handleCompletionChange(6, val)} chapterData={chaptersData[6]} onChangeChapterData={(d) => handleChapterDataChange(6, d)} />)}
            </div>
          ) : activeChapter === 8 ? (
            <div style={ch7.wrap}>
              {(capCfg.capitol8 as unknown as CapitolCfg).blocuri
                ? renderBlurred(<CapitolBlocuri nr={8} title="Marketing" cfg={capCfg.capitol8 as unknown as CapitolCfg} state={{ clienti_zi: clientiZi, suprafata_mp: suprafata }} rez={rez as unknown as { meniu?: { pretMediu?: number } }} zonaForm={tipZona} chapterData={chaptersData[8]} onChangeChapterData={(d) => handleChapterDataChange(8, d)} onComplete={(val) => handleCompletionChange(8, val)} onAplicaCheltuieli={aplicaCheltuiala} />)
                : renderBlurred(<Capitol nr={8} title="Marketing" fields={cap8Fields} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={asambleazaCapitol8} onCompletionChange={(val) => handleCompletionChange(8, val)} chapterData={chaptersData[8]} onChangeChapterData={(d) => handleChapterDataChange(8, d)} />)}
            </div>
          ) : activeChapter === 10 ? (
            <div style={ch7.wrap}>
              {(capCfg as unknown as { capitol10?: { pasi_fixe?: unknown[] } }).capitol10?.pasi_fixe
                ? renderBlurred(<PlanActiune title="Plan de acțiune" cfg={capCfg.capitol10 as unknown as import('../components/PlanActiune').CapitolActiuneCfg} surse={[3, 4, 5, 6, 8].map(n => ({ nr: n, cfg: (capCfg as unknown as Record<string, CapitolCfg>)['capitol' + n], data: chaptersData[n] }))} chapterData={chaptersData[10]} onChangeChapterData={(d) => handleChapterDataChange(10, d)} onComplete={(val) => handleCompletionChange(10, val)} />)
                : renderBlurred(<Capitol nr={10} title="Plan de acțiune" fields={cap10Fields} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} onAssemble={asambleazaCapitol10} onCompletionChange={(val) => handleCompletionChange(10, val)} chapterData={chaptersData[10]} onChangeChapterData={(d) => handleChapterDataChange(10, d)} />)}
            </div>
          ) : (
            renderBlurred(<ChapterPlaceholder chapter={activeChapterObj} state={{ ...buildState(...params_op), concept, localitate, tip_afacere: tipAfacere }} rez={rez} />)
          )}
        </main>
      </div>

      {/* ── Global Assemble Button ── */}
      <div className="floating-assemble-btn" style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 100 }}>
        <button
          onClick={handleAssembleFullPlan}
          style={{
            backgroundColor: '#0f766e',
            color: 'white', padding: '12px 24px', borderRadius: 999,
            fontWeight: 600, border: 'none', cursor: 'pointer',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
          title={!allNarrativeCompleted ? "Poți vedea planul oricând; capitolele necompletate apar marcate" : "Generare PDF"}
        >
          📄 {allNarrativeCompleted ? 'Generare PDF' : 'Previzualizare plan'}
        </button>
      </div>

      {/* ── Document plan complet (tipar / PDF) ── */}
      {showFullPlanPreview && (
        <PlanDocument
          domeniu={domeniu}
          concept={conceptAfisat || (domeniu === 'restaurant' ? '' : numeDomeniu(tipAfacere))} marime={marime} numeLocal={numeLocal} localitate={localitate} suprafata={faraSpatiu || domeniu === 'agro' ? 0 : suprafata}
          chapters={chaptersData} chapterTitles={CHAPTERS.filter(c => c.id > 0).map(c => ({ id: c.id, title: c.title }))}
          cfg={{ ...getConfigDomeniu(tipAfacere), ...capCfg } as unknown as Record<string, unknown>}
          rez={rez as unknown as Record<string, unknown>}
          investitie={investitie} personal={personal} cheltuieli={cheltuieli} meniu={meniu}
          catLabels={CAT_LABELS}
          alerte={alerte as unknown as { nivel: string; mesaj: string }[]}
          taxe={taxeEf}
          surse={[]}
          info={infoPentru(infoPlan, domeniu === 'restaurant')}
          produse={produse} program={program} buget={buget} finantare={finantare} verdict={verdict} scenarii={scenariiDecizie}
          lipsa={narrativeChapters.filter(n => !chapterCompletion[n])} onMergiCapitol={(n: number) => { setShowFullPlanPreview(false); setActiveChapter(n); }}
          clientiZi={clientiZi} rampaLuni={rampaMuni} canale={canale} tipZona={tipZona} rezRealist={rezRealist}
          onClose={() => setShowFullPlanPreview(false)}
        />
      )}

      {/* ── Bottom Nav Mobile ── */}
      <div className="bottom-nav-mobile">
        <button
          className={`bottom-nav-btn ${activeChapter === 7 ? 'active' : ''}`}
          onClick={() => { setActiveChapter(7); setShowChapterDrawer(false); }}
        >
          <span className="bottom-nav-icon">📊</span>
          <span>Estimare financiară</span>
        </button>
        <button
          className={`bottom-nav-btn ${showChapterDrawer ? 'active' : ''}`}
          onClick={() => setShowChapterDrawer(true)}
        >
          <span className="bottom-nav-icon">📋</span>
          <span>Capitole</span>
        </button>
        <button
          className="bottom-nav-btn"
          onClick={() => { 
            handleAssembleFullPlan();
            setShowChapterDrawer(false);
          }}
        >
          <span className="bottom-nav-icon">📄</span>
          <span>{allNarrativeCompleted ? 'Generare PDF' : 'Previzualizare'}</span>
        </button>
        <button
          className="bottom-nav-btn"
          onClick={async () => {
            const supabase = createClient();
            await supabase.auth.signOut();
            router.push('/login');
          }}
          style={{ color: '#ef4444' }}
        >
          <span className="bottom-nav-icon">🚪</span>
          <span>Ieși</span>
        </button>
      </div>

      {/* ── Chapter Drawer Mobile ── */}
      <div className={`chapter-drawer-overlay ${showChapterDrawer ? 'open' : ''}`} onClick={() => setShowChapterDrawer(false)} />
      <div className={`chapter-drawer ${showChapterDrawer ? 'open' : ''}`}>
        <div className="drawer-handle" />
        <ul className="drawer-list">
          {user && (
            <li>
              <button
                onClick={() => { router.push('/proiecte'); setShowChapterDrawer(false); }}
                className="drawer-item"
                style={{ color: '#0f766e', fontWeight: 600 }}
              >
                <span style={{ fontSize: '1rem' }}>📋</span>
                <span className="drawer-title">Proiectele mele</span>
                <span className="drawer-arrow">→</span>
              </button>
            </li>
          )}
          {CHAPTERS.map(ch => {
            const isActive = ch.id === activeChapter;
            return (
              <li key={ch.id}>
                <button
                  onClick={() => { setActiveChapter(ch.id); setShowChapterDrawer(false); }}
                  className={`drawer-item ${isActive ? 'active' : ''}`}
                >
                  <StatusDot status={statuses[ch.id]} />
                  <span className="drawer-num">{ch.id}.</span>
                  <span className="drawer-title">{ch.id === 0 ? etichete(domeniu).pas0 : ch.title}</span>
                  <span className="drawer-arrow">→</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Sticky Banner for Preview ── */}

      {/* ── Unlock Modal ── */}
      {showUnlockModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
          <div style={{
            backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 400,
            padding: 24, display: 'flex', flexDirection: 'column', gap: 16,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#111', fontWeight: 600 }}>
              Această funcție e disponibilă după deblocare
            </h3>
            <p style={{ margin: 0, fontSize: '0.9375rem', color: '#4b5563', lineHeight: 1.5 }}>
              Deblochează acum pentru 149 lei și accesează toate cifrele, tabelele editabile și exportul PDF.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              <button
                onClick={handleUnlock}
                style={{
                  width: '100%', padding: '12px', backgroundColor: '#0f766e', color: 'white',
                  border: 'none', borderRadius: 8, fontWeight: 600, fontSize: '1rem', cursor: 'pointer'
                }}
              >
                Deblochează — 149 lei
              </button>
              <button
                onClick={() => setShowUnlockModal(false)}
                style={{
                  width: '100%', padding: '12px', backgroundColor: 'transparent', color: '#6b7280',
                  border: '1px solid #d1d5db', borderRadius: 8, fontWeight: 500, fontSize: '0.9375rem', cursor: 'pointer'
                }}
              >
                Poate mai târziu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Unlocked Toast ── */}
      {showUnlockedToast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 3000,
          backgroundColor: '#10b981', color: 'white', padding: '12px 24px',
          borderRadius: 8, fontWeight: 500, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
        }}>
          ✓ Simulare deblocată — bine ai venit!
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page export
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', color: '#6b7280', fontSize: '0.9rem' }}>
        Se încarcă simularea…
      </div>
    }>
      <DashboardInner />
    </Suspense>
  );
}

