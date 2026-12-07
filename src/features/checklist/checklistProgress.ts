import { getCategoriesForLayer } from "../../data/categories";
import { checklistResults, type ChecklistItem, type ChecklistResult, type ChecklistSubItem } from "../../mocks/checklists.mock";
import type { ChecklistSelection } from "./checklistUrl";

type DraftScope = Pick<ChecklistSelection, "layer" | "screen">;
type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
// Mantém a navegação funcional mesmo quando o navegador bloqueia ou esgota o armazenamento.
const unsavedDrafts = new Map<string, ChecklistItem[]>();

export function getDraftKey({ layer, screen }: DraftScope) {
  return `checklist-acessibilidade:progresso:v1:${layer}:${screen ?? "geral"}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readResult(value: Record<string, unknown>, version: number): ChecklistResult | undefined {
  if (version === 1) {
    if (typeof value.checked === "boolean") return value.checked ? "Atende" : "Não avaliado";
    return undefined;
  }
  return checklistResults.find(result => result === value.result);
}

export function readChecklistDraft(scope: DraftScope, storage?: DraftStorage): {
  available: boolean;
  items?: ChecklistItem[];
} {
  try {
    const raw = (storage ?? window.localStorage).getItem(getDraftKey(scope));
    const unsaved = unsavedDrafts.get(getDraftKey(scope));
    if (unsaved) return { available: false, items: unsaved };
    if (!raw) return { available: true };
    const draft: unknown = JSON.parse(raw);
    const categories = new Set<string>(getCategoriesForLayer(scope.layer).map(category => category.id));
    if (!isRecord(draft) || (draft.version !== 1 && draft.version !== 2) || !Array.isArray(draft.items)) {
      return { available: true };
    }
    const items: ChecklistItem[] = [];
    for (const item of draft.items) {
      if (!isRecord(item) || typeof item.id !== "number" || !Number.isFinite(item.id) ||
          typeof item.text !== "string" || typeof item.category !== "string" || !categories.has(item.category)) return { available: true };
      const result = readResult(item, draft.version);
      if (!result) return { available: true };
      let subItems: ChecklistSubItem[] | undefined;
      if (item.subItems !== undefined) {
        if (!Array.isArray(item.subItems)) return { available: true };
        subItems = [];
        for (const sub of item.subItems) {
          if (!isRecord(sub) || typeof sub.id !== "string" || typeof sub.text !== "string") return { available: true };
          const subResult = readResult(sub, draft.version);
          if (!subResult) return { available: true };
          subItems.push({ id: sub.id, text: sub.text, result: subResult });
        }
      }
      items.push({ id: item.id, category: item.category as ChecklistItem["category"], text: item.text, result, subItems });
    }
    return { available: true, items };
  } catch (error) {
    // Conteúdo local inválido não impede o uso; bloqueio do armazenamento é informado na tela.
    return { available: error instanceof SyntaxError, items: unsavedDrafts.get(getDraftKey(scope)) };
  }
}

export function saveChecklistDraft(scope: DraftScope, items: ChecklistItem[], storage?: DraftStorage) {
  try {
    const progress = items.map(({ id, category, text, result, subItems }) => ({
      id, category, text, result,
      ...(subItems ? { subItems: subItems.map(({ id, text, result }) => ({ id, text, result })) } : {}),
    }));
    (storage ?? window.localStorage).setItem(getDraftKey(scope), JSON.stringify({ version: 2, items: progress }));
    unsavedDrafts.delete(getDraftKey(scope));
    return true;
  } catch {
    unsavedDrafts.set(getDraftKey(scope), items);
    return false;
  }
}
