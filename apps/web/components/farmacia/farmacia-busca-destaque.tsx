"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface FarmaciaBuscaDestaqueProps {
  action: string;
  defaultValue?: string;
  exemplos: { nomePrincipioAtivo: string; href: string }[];
}

/** Busca da Resposta: formulário GET (`?q=`) com rótulo visível, botão de limpar e atalhos "Remédios comuns". Alvos de 44 px; a ordem do DOM é a ordem visual. */
export function FarmaciaBuscaDestaque({
  action,
  defaultValue = "",
  exemplos,
}: FarmaciaBuscaDestaqueProps) {
  const [termo, setTermo] = useState(defaultValue);

  // O formulário não remonta a cada busca (o foco fica no campo); o texto acompanha a busca da URL.
  useEffect(() => {
    setTermo(defaultValue);
  }, [defaultValue]);

  return (
    <div className="space-y-2">
      <Form
        action={`${action}#resultados`}
        role="search"
        aria-label="Busca de remédios"
        className="space-y-1"
      >
        <label htmlFor="farmacia-busca" className="block font-semibold">
          Qual remédio você procura?
        </label>
        <div className="border-ink bg-page flex items-center gap-2 rounded-md border-2 p-1 pl-3">
          <Search
            className="text-mute2 hidden h-[18px] w-[18px] shrink-0 sm:block"
            aria-hidden="true"
          />
          <input
            id="farmacia-busca"
            name="q"
            type="search"
            minLength={2}
            required
            value={termo}
            onChange={(evento) => setTermo(evento.target.value)}
            placeholder="Nome do remédio ou da substância"
            autoComplete="off"
            className="text-ink placeholder:text-mute2 min-h-11 min-w-0 flex-1 bg-transparent text-[17px] outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          {(termo.length > 0 || defaultValue.length > 0) && (
            <Link
              href={action}
              aria-label="Limpar busca"
              className="text-mute2 hover:bg-line2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-lg"
            >
              <span aria-hidden="true">×</span>
            </Link>
          )}
          {/* No celular só a lupa, para o campo ganhar espaço na mesma linha. */}
          <button
            type="submit"
            className="bg-ink text-onink hover:bg-ink/80 focus-visible:ring-brand inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-[15px] font-semibold focus-visible:ring-2 focus-visible:outline-none sm:px-6"
          >
            <Search className="h-5 w-5 sm:hidden" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Buscar</span>
          </button>
        </div>
      </Form>
      {exemplos.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-1">
          <span className="caption mr-2">Remédios comuns:</span>
          {exemplos.map((exemplo) => (
            <Link
              key={exemplo.nomePrincipioAtivo}
              href={exemplo.href}
              className="text-brand-text inline-flex min-h-11 items-center px-1.5 underline underline-offset-4"
            >
              {exemplo.nomePrincipioAtivo}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
