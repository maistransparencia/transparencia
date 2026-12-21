import { describe, expect, it } from "vitest";
import * as ui from "../../index";

describe("barrel de @transparencia/ui", () => {
  it.each([
    "SectionHeader",
    "ExternalLinkPill",
    "CountList",
    "ShareMeter",
    "KPICard",
    "SegmentedButton",
    "Badge",
    "ModalDialog",
    "ThresholdMeter",
    "VereditoBadge",
    "ResumoLinha",
    "CardRodape",
    "LeiLink",
    "BarraSegmentada",
    "AlertBox",
    "CollapsibleSection",
    "corDoGrafico",
    "coresDoGrafico",
  ])("exporta %s", (nome) => {
    expect(ui).toHaveProperty(nome);
  });
});
