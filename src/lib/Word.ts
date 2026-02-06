export interface WordOptions {
  lists: string[];
  matchMethod: number;
  repeat: number;
  separators: number | boolean;
  sub: string;
  case?: number; // Inferred from usage in badWords.ts (options.case)
}
