
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "auditoria": {
                  Row: {
                    "accion": string,"creado_en": string,"detalle": Json | null,"id": string,"negocio_id": string,"registro_id": string | null,"tabla": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"negocio_id": string,"registro_id"?: string | null,"tabla": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"negocio_id"?: string,"registro_id"?: string | null,"tabla"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_usuario_id_negocio_id_fkey"
      columns: ["usuario_id","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"categorias_carta": {
                  Row: {
                    "activo": boolean,"id": string,"negocio_id": string,"nombre": string,"orden": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"negocio_id": string,"nombre": string,"orden"?: number
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"negocio_id"?: string,"nombre"?: string,"orden"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categorias_carta_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"consentimientos": {
                  Row: {
                    "aceptado_en": string,"canal": string,"finalidad": string,"id": string,"negocio_id": string,"retirado_en": string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aceptado_en"?: string,"canal": string,"finalidad": string,"id"?: string,"negocio_id": string,"retirado_en"?: string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  Update: {
                    "aceptado_en"?: string,"canal"?: string,"finalidad"?: string,"id"?: string,"negocio_id"?: string,"retirado_en"?: string | null,"titular_id"?: string,"titular_tipo"?: string,"version_politica"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consentimientos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"horario_atencion": {
                  Row: {
                    "abre": string,"cierra": string,"dia_semana": number,"id": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre": string,"cierra": string,"dia_semana": number,"id"?: string,"negocio_id": string
                  }
                  Update: {
                    "abre"?: string,"cierra"?: string,"dia_semana"?: number,"id"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "horario_atencion_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"intentos_login": {
                  Row: {
                    "actualizado_en": string,"bloqueado_hasta": string | null,"correo": string,"intentos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo": string,"intentos"?: number
                  }
                  Update: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo"?: string,"intentos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"invitaciones": {
                  Row: {
                    "correo": string,"creado_en": string,"id": string,"invitado_por": string,"negocio_id": string,"nombre": string,"rol": string,"usada_en": string | null,"vence_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "correo": string,"creado_en"?: string,"id"?: string,"invitado_por": string,"negocio_id": string,"nombre": string,"rol": string,"usada_en"?: string | null,"vence_en"?: string
                  }
                  Update: {
                    "correo"?: string,"creado_en"?: string,"id"?: string,"invitado_por"?: string,"negocio_id"?: string,"nombre"?: string,"rol"?: string,"usada_en"?: string | null,"vence_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitaciones_invitado_por_negocio_id_fkey"
      columns: ["invitado_por","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "invitaciones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"limites_peticiones": {
                  Row: {
                    "clave": string,"conteo": number,"ventana_inicio": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clave": string,"conteo"?: number,"ventana_inicio": string
                  }
                  Update: {
                    "clave"?: string,"conteo"?: number,"ventana_inicio"?: string
                  }
                  Relationships: [
                    
                  ]
                },"modulos": {
                  Row: {
                    "codigo": string,"descripcion": string | null,"fase": string | null,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"descripcion"?: string | null,"fase"?: string | null,"nombre": string
                  }
                  Update: {
                    "codigo"?: string,"descripcion"?: string | null,"fase"?: string | null,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"negocio_modulos": {
                  Row: {
                    "activado_en": string,"activo": boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  Update: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "negocio_modulos_modulo_codigo_fkey"
      columns: ["modulo_codigo"]
isOneToOne: false
      referencedRelation: "modulos"
      referencedColumns: ["codigo"]
    },{
      foreignKeyName: "negocio_modulos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"negocios": {
                  Row: {
                    "activo": boolean,"color_primario": string | null,"color_secundario": string | null,"correo": string | null,"creado_en": string,"direccion": string | null,"id": string,"logo_url": string | null,"nombre": string,"razon_social": string | null,"ruc": string | null,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre": string,"razon_social"?: string | null,"ruc"?: string | null,"slug": string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre"?: string,"razon_social"?: string | null,"ruc"?: string | null,"slug"?: string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"partidas": {
                  Row: {
                    "activo": boolean,"id": string,"negocio_id": string,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"negocio_id": string,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"negocio_id"?: string,"nombre"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partidas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "activo": boolean,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"rol"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfiles_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"platos": {
                  Row: {
                    "activo": boolean,"alergenos": (string)[],"categoria_id": string,"creado_en": string,"descripcion": string,"disponible": boolean,"id": string,"imagen": string | null,"negocio_id": string,"nombre": string,"orden": number,"partida_id": string | null,"precio": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"alergenos"?: (string)[],"categoria_id": string,"creado_en"?: string,"descripcion"?: string,"disponible"?: boolean,"id"?: string,"imagen"?: string | null,"negocio_id": string,"nombre": string,"orden"?: number,"partida_id"?: string | null,"precio": number
                  }
                  Update: {
                    "activo"?: boolean,"alergenos"?: (string)[],"categoria_id"?: string,"creado_en"?: string,"descripcion"?: string,"disponible"?: boolean,"id"?: string,"imagen"?: string | null,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"partida_id"?: string | null,"precio"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "platos_categoria_id_negocio_id_fkey"
      columns: ["categoria_id","negocio_id"]
isOneToOne: false
      referencedRelation: "categorias_carta"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "platos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "platos_partida_id_negocio_id_fkey"
      columns: ["partida_id","negocio_id"]
isOneToOne: false
      referencedRelation: "partidas"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                }
          }
          Views: {
            "web_carta": {
                  Row: {
                    "alergenos": (string)[],"categoria": string,"categoria_orden": number,"descripcion": string,"id": string,"imagen": string | null,"negocio": string,"nombre": string,"orden": number,"precio": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_horario": {
                  Row: {
                    "abre": string,"cierra": string,"dia_semana": number,"negocio": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_negocio": {
                  Row: {
                    "correo": string | null,"direccion": string | null,"nombre": string,"slug": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "correo"?: string | null,"direccion"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null
                         }
                        Update: {
                           "correo"?: string | null,"direccion"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "cambiar_disponibilidad_plato":
{ Args: { "p_disponible": boolean,"p_plato": string }; Returns: undefined
                           },
"cambiar_estado_perfil":
{ Args: { "p_activo": boolean,"p_perfil": string }; Returns: undefined
                           },
"cambiar_rol":
{ Args: { "p_perfil": string,"p_rol": string }; Returns: undefined
                           },
"consumir_cuota":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"guardar_plato":
{ Args: { "p_activo"?: boolean,"p_alergenos": (string)[],"p_categoria_id": string,"p_descripcion": string,"p_id": string,"p_nombre": string,"p_partida_id": string,"p_precio": number }; Returns: string
                           },
"hook_verificacion_contrasena":
{ Args: { "event": Json }; Returns: Json
                           },
"invitar_usuario":
{ Args: { "p_correo": string,"p_nombre": string,"p_rol": string }; Returns: string
                           },
"mi_negocio":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"registrar_auditoria":
{ Args: { "p_accion": string,"p_detalle"?: Json,"p_registro_id": string,"p_tabla": string }; Returns: undefined
                           },
"rol_exige_dos_pasos":
{ Args: { "p_rol": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
