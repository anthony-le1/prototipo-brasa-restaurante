import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/app/panel/acciones-sesion";

export function SalirDeSesion({ variante = "link" }: { variante?: "link" | "outline" }) {
  return (
    <form action={cerrarSesion}>
      <Button type="submit" variant={variante}>
        Salir
      </Button>
    </form>
  );
}
