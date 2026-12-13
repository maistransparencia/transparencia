const SIGLAS = ["RPPS", "RGPS", "INSS", "CADPREV", "CAPREM", "CNPJ", "FGTS"];

/** Texto da fonte todo em caixa alta vira frase normal (siglas conhecidas ficam); texto que já mistura maiúsculas e minúsculas fica como está. */
export function toSentenceCase(text: string): string {
  const trimmed = text.trim();
  if (trimmed === "" || trimmed !== trimmed.toUpperCase()) return trimmed;
  const lower = trimmed.toLowerCase().replace(/\p{L}+/gu, (palavra) => {
    const sigla = palavra.toUpperCase();
    return SIGLAS.includes(sigla) ? sigla : palavra;
  });
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
