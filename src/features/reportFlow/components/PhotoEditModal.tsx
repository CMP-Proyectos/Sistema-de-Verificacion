import React, { useRef } from "react";
import { styles } from "../../../theme/styles";
import { isCuadroTexto, getOpcionesSeleccion } from "../../../utils/activity";
import { ActivityDynamicFields } from "./ActivityDynamicFields";

interface Props {
  open: boolean;
  previewUrl: string;
  comment: string;
  latitud: number | null;
  longitud: number | null;
  Actividad: string;
  Grupo: string;
  especificacion: string;
  onLatitudChange: (val: number | null) => void;
  onLongitudChange: (val: number | null) => void;
  onEspecificacionChange: (val: string) => void;
  onCommentChange: (val: string) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
  onSave: () => void;
  isSaving?: boolean;
}

export const PhotoEditModal = ({
  open,
  previewUrl,
  comment,
  latitud,
  longitud,
  Actividad,
  Grupo,
  especificacion,
  onLatitudChange,
  onLongitudChange,
  onEspecificacionChange,
  onCommentChange,
  onFileSelect,
  onClose,
  onSave,
  isSaving = false,
}: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPatActivity = isCuadroTexto({ Nombre_Actividad: Actividad, Grupo });
  const isSeleccion = getOpcionesSeleccion({ Nombre_Actividad: Actividad, Grupo });

  if (!open) return null;

  return (
    <div style={styles.modalOverlay}>
      <div
        style={{
          ...styles.modalCard,
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <h3 style={styles.heading}>Editar Registro</h3>

        {previewUrl && (
          <img
            src={previewUrl}
            style={{
              width: "100%",
              borderRadius: "4px",
              marginBottom: "12px",
              border: "1px solid #CBD5E1",
            }}
            alt="Preview"
          />
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isSaving}
          style={{
            ...styles.btnSecondary,
            width: "100%",
            marginBottom: "16px",
            opacity: isSaving ? 0.6 : 1,
            cursor: isSaving ? "not-allowed" : "pointer",
          }}
        >
          Cambiar Foto
        </button>

        <input
          ref={fileInputRef}
          type="file"
          onChange={onFileSelect}
          style={{ display: "none" }}
          accept="image/*"
        />

        <label style={styles.label}>Comentario</label>
        <input
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          style={styles.input}
        />

        <label style={styles.label}>Latitud</label>
        <input
          type="number"
          step="any"
          value={latitud ?? ""}
          onChange={(e) => {
            const valor = e.target.value;
            onLatitudChange?.(valor === "" ? null : parseFloat(valor));
          }}
          style={styles.input}
        />

        <label style={styles.label}>Longitud</label>
        <input
          type="number"
          step="any"
          value={longitud ?? ""}
          onChange={(e) => {
            const valor = e.target.value;
            onLongitudChange?.(valor === "" ? null : parseFloat(valor));
          }}
          style={styles.input}
        />

        <ActivityDynamicFields
          isPatActivity={isPatActivity}
          isSeleccion={isSeleccion}
          value={especificacion}
          onChange={onEspecificacionChange}
        />

        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
          <button
            onClick={onClose}
            disabled={isSaving}
            style={{
              ...styles.btnSecondary,
              width: "50%",
              opacity: isSaving ? 0.6 : 1,
              cursor: isSaving ? "not-allowed" : "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            onClick={onSave}
            disabled={isSaving}
            style={{
              ...styles.btnPrimary,
              width: "50%",
              marginTop: 0,
              opacity: isSaving ? 0.7 : 1,
              cursor: isSaving ? "not-allowed" : "pointer",
              backgroundColor: isSaving ? "#64748B" : styles.btnPrimary.backgroundColor,
            }}
          >
            {isSaving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
};
