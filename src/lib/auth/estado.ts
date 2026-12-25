// Estado que devuelven las acciones de formulario (no puede vivir en un archivo "use server").
// `valores` devuelve lo escrito para no vaciar el formulario cuando hay un error (React 19 lo reinicia).
export type EstadoForm = { error?: string; ok?: string; valores?: Record<string, string> };
