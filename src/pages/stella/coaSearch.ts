// coaSearch — type-to-search for every category / account picker in STELLA (7 Dec 2026).
//
// Brandon, 7 Dec money-loop walk: "the what it is for doesn't have a search. I should be able to type
// fuel and it should pull that up". One rule for every picker: the words you type are matched against the
// account's name, its number, and a short list of plain synonyms (fuel -> 6050 Vehicle & Fuel, gas ->
// Vehicle & Fuel, wages -> Payroll). The picker is CoaPicker.tsx; the inbox's own box used this same box
// before (CoaCombobox) and is now CoaPicker too.

export interface PickAccount {
  coa_account_id: string;
  code?: string | null;
  name: string;
  type?: string | null;
  is_active?: boolean | number | null;
}

/** A word you might type -> words an account's name might hold. Lower case, whole words or stems. */
export const COA_SYNONYMS: Record<string, string[]> = {
  fuel: ["fuel", "vehicle", "auto"],
  gas: ["fuel", "vehicle", "utilit"],
  gasoline: ["fuel", "vehicle"],
  diesel: ["fuel", "vehicle"],
  truck: ["vehicle", "fuel", "auto"],
  car: ["vehicle", "fuel", "auto"],
  mileage: ["vehicle", "auto"],
  oil: ["vehicle", "repair", "maintenance"],
  tires: ["vehicle", "repair", "maintenance"],
  payroll: ["payroll", "wage", "salar"],
  wages: ["payroll", "wage", "salar"],
  salary: ["payroll", "wage", "salar"],
  staff: ["payroll", "wage", "salar", "contract"],
  employees: ["payroll", "wage", "salar"],
  rent: ["rent", "lease"],
  lease: ["rent", "lease"],
  phone: ["phone", "telephone", "utilit", "communic"],
  internet: ["internet", "utilit", "communic", "telephone"],
  electric: ["utilit", "electric"],
  power: ["utilit", "electric"],
  water: ["utilit", "water"],
  ads: ["advertis", "marketing"],
  advertising: ["advertis", "marketing"],
  facebook: ["advertis", "marketing"],
  google: ["advertis", "marketing", "software"],
  marketing: ["advertis", "marketing"],
  software: ["software", "subscription", "dues"],
  subscription: ["software", "subscription", "dues"],
  insurance: ["insurance"],
  repair: ["repair", "maintenance"],
  repairs: ["repair", "maintenance"],
  maintenance: ["repair", "maintenance"],
  supplies: ["suppl", "material", "cost of goods"],
  materials: ["material", "suppl", "cost of goods"],
  mulch: ["material", "suppl", "cost of goods"],
  tools: ["tool", "equipment", "suppl"],
  equipment: ["equipment", "tool"],
  meals: ["meal", "entertain"],
  food: ["meal", "entertain"],
  lunch: ["meal", "entertain"],
  travel: ["travel"],
  hotel: ["travel"],
  tax: ["tax"],
  taxes: ["tax"],
  fees: ["fee", "bank", "merchant"],
  bank: ["bank", "fee"],
  stripe: ["fee", "merchant", "processing"],
  subcontractor: ["contract", "subcontract"],
  contractor: ["contract", "subcontract"],
  sales: ["revenue", "sales", "income", "service"],
  income: ["revenue", "sales", "income", "service"],
  customer: ["revenue", "sales", "income", "service"],
  refund: ["refund", "return"],
  loan: ["loan", "interest"],
  interest: ["interest", "loan"],
  owner: ["owner", "equity", "draw"],
  draw: ["owner", "draw"],
  office: ["office"],
  postage: ["office", "postage", "shipping"],
  shipping: ["shipping", "postage", "freight"],
  uniforms: ["uniform", "suppl"],
  training: ["training", "education", "dues"],
  legal: ["legal", "profession"],
  accountant: ["profession", "account"],
};

function words(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

export function accountLabel(a: { code?: string | null; name: string }): string {
  return a.code ? `${a.code}: ${a.name}` : a.name;
}

/** Does this account answer every word typed (word by word, AND)? Each word may match the number, the
 *  name (anywhere in it) or a synonym of the word. */
export function accountMatches(a: PickAccount, query: string): boolean {
  const ws = words(query);
  if (ws.length === 0) return true;
  const hay = `${a.code || ""} ${a.name}`.toLowerCase();
  return ws.every((w) => {
    if (hay.includes(w)) return true;
    const syn = COA_SYNONYMS[w];
    return !!syn && syn.some((s) => hay.includes(s));
  });
}

export interface PickResult {
  matches: PickAccount[];
  /** How many of `matches` (the first ones) are the preferred type. */
  preferredCount: number;
}

/** Search the list. `preferredType` ("expense" | "revenue" | ...) goes first; within a group a direct
 *  name/number hit goes before a synonym-only hit. Inactive accounts are never offered. */
export function searchAccounts(accounts: PickAccount[], query: string, preferredType?: string | null): PickResult {
  const q = query.trim().toLowerCase();
  const live = accounts.filter((a) => a.is_active !== false && a.is_active !== 0);
  const rank = (a: PickAccount) => (!q || `${a.code || ""} ${a.name}`.toLowerCase().includes(q) ? 0 : 1);
  const hit = live.filter((a) => accountMatches(a, query));
  const pref = preferredType ? hit.filter((a) => a.type === preferredType) : [];
  const rest = preferredType ? hit.filter((a) => a.type !== preferredType) : hit;
  const by = (x: PickAccount, y: PickAccount) => rank(x) - rank(y);
  const p = [...pref].sort(by);
  const r = [...rest].sort(by);
  return { matches: [...p, ...r], preferredCount: p.length };
}
