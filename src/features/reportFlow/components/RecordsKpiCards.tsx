import React from "react";
import { styles } from "../../../theme/styles";
import {
  formatMetricValue,
  type RecordsDashboardSummary,
} from "../../../utils/recordsAnalytics";

interface Props {
  summary: RecordsDashboardSummary;
  scopeLabel: string;
  isLoading?: boolean;
}

const kpiCardStyle: React.CSSProperties = {
  backgroundColor: "#F8FAFC",
  border: "1px solid #E2E8F0",
  borderRadius: "14px",
  padding: "14px",
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
};

const kpiTitleStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: "700",
  color: "#64748B",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
};

const kpiValueStyle: React.CSSProperties = {
  fontSize: "20px",
  fontWeight: "800",
  color: "#0F172A",
  lineHeight: "1.15",
};

const kpiSubtitleStyle: React.CSSProperties = {
  fontSize: "11px",
  color: "#64748B",
  fontWeight: "500",
};

export const RecordsKpiCards = ({
  summary,
  scopeLabel,
  isLoading = false,
}: Props) => {
  const clampedPct = Math.max(0, Math.min(100, summary.overallPercentage));
  const progressColor = clampedPct >= 100 ? "#10B981" : "#003366";

  return (
    <div
      style={{
        ...styles.card,
        maxHeight: "none",
        overflow: "visible",
        padding: "16px",
        marginBottom: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap",
          marginBottom: "14px",
        }}
      >
        <h3 style={{ ...styles.subheading, margin: 0, fontSize: "15px", fontWeight: "700" }}>
          Resumen de Avance
        </h3>
        <span
          style={{
            fontSize: "11px",
            fontWeight: "700",
            color: "#003366",
            backgroundColor: "#EFF6FF",
            border: "1px solid #BFDBFE",
            borderRadius: "999px",
            padding: "4px 10px",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={scopeLabel}
        >
          {scopeLabel}
        </span>
      </div>

      {isLoading ? (
        <div style={{ padding: "18px 0", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
          Calculando indicadores...
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
            gap: "10px",
          }}
        >
          {/* 1. Avance General */}
          <div style={kpiCardStyle}>
            <span style={kpiTitleStyle}>Avance General</span>
            <span style={{ ...kpiValueStyle, color: progressColor }}>
              {summary.overallPercentage.toFixed(1)}%
            </span>
            <div
              style={{
                width: "100%",
                height: "6px",
                backgroundColor: "#E2E8F0",
                borderRadius: "999px",
                overflow: "hidden",
                marginTop: "2px",
              }}
            >
              <div
                style={{
                  width: `${clampedPct}%`,
                  height: "100%",
                  backgroundColor: progressColor,
                  borderRadius: "999px",
                  transition: "width 0.25s ease",
                }}
              />
            </div>
          </div>

          {/* 2. Completadas */}
          <div style={kpiCardStyle}>
            <span style={kpiTitleStyle}>Completadas</span>
            <span style={kpiValueStyle}>
              {formatMetricValue(summary.completedCount, summary.mode)}
              <span style={{ fontSize: "13px", fontWeight: "600", color: "#64748B" }}>
                {" "}
                / {formatMetricValue(summary.totalScheduled, summary.mode)}
              </span>
            </span>
            <span style={kpiSubtitleStyle}>{summary.unitLabel} ejecutadas</span>
          </div>

          {/* 3. Pendientes */}
          <div style={kpiCardStyle}>
            <span style={kpiTitleStyle}>Pendientes</span>
            <span style={{ ...kpiValueStyle, color: summary.pendingCount > 0 ? "#D97706" : "#10B981" }}>
              {formatMetricValue(summary.pendingCount, summary.mode)}
            </span>
            <span style={kpiSubtitleStyle}>por ejecutar</span>
          </div>

          {/* 4. Calidad (Sup / Esp) */}
          <div style={kpiCardStyle}>
            <span style={kpiTitleStyle}>Calidad (Sup / Esp)</span>
            <span style={{ ...kpiValueStyle, color: "#0284C7" }}>
              {summary.verifiedEitherCount}
            </span>
            <span style={kpiSubtitleStyle}>
              Sup: {summary.verifiedSupervisorCount} · Esp: {summary.verifiedSpecialistCount}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
