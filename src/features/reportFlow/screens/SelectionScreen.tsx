import React from "react";
import { styles } from "../../../theme/styles";

export interface SelectableItem<T = number | string> {
  id: T;
  label: string;
  code?: string;
  subtitle?: string;
}

interface Props<T = number | string> {
  title: string;
  items: SelectableItem<T>[];
  onSelect: (id: T) => void;
  isLoading?: boolean;
  emptyState?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
}

export const SelectionScreen = <T extends number | string = number | string>({
  title,
  items,
  onSelect,
  isLoading,
  emptyState,
  searchValue,
  onSearchChange,
  searchPlaceholder,
}: Props<T>) => {
  return (
    <div style={styles.section}>
      <div style={styles.sectionHeader}>
        <h2 style={styles.heading}>{title}</h2>
        <span style={{ fontSize: "12px", color: "#667085", fontWeight: 500 }}>
          {items?.length || 0} items
        </span>
      </div>

      {onSearchChange && (
        <input
          placeholder={searchPlaceholder || "Buscar..."}
          value={searchValue || ""}
          onChange={(event) => onSearchChange(event.target.value)}
          style={styles.input}
        />
      )}

      {isLoading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
          Cargando datos...
        </div>
      ) : (
        <div style={styles.scrollableY}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {items && items.length > 0 ? (
              items.map((item) => (
                <div
                  key={String(item.id)}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(item.id);
                    }
                  }}
                  style={{
                    ...styles.listItem,
                    gap: "14px",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#172033", lineHeight: "1.45" }}>
                      {item.label}
                    </div>
                    {item.subtitle && (
                      <div style={{ fontSize: "11px", color: "#64748B", marginTop: "4px" }}>
                        {item.subtitle}
                      </div>
                    )}
                  </div>

                  {item.code && (
                    <span
                      style={{
                        backgroundColor: "#EBF3FF",
                        color: "#003B73",
                        padding: "5px 10px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                        fontFamily: "monospace",
                        border: "1px solid #C9DDF6",
                      }}
                    >
                      {item.code}
                    </span>
                  )}
                </div>
              ))
            ) : emptyState ? (
              emptyState
            ) : (
              <div style={{ padding: "40px", textAlign: "center", color: "#667085", fontStyle: "italic" }}>
                No se encontraron elementos.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
