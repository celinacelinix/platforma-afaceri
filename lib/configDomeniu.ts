import restaurant from '@/configs/restaurant.json';

// Configurari de continut per domeniu (capitolele 2-8).
// Adaugarea unui domeniu nou = un fisier JSON in /configs + o linie aici.
export type ConfigDomeniu = typeof restaurant;

const CONFIGURI: Record<string, ConfigDomeniu> = {
  restaurant,
};

export function getConfigDomeniu(domeniu?: string): ConfigDomeniu {
  return (domeniu && CONFIGURI[domeniu]) || restaurant;
}
