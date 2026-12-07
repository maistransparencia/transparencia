import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = { title: "Componentes/Resumo da cidade" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const selo =
  "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-semibold text-[11px]";

const tons = {
  ok: `${selo} border-ok-text/40 bg-ok-fill/10 text-ok-text`,
  warn: `${selo} border-warn-text/40 bg-warn-fill/10 text-warn-text`,
  danger: `${selo} border-danger-text/40 bg-danger-fill/10 text-danger-text`,
  neutro: `${selo} border-line bg-line2/40 text-mute2 font-medium`,
};

const linhas = [
  {
    tema: "Gasto com pessoal",
    tom: "warn",
    texto: "Acima do limite prudencial",
    valor: "52,95%",
  },
  { tema: "Saúde", tom: "ok", texto: "Acima dos 15% exigidos", valor: "40,9%" },
  { tema: "Educação", tom: "neutro", texto: "Em andamento", valor: "15,6%" },
  { tema: "Exemplo", tom: "danger", texto: "No limite máximo", valor: "54,1%" },
] as const;

export const Linhas: Story = {
  render: () => (
    <div className="max-w-sm">
      {linhas.map((linha) => (
        <a
          key={linha.tema}
          href="#card"
          className="border-line hover:bg-line2 focus-visible:outline-focus-ring flex min-h-15 items-center justify-between gap-3 border-b py-2 focus-visible:outline-2"
        >
          <span className="flex flex-col items-start gap-1">
            <span className="text-ink text-sm font-semibold">{linha.tema}</span>
            <span className={tons[linha.tom]}>{linha.texto}</span>
          </span>
          <span className="stat-value-sm">{linha.valor}</span>
        </a>
      ))}
    </div>
  ),
};

export const RodapeDoCard: Story = {
  render: () => (
    <div className="max-w-sm">
      {[
        { fonte: "SIOPS", rotulo: "Ver detalhes" },
        { fonte: "SICONFI", rotulo: "Ver por entidade" },
      ].map((item) => (
        <footer
          key={item.fonte}
          className="border-line flex min-h-11 items-center justify-between gap-3 border-t"
        >
          <p className="caption">Fonte: {item.fonte}</p>
          <a
            href="#detalhe"
            className="text-brand-text focus-visible:outline-focus-ring inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-2"
          >
            {item.rotulo}
          </a>
        </footer>
      ))}
    </div>
  ),
};

const segmentos = [
  { rotulo: "Em andamento", quantidade: 30, fill: "bg-ok-fill" },
  { rotulo: "Paradas", quantidade: 1, fill: "bg-warn-fill" },
  { rotulo: "Concluídas", quantidade: 12, fill: "bg-brand-fill" },
  { rotulo: "Não iniciadas", quantidade: 4, fill: "bg-ink" },
];

export const BarraSegmentada: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <div
        role="img"
        aria-label="Obras por situação"
        className="bg-track flex h-3 w-full"
      >
        {segmentos.map((item) => (
          <span
            key={item.rotulo}
            className={`block h-full ${item.fill}`}
            style={{ width: `${(item.quantidade / 47) * 100}%` }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 md:flex md:flex-wrap md:gap-y-1">
        {segmentos.map((item) => (
          <li key={item.rotulo} className="flex items-center gap-2 text-sm">
            <span
              aria-hidden="true"
              className={`block size-3 shrink-0 ${item.fill}`}
            />
            <span className="text-mute2">{item.rotulo}</span>
            <span className="numeric text-ink ml-auto font-semibold md:ml-0 md:text-left md:font-serif">
              {item.quantidade}
            </span>
          </li>
        ))}
      </ul>
    </div>
  ),
};
