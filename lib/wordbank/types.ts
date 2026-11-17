export type BankLevel = 'A1' | 'A2' | 'B1' | 'B2';
export type BankCat = 'daily' | 'noun' | 'verb' | 'adjective' | 'expression' | 'saying' | 'proverb';
/** Per level and category: one item per line, "term | forbidden, forbidden, forbidden | meaning". */
export type BankData = Partial<Record<BankLevel, Partial<Record<BankCat, string>>>>;
export type BankItem = {id: string; lang: string; term: string; level: BankLevel; cat: BankCat; meaning: string; taboo: string[]};
