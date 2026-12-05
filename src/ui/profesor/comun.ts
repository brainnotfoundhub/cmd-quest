// Utilidades del panel del profesor.

export const FECHA_HORA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function fechaHora(ms: number | null | undefined): string {
  return ms ? FECHA_HORA.format(ms) : '—';
}

/** Descarga un texto como fichero (CSV, informe). */
export function descargar(nombre: string, texto: string, tipo = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
