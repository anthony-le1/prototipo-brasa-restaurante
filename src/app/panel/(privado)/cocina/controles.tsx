"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { EstadoForm } from "@/lib/auth/estado";
import { marcarListo } from "./acciones";

const inicial: EstadoForm = {};

export function BotonListo({ itemId, nombre }: { itemId: string; nombre: string }) {
  const [estado, accion, pendiente] = useActionState(marcarListo, inicial);
  return (
    <form action={accion} className="flex items-center gap-2">
      <input type="hidden" name="item" value={itemId} />
      <Button type="submit" size="sm" disabled={pendiente} aria-label={`Marcar listo: ${nombre}`}>
        Listo
      </Button>
      {estado.error ? (
        <span role="alert" className="text-sm text-marca-acento-2">
          {estado.error}
        </span>
      ) : null}
    </form>
  );
}

// Vuelve a pedir el estado cada 3 s. Si el equipo pierde la red, lo dice y se recupera al volver.
// (La sesión vive en cookies que el navegador no puede leer, así que no usamos Realtime: ver D-19.)
export function ActualizarSola() {
  const router = useRouter();
  const [enLinea, setEnLinea] = useState(true);

  useEffect(() => {
    const subir = () => setEnLinea(true);
    const bajar = () => setEnLinea(false);
    const refrescar = () => {
      if (navigator.onLine && document.visibilityState === "visible") router.refresh();
    };
    window.addEventListener("online", subir);
    window.addEventListener("offline", bajar);
    window.addEventListener("online", refrescar);
    const id = window.setInterval(refrescar, 3000);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("online", subir);
      window.removeEventListener("offline", bajar);
      window.removeEventListener("online", refrescar);
    };
  }, [router]);

  return enLinea ? (
    <p role="status" className="text-sm text-muted-foreground">
      ● En vivo: se actualiza cada 3 segundos
    </p>
  ) : (
    <p role="alert" className="border border-marca-acento-2 px-3 py-2 text-sm">
      ○ Sin conexión: lo que ves puede estar atrasado. Se actualizará al volver la red.
    </p>
  );
}
