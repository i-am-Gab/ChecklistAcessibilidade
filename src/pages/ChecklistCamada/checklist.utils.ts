import {
  checklistsMock,
  getChecklistCamada03Items,
  type ChecklistCategory,
  type ChecklistResult,
  type ChecklistItem,
  type VariacaoTelaBusca,
  type VariacaoTelaVisualizacao,
} from "../../mocks/checklists.mock";
import type { CamadaId } from "./checklist.config";

export function getChecklistItemsByLayer(
  camadaId: CamadaId,
  variacaoTelaBusca: VariacaoTelaBusca,
  variacaoTelaVisualizacao: VariacaoTelaVisualizacao,
): ChecklistItem[] {
  if (camadaId === 3) {
    return getChecklistCamada03Items(
      variacaoTelaBusca,
      variacaoTelaVisualizacao,
    );
  }

  return checklistsMock[camadaId].items;
}

export function getChecklistImageUrlsByLayer(
  camadaId: CamadaId,
) {
  return camadaId === 3
    ? checklistsMock[3].imageUrls ?? {}
    : {};
}

export function groupItemsByCategory(items: ChecklistItem[]) {
  return items.reduce<Record<ChecklistCategory, ChecklistItem[]>>(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<ChecklistCategory, ChecklistItem[]>,
  );
}

export function filterCategories(
  groupedItems: Record<ChecklistCategory, ChecklistItem[]>,
  categoriasSelecionadas?: ChecklistCategory[],
) {
  if (!categoriasSelecionadas) return groupedItems;

  return Object.fromEntries(
    Object.entries(groupedItems).filter(([category]) =>
      categoriasSelecionadas.includes(
        category as ChecklistCategory,
      ),
    ),
  ) as Record<ChecklistCategory, ChecklistItem[]>;
}

export function calculateProgress(items: ChecklistItem[]) {
  let totalItems = 0;
  let completedItems = 0;
  let passed = 0;
  let corrections = 0;
  for (const item of items) {
    for (const leaf of item.subItems?.length ? item.subItems : [item]) {
      totalItems++;
      if (leaf.result !== "Não avaliado") completedItems++;
      if (leaf.result === "Atende") passed++;
      if (leaf.result === "Precisa de correção") corrections++;
    }
  }
  const applicable = passed + corrections;
  const progress = totalItems ? Math.round(100 * completedItems / totalItems) : 0;
  const compliance = applicable ? Math.round(100 * passed / applicable) : null;
  return { totalItems, completedItems, passed, corrections, applicable, compliance, progress };
}

export function reviewSummary({ completedItems, totalItems, corrections }: ReturnType<typeof calculateProgress>) {
  const issues = corrections === 1 ? "1 precisa de correção" : `${corrections} precisam de correção`;
  return `${completedItems} de ${totalItems} avaliados${corrections ? " · " + issues : ""}`;
}

export function setChecklistResult(items: ChecklistItem[], itemId: number, result: ChecklistResult, subItemId?: string) {
  return items.map(item => {
    if (item.id !== itemId) return item;
    if (!item.subItems?.length) return { ...item, result };
    return { ...item, subItems: item.subItems.map(sub => sub.id === subItemId ? { ...sub, result } : sub) };
  });
}

// IDs podem ser reutilizados entre variações. Só preservamos o estado quando
// a categoria e o conteúdo também identificam o mesmo requisito.
export function reconcileChecklistItems(previous: ChecklistItem[], next: ChecklistItem[]): ChecklistItem[] {
  return next.map((item) => {
    const existing = previous.find((candidate) => candidate.id === item.id && candidate.category === item.category && candidate.text === item.text);
    if (!existing) return item;
    if (item.subItems?.length) {
      const subItems = item.subItems.map((subItem) => ({
        ...subItem,
        result: existing.subItems?.find((candidate) => candidate.id === subItem.id && candidate.text === subItem.text)?.result ?? "Não avaliado",
      }));
      return { ...item, subItems };
    }
    return { ...item, result: existing.subItems?.length ? item.result : existing.result };
  });
}
