import React from "react";
import { styles } from "../../../theme/styles";

type Option = {
  value: string;
  label: string;
};

interface ActivityDynamicFieldsProps {
  isPatActivity: boolean;
  isSeleccion: Option[] | null;
  value: string;
  onChange: (value: string) => void;
  onFocus?: (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => void;
  showHints?: boolean;
}

export const ActivityDynamicFields = ({
  isPatActivity,
  isSeleccion,
  value,
  onChange,
  onFocus,
  showHints = false,
}: ActivityDynamicFieldsProps) => {
  if (isPatActivity) {
    return (
      <div style={{ marginTop: "14px" }}>
        <label style={styles.label}>Especificación</label>
        {showHints && (
          <>
            <label style={styles.label}>Instalación PAT: Ingresar Ohms</label>
            <label style={styles.label}>Tendido de Conductor: Ingresar medicion (m) de conductor</label>
            <label style={styles.label}>Conexión de acometida: Ingresar medicion (m) de conductor</label>
            <label style={styles.label}>Instalación de medidor: Ingresar numero de serie</label>
          </>
        )}
        <input
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          placeholder="Ingrese la especificación"
          style={styles.input}
        />
      </div>
    );
  }

  if (isSeleccion && Array.isArray(isSeleccion)) {
    return (
      <div style={{ marginTop: "14px" }}>
        <label style={styles.label}>Selección de detalle</label>
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          style={styles.input}
        >
          <option value="" disabled>
            Seleccione una opción
          </option>
          {isSeleccion.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return null;
};
