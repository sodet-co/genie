"use client";

import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { Mensaje } from "@/componentes/generador/mensaje";
import { useOrganizacion } from "@/componentes/organizacion";
import { MAXIMO_CORREOS, separarCorreos } from "@/lib/busqueda";

export type CorreosGuardados = { correos: string[]; otrosDistintos: number };

// Corrige, quita o añade los correos con los que se descarga un certificado.
// No toca el PDF: solo cambia con qué se encuentra en el portal.
export function EditarCorreos({
  id,
  correos,
  ocupado,
  onOcupado,
  onGuardado,
  onCancelar,
}: {
  id: string;
  correos: string[];
  ocupado: boolean;
  onOcupado: (ocupado: boolean) => void;
  onGuardado: (r: CorreosGuardados) => void;
  onCancelar: () => void;
}) {
  const org = useOrganizacion();
  const [campos, setCampos] = useState(() =>
    (correos.length ? correos : [""]).map((valor, clave) => ({ clave, valor })),
  );
  const [siguiente, setSiguiente] = useState(campos.length);
  const [error, setError] = useState<string | null>(null);

  const { validos, invalidos } = separarCorreos(campos.map((c) => c.valor).join(";"));
  const quedaSinCorreos = correos.length > 0 && validos.length === 0 && invalidos.length === 0;

  function anadir() {
    setCampos([...campos, { clave: siguiente, valor: "" }]);
    setSiguiente(siguiente + 1);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (invalidos.length) {
      setError(`Revisa este correo: ${invalidos.join(", ")}`);
      return;
    }
    if (validos.length > MAXIMO_CORREOS) {
      setError(`Máximo ${MAXIMO_CORREOS} correos por certificado.`);
      return;
    }
    onOcupado(true);
    setError(null);
    try {
      const respuesta = await fetch(`/api/${org.slug}/admin/certificados/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correos: validos, anteriores: correos }),
      });
      const cuerpo = await respuesta.json().catch(() => null);
      if (!respuesta.ok) {
        setError(typeof cuerpo?.error === "string" ? cuerpo.error : "No se pudieron guardar los correos.");
        return;
      }
      onGuardado(cuerpo as CorreosGuardados);
    } catch (err) {
      console.error(err);
      setError("No hay conexión. Inténtalo de nuevo.");
    } finally {
      onOcupado(false);
    }
  }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {campos.map((c, i) => (
          <li key={c.clave} className="flex items-center gap-2">
            <input
              value={c.valor}
              onChange={(e) =>
                setCampos(campos.map((x) => (x.clave === c.clave ? { ...x, valor: e.target.value } : x)))
              }
              // El campo recién añadido queda listo para escribir.
              autoFocus={i === campos.length - 1 && !c.valor}
              disabled={ocupado}
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              placeholder="nombre@correo.com"
              aria-label={`Correo ${i + 1}`}
              className="campo min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={() => setCampos(campos.filter((x) => x.clave !== c.clave))}
              disabled={ocupado}
              aria-label={`Quitar ${c.valor || `correo ${i + 1}`}`}
              title="Quitar"
              className="boton-icono shrink-0 hover:text-danger"
            >
              <Trash2 aria-hidden size={16} strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={anadir}
        disabled={ocupado || campos.length >= MAXIMO_CORREOS}
        className="enlace inline-flex items-center gap-1.5 self-start text-small"
      >
        <Plus aria-hidden size={16} strokeWidth={1.75} />
        Añadir otro correo
      </button>
      {quedaSinCorreos && (
        <Mensaje tipo="aviso">
          Sin correos, cualquiera que escriba el nombre completo en el portal podrá descargarlo.
        </Mensaje>
      )}
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={ocupado} className="boton-primario">
          {ocupado ? (
            <LoaderCircle aria-hidden size={16} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <Save aria-hidden size={16} strokeWidth={1.75} />
          )}
          {ocupado ? "Guardando…" : "Guardar correos"}
        </button>
        <button type="button" onClick={onCancelar} disabled={ocupado} className="boton-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
