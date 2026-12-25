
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
                },"avisos": {
                  Row: {
                    "canal": string,"creado_en": string,"estado": string,"gestionado_en": string | null,"gestionado_por": string | null,"id": string,"negocio_id": string,"reserva_id": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canal"?: string,"creado_en"?: string,"estado"?: string,"gestionado_en"?: string | null,"gestionado_por"?: string | null,"id"?: string,"negocio_id": string,"reserva_id": string,"tipo"?: string
                  }
                  Update: {
                    "canal"?: string,"creado_en"?: string,"estado"?: string,"gestionado_en"?: string | null,"gestionado_por"?: string | null,"id"?: string,"negocio_id"?: string,"reserva_id"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "avisos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avisos_reserva_id_negocio_id_fkey"
      columns: ["reserva_id","negocio_id"]
isOneToOne: false
      referencedRelation: "reservas"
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
                },"comanda_items": {
                  Row: {
                    "anulado": boolean,"cantidad": number,"comanda_id": string,"id": string,"listo_en": string | null,"negocio_id": string,"nombre_plato": string,"nota": string,"partida_id": string,"plato_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anulado"?: boolean,"cantidad": number,"comanda_id": string,"id"?: string,"listo_en"?: string | null,"negocio_id": string,"nombre_plato": string,"nota"?: string,"partida_id": string,"plato_id": string
                  }
                  Update: {
                    "anulado"?: boolean,"cantidad"?: number,"comanda_id"?: string,"id"?: string,"listo_en"?: string | null,"negocio_id"?: string,"nombre_plato"?: string,"nota"?: string,"partida_id"?: string,"plato_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comanda_items_comanda_id_negocio_id_fkey"
      columns: ["comanda_id","negocio_id"]
isOneToOne: false
      referencedRelation: "comandas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "comanda_items_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comanda_items_partida_id_negocio_id_fkey"
      columns: ["partida_id","negocio_id"]
isOneToOne: false
      referencedRelation: "partidas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "comanda_items_plato_id_negocio_id_fkey"
      columns: ["plato_id","negocio_id"]
isOneToOne: false
      referencedRelation: "platos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"comanda_precios": {
                  Row: {
                    "item_id": string,"negocio_id": string,"precio_unitario": number
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"negocio_id": string,"precio_unitario": number
                  }
                  Update: {
                    "item_id"?: string,"negocio_id"?: string,"precio_unitario"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "comanda_precios_item_id_negocio_id_fkey"
      columns: ["item_id","negocio_id"]
isOneToOne: false
      referencedRelation: "comanda_items"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "comanda_precios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"comandas": {
                  Row: {
                    "enviada_en": string,"enviada_por": string,"estado": string,"id": string,"motivo_anulacion": string | null,"negocio_id": string,"numero": number,"servicio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enviada_en"?: string,"enviada_por": string,"estado"?: string,"id"?: string,"motivo_anulacion"?: string | null,"negocio_id": string,"numero": number,"servicio_id": string
                  }
                  Update: {
                    "enviada_en"?: string,"enviada_por"?: string,"estado"?: string,"id"?: string,"motivo_anulacion"?: string | null,"negocio_id"?: string,"numero"?: number,"servicio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comandas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comandas_servicio_id_negocio_id_fkey"
      columns: ["servicio_id","negocio_id"]
isOneToOne: false
      referencedRelation: "servicios_mesa"
      referencedColumns: ["id","negocio_id"]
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
                },"insumos": {
                  Row: {
                    "activo": boolean,"costo_unitario": number,"id": string,"negocio_id": string,"nombre": string,"stock": number,"stock_minimo": number,"unidad": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"costo_unitario": number,"id"?: string,"negocio_id": string,"nombre": string,"stock"?: number,"stock_minimo"?: number,"unidad": string
                  }
                  Update: {
                    "activo"?: boolean,"costo_unitario"?: number,"id"?: string,"negocio_id"?: string,"nombre"?: string,"stock"?: number,"stock_minimo"?: number,"unidad"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "insumos_negocio_id_fkey"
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
                },"mesas": {
                  Row: {
                    "activo": boolean,"codigo": string,"forma": string,"id": string,"negocio_id": string,"pos_x": number,"pos_y": number,"puestos": number,"zona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"codigo": string,"forma"?: string,"id"?: string,"negocio_id": string,"pos_x": number,"pos_y": number,"puestos": number,"zona_id": string
                  }
                  Update: {
                    "activo"?: boolean,"codigo"?: string,"forma"?: string,"id"?: string,"negocio_id"?: string,"pos_x"?: number,"pos_y"?: number,"puestos"?: number,"zona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mesas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mesas_zona_id_negocio_id_fkey"
      columns: ["zona_id","negocio_id"]
isOneToOne: false
      referencedRelation: "zonas"
      referencedColumns: ["id","negocio_id"]
    }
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
                },"movimientos_insumo": {
                  Row: {
                    "cantidad": number,"comanda_item_id": string | null,"creado_en": string,"creado_por": string | null,"id": string,"insumo_id": string,"negocio_id": string,"nota": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cantidad": number,"comanda_item_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"id"?: string,"insumo_id": string,"negocio_id": string,"nota"?: string,"tipo": string
                  }
                  Update: {
                    "cantidad"?: number,"comanda_item_id"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"id"?: string,"insumo_id"?: string,"negocio_id"?: string,"nota"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimientos_insumo_comanda_item_id_negocio_id_fkey"
      columns: ["comanda_item_id","negocio_id"]
isOneToOne: false
      referencedRelation: "comanda_items"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "movimientos_insumo_insumo_id_negocio_id_fkey"
      columns: ["insumo_id","negocio_id"]
isOneToOne: false
      referencedRelation: "insumos"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "movimientos_insumo_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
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
                    "activo": boolean,"color_primario": string | null,"color_secundario": string | null,"correo": string | null,"creado_en": string,"direccion": string | null,"duracion_turno_min": number,"id": string,"iva_pct": number,"limpieza_min": number,"logo_url": string | null,"nombre": string,"razon_social": string | null,"reserva_anticipacion_min": number,"reserva_dias_max": number,"ruc": string | null,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"duracion_turno_min"?: number,"id"?: string,"iva_pct"?: number,"limpieza_min"?: number,"logo_url"?: string | null,"nombre": string,"razon_social"?: string | null,"reserva_anticipacion_min"?: number,"reserva_dias_max"?: number,"ruc"?: string | null,"slug": string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"duracion_turno_min"?: number,"id"?: string,"iva_pct"?: number,"limpieza_min"?: number,"logo_url"?: string | null,"nombre"?: string,"razon_social"?: string | null,"reserva_anticipacion_min"?: number,"reserva_dias_max"?: number,"ruc"?: string | null,"slug"?: string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"pagos_mesa": {
                  Row: {
                    "creado_en": string,"creado_por": string,"id": string,"iva": number,"metodo_pago": string,"monto": number,"negocio_id": string,"servicio_id": string,"subtotal": number
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por": string,"id"?: string,"iva": number,"metodo_pago": string,"monto": number,"negocio_id": string,"servicio_id": string,"subtotal": number
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string,"id"?: string,"iva"?: number,"metodo_pago"?: string,"monto"?: number,"negocio_id"?: string,"servicio_id"?: string,"subtotal"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pagos_mesa_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pagos_mesa_servicio_id_negocio_id_fkey"
      columns: ["servicio_id","negocio_id"]
isOneToOne: false
      referencedRelation: "servicios_mesa"
      referencedColumns: ["id","negocio_id"]
    }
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
                },"recetas": {
                  Row: {
                    "cantidad": number,"insumo_id": string,"negocio_id": string,"plato_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cantidad": number,"insumo_id": string,"negocio_id": string,"plato_id": string
                  }
                  Update: {
                    "cantidad"?: number,"insumo_id"?: string,"negocio_id"?: string,"plato_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recetas_insumo_id_negocio_id_fkey"
      columns: ["insumo_id","negocio_id"]
isOneToOne: false
      referencedRelation: "insumos"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "recetas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recetas_plato_id_negocio_id_fkey"
      columns: ["plato_id","negocio_id"]
isOneToOne: false
      referencedRelation: "platos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"reservas": {
                  Row: {
                    "celular": string | null,"creado_en": string,"estado": string,"id": string,"mesa_id": string,"negocio_id": string,"nombre": string,"nota": string | null,"origen": string,"periodo": unknown,"personas": number,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "celular"?: string | null,"creado_en"?: string,"estado"?: string,"id"?: string,"mesa_id": string,"negocio_id": string,"nombre": string,"nota"?: string | null,"origen": string,"periodo": unknown,"personas": number,"token"?: string
                  }
                  Update: {
                    "celular"?: string | null,"creado_en"?: string,"estado"?: string,"id"?: string,"mesa_id"?: string,"negocio_id"?: string,"nombre"?: string,"nota"?: string | null,"origen"?: string,"periodo"?: unknown,"personas"?: number,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reservas_mesa_id_negocio_id_fkey"
      columns: ["mesa_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mesas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "reservas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"servicios_mesa": {
                  Row: {
                    "abierto_en": string,"abierto_por": string,"cerrado_en": string | null,"cuenta_pedida_en": string | null,"estado": string,"id": string,"mesa_id": string,"negocio_id": string,"reserva_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "abierto_en"?: string,"abierto_por": string,"cerrado_en"?: string | null,"cuenta_pedida_en"?: string | null,"estado"?: string,"id"?: string,"mesa_id": string,"negocio_id": string,"reserva_id"?: string | null
                  }
                  Update: {
                    "abierto_en"?: string,"abierto_por"?: string,"cerrado_en"?: string | null,"cuenta_pedida_en"?: string | null,"estado"?: string,"id"?: string,"mesa_id"?: string,"negocio_id"?: string,"reserva_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "servicios_mesa_mesa_id_negocio_id_fkey"
      columns: ["mesa_id","negocio_id"]
isOneToOne: false
      referencedRelation: "mesas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "servicios_mesa_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "servicios_mesa_reserva_id_negocio_id_fkey"
      columns: ["reserva_id","negocio_id"]
isOneToOne: false
      referencedRelation: "reservas"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"zonas": {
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
      foreignKeyName: "zonas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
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
            "abrir_mesa":
{ Args: { "p_mesa": string,"p_reserva"?: string }; Returns: string
                           },
"ajustar_stock":
{ Args: { "p_cantidad": number,"p_insumo": string,"p_nota"?: string,"p_tipo": string }; Returns: number
                           },
"anonimizar_reservas_antiguas":
{ Args: { "p_meses"?: number }; Returns: number
                           },
"anular_comanda":
{ Args: { "p_comanda": string,"p_motivo": string }; Returns: undefined
                           },
"cambiar_disponibilidad_plato":
{ Args: { "p_disponible": boolean,"p_plato": string }; Returns: undefined
                           },
"cambiar_estado_perfil":
{ Args: { "p_activo": boolean,"p_perfil": string }; Returns: undefined
                           },
"cambiar_estado_reserva":
{ Args: { "p_estado": string,"p_reserva": string }; Returns: undefined
                           },
"cambiar_rol":
{ Args: { "p_perfil": string,"p_rol": string }; Returns: undefined
                           },
"cancelar_reserva_web":
{ Args: { "p_token": string }; Returns: boolean
                           },
"cerrar_mesa":
{ Args: { "p_metodo": string,"p_servicio": string }; Returns: number
                           },
"consumir_cuota":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"costeo_platos":
{ Args: Record<PropertyKey, never>; Returns: {
              "costo": number,"ingredientes": number,"nombre": string,"plato_id": string,"porciones": number,"precio": number
            }[]
                           },
"crear_reserva":
{ Args: { "p_celular": string,"p_informo_privacidad": boolean,"p_inicio": string,"p_mesa": string,"p_nombre": string,"p_nota": string,"p_personas": number }; Returns: string
                           },
"cuenta_servicio":
{ Args: { "p_servicio": string }; Returns: {
              "iva": number,"subtotal": number,"total": number
            }[]
                           },
"dentro_de_horario":
{ Args: { "p_inicio": string,"p_negocio": string }; Returns: boolean
                           },
"enviar_comanda":
{ Args: { "p_items": Json,"p_servicio": string }; Returns: string
                           },
"guardar_insumo":
{ Args: { "p_activo"?: boolean,"p_costo": number,"p_id": string,"p_nombre": string,"p_stock_minimo": number,"p_unidad": string }; Returns: string
                           },
"guardar_plato":
{ Args: { "p_activo"?: boolean,"p_alergenos": (string)[],"p_categoria_id": string,"p_descripcion": string,"p_id": string,"p_nombre": string,"p_partida_id": string,"p_precio": number }; Returns: string
                           },
"guardar_receta":
{ Args: { "p_cantidad": number,"p_insumo": string,"p_plato": string }; Returns: undefined
                           },
"hook_verificacion_contrasena":
{ Args: { "event": Json }; Returns: Json
                           },
"horas_disponibles_web":
{ Args: { "p_fecha": string,"p_personas": number,"p_slug": string }; Returns: {
              "hora": string
            }[]
                           },
"insertar_reserva":
{ Args: { "p_celular": string,"p_estado": string,"p_inicio": string,"p_mesa": string,"p_negocio": string,"p_nombre": string,"p_nota": string,"p_origen": string,"p_personas": number }; Returns: string
                           },
"invitar_usuario":
{ Args: { "p_correo": string,"p_nombre": string,"p_rol": string }; Returns: string
                           },
"marcar_aviso":
{ Args: { "p_aviso": string,"p_estado": string }; Returns: undefined
                           },
"marcar_listo":
{ Args: { "p_item": string }; Returns: string
                           },
"marcar_servida":
{ Args: { "p_comanda": string }; Returns: undefined
                           },
"mesas_candidatas":
{ Args: { "p_negocio": string,"p_periodo": unknown,"p_personas": number }; Returns: string[]
                           },
"mi_negocio":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mover_reserva":
{ Args: { "p_mesa": string,"p_reserva": string }; Returns: undefined
                           },
"negocio_publico":
{ Args: { "p_slug": string }; Returns: string
                           },
"pantalla_cocina":
{ Args: Record<PropertyKey, never>; Returns: {
              "cantidad": number,"comanda_estado": string,"comanda_id": string,"enviada_en": string,"item_id": string,"listo_en": string,"mesa": string,"nota": string,"numero": number,"partida": string,"plato": string
            }[]
                           },
"pedir_cuenta":
{ Args: { "p_servicio": string }; Returns: undefined
                           },
"periodo_reserva":
{ Args: { "p_inicio": string,"p_negocio": string }; Returns: unknown
                           },
"plano_salon":
{ Args: Record<PropertyKey, never>; Returns: {
              "codigo": string,"estado": string,"forma": string,"mesa_id": string,"pos_x": number,"pos_y": number,"proxima": string,"puestos": number,"zona": string
            }[]
                           },
"registrar_auditoria":
{ Args: { "p_accion": string,"p_detalle"?: Json,"p_registro_id": string,"p_tabla": string }; Returns: undefined
                           },
"reserva_por_token":
{ Args: { "p_token": string }; Returns: {
              "cancelable": boolean,"estado": string,"inicio": string,"negocio": string,"personas": number,"zona_horaria": string
            }[]
                           },
"reservar_mesa_web":
{ Args: { "p_celular": string,"p_clave_limite": string,"p_fecha": string,"p_hora": string,"p_nombre": string,"p_nota": string,"p_personas": number,"p_slug": string,"p_version_politica": string }; Returns: string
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
