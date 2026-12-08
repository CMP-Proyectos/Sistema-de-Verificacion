## Table `Actividad/Localidad`

Lista de actividades por cada localidad

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Actividad` | `int8` | Primary |
| `ID_Localidad` | `int8` | Primary |
| `costo_unitario` | `numeric` |  |

## Table `Actividad_Verificada`

Lista de verificaciones de Actividad

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Verificada` | `int8` | Primary Identity |
| `ID_DetallesActividad` | `int8` |  |
| `Latitud` | `float8` |  Nullable |
| `Longitud` | `float8` |  Nullable |
| `Cantidad` | `float8` |  Nullable |

## Table `Actividades`

Lista de actividades

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Actividad` | `int8` | Primary Unique Identity |
| `Nombre_Actividad` | `text` |  |
| `Categoria` | `text` |  Nullable |
| `ID_TIPO` | `int8` |  Nullable |
| `Item` | `text` |  Nullable |
| `Grupo` | `text` |  Nullable |
| `unidad` | `text` |  Nullable |
| `tipo_medicion` | `text` |  |

## Table `Detalle_Perfil`

Detalles del Perfil de Usuario

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `Nombre` | `text` |  |
| `Apellido` | `text` |  |
| `Apodo` | `text` |  |

## Table `Detalles Actividad`

Actividades de cada localidad en detalle

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_DetallesActividad` | `int8` | Primary Identity |
| `ID_Actividad` | `int8` |  |
| `ID_Localidad` | `int8` |  |
| `Latitud` | `float8` |  Nullable |
| `Longitud` | `float8` |  Nullable |
| `Nombre_Detalle` | `text` |  |
| `Subestacion` | `text` |  Nullable |
| `cantidad` | `numeric` |  |

## Table `Frentes`

Lista de Frentes de cada Proyecto

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Frente` | `int8` | Primary Identity |
| `ID_Proyecto` | `int8` |  |
| `Nombre_Frente` | `text` |  |

## Table `Registros`

Lista de registros de ejecución

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Registros` | `int8` | Primary Identity |
| `Fecha_Subida` | `timestamptz` |  |
| `Nombre_Archivo` | `text` |  |
| `URL_Archivo` | `text` |  |
| `user_id` | `uuid` |  |
| `ID_Verificada` | `int8` |  |
| `Comentario` | `text` |  Nullable |
| `Ruta_Archivo` | `text` |  |
| `Bucket` | `text` |  |
| `Valor` | `text` |  Nullable |
| `id_proyecto` | `int8` |  Nullable |
| `Ohms` | `text` |  Nullable |
| `Especialista` | `int2` |  |
| `Supervisor` | `int2` |  |

## Table `Localidades`

Lista de Localidades de cada frente

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Localidad` | `int8` | Primary Unique Identity |
| `ID_Frente` | `int8` |  |
| `Nombre_Localidad` | `text` |  |

## Table `Propiedad_Actividad`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Propiedad` | `int8` | Primary Identity |
| `ID_Tipo` | `int8` |  |
| `Tipo_Propiedad` | `text` |  |

## Table `Proyectos`

Lista de Proyectos Registrados

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Proyectos` | `int8` | Primary Identity |
| `Proyecto_Nombre` | `text` |  |
| `access_code` | `varchar` |  Nullable |

## Table `Registro_Imagenes`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_RegistroImagen` | `int8` | Primary Identity |
| `ID_Registro` | `int8` |  |
| `Orden` | `int2` |  |
| `Nombre_Archivo` | `text` |  |
| `URL_Archivo` | `text` |  |
| `Ruta_Archivo` | `text` |  |
| `Bucket` | `text` |  |
| `Es_Principal` | `bool` |  |
| `Fecha_Subida` | `timestamptz` |  |

## Table `Tipo_Actividad`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Tipo` | `int8` | Primary Identity |
| `Tipo` | `text` |  |

## Table `Usuarios_Proyectos`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `user_id` | `uuid` | Primary |
| `id_proyecto` | `int8` | Primary |

## Table `staging_detalles_cenepa`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Actividad` | `int8` |  Nullable |
| `ID_Localidad` | `int8` |  Nullable |
| `Nombre_Detalle` | `text` |  Nullable |
| `Subestacion` | `text` |  Nullable |

## Table `carga_actividades`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `ID_Carga` | `int8` | Primary Identity |
| `Proyecto` | `text` |  |
| `Item` | `text` |  |
| `Frente` | `text` |  |
| `Localidad` | `text` |  |
| `Subestacion` | `text` |  Nullable |
| `Estructura` | `text` |  |
| `Grupo` | `text` |  |
| `Actividad` | `text` |  |
| `Estado` | `text` |  |
| `Observacion` | `text` |  Nullable |
| `Fecha_Carga` | `timestamptz` |  |
| `Fecha_Procesado` | `timestamptz` |  Nullable |

## RLS Policies

### `Actividad_Verificada`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable insert for authenticated users only` | INSERT | authenticated | PERMISSIVE | — | `true` |
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |
| `Permitir lectura publica de actividades` | SELECT | authenticated | PERMISSIVE | `true` | — |
| `Policy With Updates` | UPDATE | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Registros"   WHERE (("Registros"."ID_Verificada" = "Actividad_Verificada"."ID_Verificada") AND ("Registros".user_id = auth.uid()))))` | — |
| `Policy with table joins` | DELETE | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Registros"   WHERE (("Registros"."ID_Verificada" = "Actividad_Verificada"."ID_Verificada") AND ("Registros".user_id = auth.uid()))))` | — |

### `Actividades`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Actividad/Localidad`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Localidades`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Propiedad_Actividad`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Frentes`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Registros`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Actualizacion de registros basada en roles` | UPDATE | public | PERMISSIVE | `((auth.uid() = user_id) OR (((auth.jwt() -> 'app_metadata'::text) ->> 'es_supervisor'::text) = 'true'::text) OR (((auth.jwt() -> 'app_metadata'::text) ->> 'es_especialista'::text) = 'true'::text))` | — |
| `Enable delete for users based on user_id` | DELETE | authenticated | PERMISSIVE | `(( SELECT auth.uid() AS uid) = user_id)` | — |
| `Enable insert for authenticated users only` | INSERT | authenticated | PERMISSIVE | — | `true` |
| `Lectura de registros basada en roles` | SELECT | public | PERMISSIVE | `((auth.uid() = user_id) OR (((auth.jwt() -> 'app_metadata'::text) ->> 'es_supervisor'::text) = 'true'::text) OR (((auth.jwt() -> 'app_metadata'::text) ->> 'es_especialista'::text) = 'true'::text))` | — |

### `Registro_Imagenes`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `delete_own_registro_imagenes` | DELETE | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Registros" r   WHERE ((r."ID_Registros" = "Registro_Imagenes"."ID_Registro") AND (r.user_id = auth.uid()))))` | — |
| `insert_own_registro_imagenes` | INSERT | authenticated | PERMISSIVE | — | `(EXISTS ( SELECT 1    FROM "Registros" r   WHERE ((r."ID_Registros" = "Registro_Imagenes"."ID_Registro") AND (r.user_id = auth.uid()))))` |
| `select_own_registro_imagenes` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Registros" r   WHERE ((r."ID_Registros" = "Registro_Imagenes"."ID_Registro") AND (r.user_id = auth.uid()))))` | — |
| `update_own_registro_imagenes` | UPDATE | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Registros" r   WHERE ((r."ID_Registros" = "Registro_Imagenes"."ID_Registro") AND (r.user_id = auth.uid()))))` | `(EXISTS ( SELECT 1    FROM "Registros" r   WHERE ((r."ID_Registros" = "Registro_Imagenes"."ID_Registro") AND (r.user_id = auth.uid()))))` |

### `Detalle_Perfil`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable insert for authenticated users only` | INSERT | authenticated | PERMISSIVE | — | `true` |
| `Enable users to view their own data only` | SELECT | authenticated | PERMISSIVE | `(( SELECT auth.uid() AS uid) = id)` | — |
| `Policy with updates` | UPDATE | public | PERMISSIVE | `(( SELECT auth.uid() AS uid) = id)` | — |

### `Tipo_Actividad`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Usuarios_Proyectos`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Usuarios pueden unirse a proyectos` | INSERT | authenticated | PERMISSIVE | — | `(user_id = auth.uid())` |
| `Usuarios pueden ver sus proyectos asignados` | SELECT | authenticated | PERMISSIVE | `(user_id = auth.uid())` | — |

### `Detalles Actividad`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `Proyectos`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Enable read access for all users` | SELECT | authenticated | PERMISSIVE | `true` | — |
| `Ver proyectos asignados` | SELECT | public | PERMISSIVE | `(EXISTS ( SELECT 1    FROM "Usuarios_Proyectos" up   WHERE ((up.user_id = auth.uid()) AND (up.id_proyecto = "Proyectos"."ID_Proyectos"))))` | — |

