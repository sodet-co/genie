"use client";

import { Check, Copy, Download, ExternalLink, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EditarCorreos } from "@/componentes/admin/editar-correos";
import { Dialogo } from "@/componentes/dialogo";
import { Mensaje } from "@/componentes/generador/mensaje";
import { useOrganizacion } from "@/componentes/organizacion";
import { etiquetaTipo } from "@/lib/tipos";

export type CertificadoVisible = {
  id: string;
  nombre: string;
  tipo: string;
  titulo: string;
  // Correos con los que el portal entrega este certificado.
  correos: string[];
  // Con qué nombre se busca en el portal cuando no hay correos.
  nombreBusqueda: string;
};

// Vista previa de un certificado del listado: el PDF publicado y los correos
// con los que la persona lo puede descargar (mismas reglas de
// lib/servidor/portal). Se monta al abrir y se desmonta al cerrar.
export function VerCertificado({
  certificado: c,
  onCerrar,
}: {
  certificado: CertificadoVisible;
  onCerrar: () => void;
}) {
  const org = useOrganizacion();
  const router = useRouter();
  const [correos, setCorreos] = useState(c.correos);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // Tras guardar: cuántos certificados más de la persona tienen otros correos.
  const [guardado, setGuardado] = useState<{ otrosDistintos: number } | null>(null);
  const pdf = `/api/${org.slug}/admin/certificados/${c.id}`;

  return (
    <Dialogo
      abierto
      onCerrar={onCerrar}
      bloquearCierre={guardando}
      titulo={c.nombre}
      descripcion={[etiquetaTipo(c.tipo), c.titulo].filter(Boolean).join(" · ")}
    >
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium text-ink">Correos que pueden descargarlo</h3>
            {!editando && (
              <button
                type="button"
                onClick={() => {
                  setGuardado(null);
                  setEditando(true);
                }}
                className="boton-secundario"
              >
                <Pencil aria-hidden size={16} strokeWidth={1.75} />
                {correos.length ? "Editar o añadir" : "Añadir correo"}
              </button>
            )}
          </div>
          {guardado && (
            <Mensaje tipo="ok">
              Correos guardados. Ya funcionan en el portal.
              {guardado.otrosDistintos > 0 &&
                ` Hay ${guardado.otrosDistintos} certificado(s) más a este nombre con otros correos: si son de la misma persona, corrígelos también.`}
            </Mensaje>
          )}
          {editando ? (
            <EditarCorreos
              id={c.id}
              correos={correos}
              ocupado={guardando}
              onOcupado={setGuardando}
              onCancelar={() => setEditando(false)}
              onGuardado={(r) => {
                setCorreos(r.correos);
                setGuardado({ otrosDistintos: r.otrosDistintos });
                setEditando(false);
                router.refresh();
              }}
            />
          ) : correos.length > 0 ? (
            <>
              <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
                {correos.map((correo) => (
                  <li key={correo} className="flex items-center justify-between gap-3 py-1 pl-3 pr-1">
                    <span className="min-w-0 select-all [overflow-wrap:anywhere]">{correo}</span>
                    <BotonCopiar texto={correo} />
                  </li>
                ))}
              </ul>
              <p className="text-small text-ink-muted">
                En el portal debe escribir uno de estos, completo. Con otro correo o con su nombre no lo encuentra.
              </p>
            </>
          ) : (
            <Mensaje tipo="aviso">
              No tiene correos registrados: en el portal se busca con el nombre completo, “{c.nombreBusqueda}”.
            </Mensaje>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium text-ink">Certificado</h3>
            <div className="flex flex-wrap gap-2">
              <a href={`${pdf}?ver=1`} target="_blank" rel="noreferrer" className="boton-secundario">
                <ExternalLink aria-hidden size={16} strokeWidth={1.75} />
                Abrir en otra pestaña
              </a>
              <a href={pdf} className="boton-secundario">
                <Download aria-hidden size={16} strokeWidth={1.75} />
                Descargar
              </a>
            </div>
          </div>
          {/* Los navegadores de celular no muestran bien un PDF incrustado: ahí
              se abre en otra pestaña (oculto y con carga diferida, no se pide). */}
          <iframe
            title={`Certificado de ${c.nombre}`}
            src={`${pdf}?ver=1#toolbar=0&navpanes=0&view=Fit`}
            loading="lazy"
            className="hidden h-[60vh] w-full rounded-md border border-border bg-surface-sunken md:block"
          />
        </section>
      </div>
    </Dialogo>
  );
}

function BotonCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (e) {
      // Sin permiso de portapapeles: el correo se puede seleccionar a mano.
      console.error(e);
    }
  }

  const Icono = copiado ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copiar}
      aria-label={copiado ? `${texto} copiado` : `Copiar ${texto}`}
      title={copiado ? "Copiado" : "Copiar"}
      className={`boton-icono shrink-0 ${copiado ? "text-brand" : ""}`}
    >
      <Icono aria-hidden size={16} strokeWidth={1.75} />
    </button>
  );
}
