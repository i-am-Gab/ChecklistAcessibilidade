import { ChevronDown, Image, Settings } from "lucide-react";
import { useId, useState } from "react";
import {
  checklistResults,
  type ChecklistResult,
  type ChecklistCategory,
  type ChecklistItem,
} from "../../../../mocks/checklists.mock";
import type { CamadaId } from "../../checklist.config";
import styles from "./ChecklistCategorySection.module.css";
import { calculateProgress, reviewSummary } from "../../checklist.utils";
import { getCategory } from "../../../../data/categories";

type ChecklistCategorySectionProps = {
  category: ChecklistCategory;
  categoryItems: ChecklistItem[];
  layerId: CamadaId;
  imageUrls?: Record<string | number, string>;
  correctionsOnly: boolean;
  onResult: (itemId: number, result: ChecklistResult, subItemId?: string) => void;
  onOpenVariations?: (
    type: "Visualização" | "Busca",
  ) => void;
  renderTextWithColorIndicator: (
    text: string,
    colorIndicator?: string,
  ) => React.ReactNode;
};

export default function ChecklistCategorySection({
  category,
  categoryItems,
  layerId,
  imageUrls = {},
  correctionsOnly,
  onResult,
  onOpenVariations,
  renderTextWithColorIndicator,
}: ChecklistCategorySectionProps) {
  const [expanded, setExpanded] = useState(true);
  const sectionId = useId();
  const progress = calculateProgress(categoryItems);
  if (correctionsOnly && !progress.corrections) return null;

  const categoryName = getCategory(category).nome;
  const categoryImageKey = `categoria-${category}`;

  return (
    <section className={styles.categoryCard}>
      <div className={styles.categorySummary}>
        <div className={styles.categorySummaryContent}>
          <h2 className={styles.categoryTitle}>
            <button type="button" className={styles.categoryToggle} aria-expanded={expanded} aria-controls={`${sectionId}-items`} onClick={() => setExpanded((value) => !value)}>
              {categoryName} <span className={styles.categoryCounter}>{reviewSummary(progress)}</span>
              <ChevronDown className={`${styles.chevron} ${expanded ? styles.chevronExpanded : ""}`} aria-hidden="true" />
            </button>
          </h2>

          {layerId === 3 && imageUrls[categoryImageKey] && (
            <a
              href={imageUrls[categoryImageKey]}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={styles.categoryPrintButton}
              aria-label={`Ver Print de ${categoryName} (abre em nova aba)`}
            >
              <Image className={styles.categoryPrintIcon} aria-hidden="true" />
              <span className={styles.desktopOnly}>Ver Print</span>
            </a>
          )}

          {layerId === 3 &&
            category === "tela-visualizacao" && (
              <button
                type="button"
                aria-label="Configurar variação da Tela de Visualização"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenVariations?.("Visualização");
                }}
                className={styles.variationButton}
              >
                <Settings className={styles.variationIcon} aria-hidden="true" />
                <span className={styles.desktopOnly}>
                  Configurar Variação
                </span>
              </button>
            )}

          {layerId === 3 &&
            category === "tela-busca" && (
              <button
                type="button"
                aria-label="Configurar variação da Tela de Busca/Listagem"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenVariations?.("Busca");
                }}
                className={styles.variationButton}
              >
                <Settings className={styles.variationIcon} aria-hidden="true" />
                <span className={styles.desktopOnly}>
                  Configurar Variação
                </span>
              </button>
            )}
        </div>

      </div>

      <div id={`${sectionId}-items`} hidden={!expanded} className={styles.itemsWrapper}>
        {categoryItems.map(item => {
          const summary = calculateProgress([item]);
          if (correctionsOnly && !summary.corrections) return null;
          return (
            <div key={item.id} className={styles.itemCard}>
              <div className={styles.itemLabel}>
                <div className={styles.itemContent}>
                  <div className={styles.itemHeader}>
                    <h3 className={styles.itemTitle}>
                      {renderTextWithColorIndicator(item.text, item.colorIndicator)}
                    </h3>

                    {layerId === 3 && imageUrls[item.id] && (
                      <a
                        href={imageUrls[item.id]}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className={styles.itemPrintButton}
                        aria-label={`Ver Print de ${item.text} (abre em nova aba)`}
                      >
                        <Image className={styles.itemPrintIcon} aria-hidden="true" />
                        <span className={styles.desktopOnly}>
                          Ver Print
                        </span>
                      </a>
                    )}
                  </div>

                  {item.description && (
                    <div id={`${sectionId}-description-${item.id}`} className={styles.itemDescription}>
                      {item.description}
                    </div>
                  )}

                  {item.subItems?.length ? (
                    <>
                      <p className={styles.categoryCounter}>{reviewSummary(summary)}</p>
                      <div className={styles.subItemsWrapper}>
                        {item.subItems.filter(sub => !correctionsOnly || sub.result === "Precisa de correção").map(sub => (
                          <div key={sub.id} className={styles.subItemCard}>
                            <div className={styles.subItemContent}>
                              <div className={styles.subItemTitle}>{renderTextWithColorIndicator(sub.text, sub.colorIndicator)}</div>
                              {sub.description && <div id={`${sectionId}-sub-${sub.id}`} className={styles.subItemDescription}>{sub.description}</div>}
                              <ResultSelect name={`${item.text} — ${sub.text}`} result={sub.result}
                                descriptionId={sub.description ? `${sectionId}-sub-${sub.id}` : undefined}
                                onChange={result => onResult(item.id, result, sub.id)} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <ResultSelect name={item.text} result={item.result}
                      descriptionId={item.description ? `${sectionId}-description-${item.id}` : undefined}
                      onChange={result => onResult(item.id, result)} />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ResultSelect({ name, result, descriptionId, onChange }: {
  name: string;
  result: ChecklistResult;
  descriptionId?: string;
  onChange: (result: ChecklistResult) => void;
}) {
  return (
    <label className={styles.resultLabel}>
      Resultado<span className="sr-only"> de {name}</span>
      <select data-result={result} value={result} aria-describedby={descriptionId} onChange={event => onChange(event.target.value as ChecklistResult)}>
        {checklistResults.map(option => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}
