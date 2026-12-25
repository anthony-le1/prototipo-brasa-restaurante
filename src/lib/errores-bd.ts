// Traduce el código de error de una función de la base a un mensaje para el panel.
// Nunca se muestra el texto crudo de la base.
export function mensajeDeError(error: { code?: string }): string {
  switch (error.code) {
    case "42501":
      return "No tienes permiso para hacer esto.";
    case "23505":
      return "Eso ya estaba abierto o registrado.";
    case "P0002":
      return "No se encontró, o la mesa ya no está abierta.";
    case "22023":
      return "Revisa los datos: algo no es válido o un plato ya no está disponible.";
    default:
      return "No pudimos completar la acción. Inténtalo otra vez.";
  }
}
