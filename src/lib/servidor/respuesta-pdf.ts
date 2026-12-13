import { nombreSeguro } from "@/lib/plantilla";

// Respuesta de descarga con el nombre del archivo en ASCII y en UTF-8. Con
// `enLinea` el navegador lo muestra en vez de guardarlo.
export function respuestaArchivo(datos: Blob, archivo: string, tipo: string, enLinea = false) {
  const ascii = archivo.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/"/g, "");
  return new Response(datos, {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": `${enLinea ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(archivo)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

export function respuestaPdf(pdf: Blob, nombre: string, enLinea = false) {
  return respuestaArchivo(pdf, `${nombreSeguro(nombre)}.pdf`, "application/pdf", enLinea);
}
