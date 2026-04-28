import { useCallback, useEffect, useMemo, useState } from "react";

type Llave = [number, number];

type EstadoLlaves = {
  llavePublica: Llave;
  llavePrivada: Llave;
  p: number;
  q: number;
  totient: number;
};

type FirmaDetalle = {
  firma: number;
  hash_mensaje: number;
  ascii_mensaje: string;
  operacion: string;
  n: number;
};

type VerificacionDetalle = {
  verificacion: boolean;
  hash_recuperado: number;
  hash_mensaje: number;
  operacion: string;
  n: number;
  motivo: string;
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Error ${res.status}`);
  }
  return data;
}

export default function App() {
  const [llaves, setLlaves] = useState<EstadoLlaves | null>(null);
  const [mensaje, setMensaje] = useState("Hola");
  const [mensajeVerificar, setMensajeVerificar] = useState("Hola, mundo");
  const [firmaTexto, setFirmaTexto] = useState("");
  const [llavePublicaTexto, setLlavePublicaTexto] = useState("");

  const [firma, setFirma] = useState<number | null>(null);
  const [detalleFirma, setDetalleFirma] = useState<FirmaDetalle | null>(null);
  const [detalleVerificacion, setDetalleVerificacion] =
    useState<VerificacionDetalle | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const n = useMemo(() => llaves?.llavePublica[1] ?? null, [llaves]);

  const generarLlaves = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await postJson<{
        llave_publica: Llave;
        llave_privada: Llave;
        p: number;
        q: number;
        totient: number;
      }>("/api/generar-llaves", {});

      setLlaves({
        llavePublica: data.llave_publica,
        llavePrivada: data.llave_privada,
        p: data.p,
        q: data.q,
        totient: data.totient,
      });
      setFirma(null);
      setFirmaTexto("");
      setLlavePublicaTexto(
        `${data.llave_publica[0]}, ${data.llave_publica[1]}`,
      );
      setDetalleFirma(null);
      setDetalleVerificacion(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void generarLlaves();
  }, [generarLlaves]);

  const handleFirmar = async () => {
    if (!llaves) return;
    setCargando(true);
    setError(null);
    setDetalleVerificacion(null);

    try {
      const data = await postJson<FirmaDetalle>("/api/firmar", {
        mensaje,
        llave_privada: llaves.llavePrivada,
      });

      setFirma(data.firma);
      setFirmaTexto(String(data.firma));
      setMensajeVerificar(mensaje);
      setLlavePublicaTexto(
        `${llaves.llavePublica[0]}, ${llaves.llavePublica[1]}`,
      );
      setDetalleFirma(data);

      const v = await postJson<VerificacionDetalle>("/api/verificar", {
        mensaje,
        firma: data.firma,
        llave_publica: llaves.llavePublica,
      });
      setDetalleVerificacion(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCargando(false);
    }
  };

  const handleVerificar = async () => {
    if (!llaves) return;
    setCargando(true);
    setError(null);

    try {
      const partesLlave = llavePublicaTexto
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (partesLlave.length !== 2) {
        throw new Error("La llave pública debe tener el formato e, n.");
      }

      const firmaNumero = Number(firmaTexto);
      if (!firmaTexto.trim() || !Number.isInteger(firmaNumero) || firmaNumero <= 0) {
        throw new Error("La firma debe ser un número entero positivo.");
      }

      const llavePublicaManual: Llave = [
        Number(partesLlave[0]),
        Number(partesLlave[1]),
      ];

      if (!llavePublicaManual.every(Number.isInteger)) {
        throw new Error("La llave pública debe contener dos enteros.");
      }

      const v = await postJson<VerificacionDetalle>("/api/verificar", {
        mensaje: mensajeVerificar,
        firma: firmaNumero,
        llave_publica: llavePublicaManual,
      });
      setDetalleVerificacion(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="page">
      <main className="dashboard">
        <section className="intro card card-intro">
          <h1>Firma RSA</h1>
          <h2>Actividad Integradora</h2>
          <p>
            Interfaz web de la actividad: implementación de un esquema asimétrico de firma y verificación.
          </p>
        </section>

        <section className="card card-keys">
          <div className="keys-wrap">
            <div className="key-icon" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3">
                <circle cx="20" cy="32" r="10" />
                <path d="M30 32h26v-8h-8v8h-8v8h-10" />
              </svg>
            </div>

            <div className="keys-content">
              <div className="card-head compact">
                <h3>Llaves</h3>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => void generarLlaves()}
                  disabled={cargando}
                >
                  Generar nuevas llaves
                </button>
              </div>

              {llaves ? (
                <>
                  <p className="muted tiny">
                    n = <code>{n}</code>
                  </p>
                  <div className="llaves-cols">
                    <dl className="kv compact">
                      <dt>Llave pública (e, n)</dt>
                      <dd>
                        <code>
                          ({llaves.llavePublica[0]}, {llaves.llavePublica[1]})
                        </code>
                      </dd>
                      <dt>Llave privada (d, n)</dt>
                      <dd>
                        <code>
                          ({llaves.llavePrivada[0]}, {llaves.llavePrivada[1]})
                        </code>
                      </dd>
                    </dl>

                    <dl className="kv compact right">
                      <dt>p</dt>
                      <dd>
                        <code>{llaves.p}</code>
                      </dd>
                      <dt>q</dt>
                      <dd>
                        <code>{llaves.q}</code>
                      </dd>
                      <dt>totient</dt>
                      <dd>
                        <code>{llaves.totient}</code>
                      </dd>
                    </dl>
                  </div>
                </>
              ) : (
                <p className="muted tiny">Cargando llaves...</p>
              )}
            </div>
          </div>
        </section>

        <section className="card card-firmar">
          <h3>Firmar</h3>
          <label className="label" htmlFor="mensajeFirmar">
            Mensaje a firmar
          </label>
          <textarea
            id="mensajeFirmar"
            className="input"
            rows={3}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
          />

          <button
            type="button"
            className="btn primary"
            onClick={() => void handleFirmar()}
            disabled={cargando || !llaves}
          >
            Firmar y verificar automáticamente
          </button>

          {firma !== null && (
            <div className="inline-results">
              <p>
                <strong>Firma:</strong> <code>{firma}</code>
              </p>
            </div>
          )}

          {detalleFirma && (
            <div className="inline-results">
              <p>
                <strong>Hash del mensaje (mod n):</strong>{" "}
                <code>{detalleFirma.hash_mensaje}</code>
              </p>
              <p>
                <strong>Mensaje \"encriptado\" simple (ASCII):</strong>{" "}
                <code>{detalleFirma.ascii_mensaje}</code>
              </p>
              <p>
                <strong>Operación usada:</strong> <code>{detalleFirma.operacion}</code>
              </p>
              <p className="muted">
                Este valor sale de <code>preparar_mensaje()</code> y la firma de
                <code> firmar()</code> en <code>firmas_rsa</code>.
              </p>
            </div>
          )}
        </section>

        <section className="card card-verificar">
          <h3>Verificar (manual)</h3>
          <label className="label" htmlFor="mensajeVerificar">
            Mensaje a comprobar
          </label>
          <textarea
            id="mensajeVerificar"
            className="input"
            rows={3}
            value={mensajeVerificar}
            onChange={(e) => setMensajeVerificar(e.target.value)}
          />

          <label className="label" htmlFor="firmaInput">
            Firma (entero)
          </label>
          <input
            id="firmaInput"
            className="input mono"
            value={firmaTexto}
            onChange={(e) => setFirmaTexto(e.target.value)}
          />

          <label className="label" htmlFor="llavePublicaInput">
            Llave publica para verificar (e, n)
          </label>
          <input
            id="llavePublicaInput"
            className="input mono"
            value={llavePublicaTexto}
            onChange={(e) => setLlavePublicaTexto(e.target.value)}
          />

          <p className="muted tiny">
            Puedes cambiar el mensaje, la firma o la llave publica para probar:
            mensaje vacio, mensaje alterado, firma que no corresponde o llave publica
            incorrecta.
          </p>

          <button
            type="button"
            className="btn primary"
            onClick={() => void handleVerificar()}
            disabled={cargando || !llaves}
          >
            Verificar
          </button>

          {detalleVerificacion && (
            <div className="inline-results">
              <p className={detalleVerificacion.verificacion ? "badge ok" : "badge bad"}>
                {detalleVerificacion.verificacion
                  ? "Verificación: True"
                  : "Verificación: False"}
              </p>
              <p>
                <strong>Hash recuperado:</strong>{" "}
                <code>{detalleVerificacion.hash_recuperado}</code>
              </p>
              <p>
                <strong>Hash del mensaje:</strong>{" "}
                <code>{detalleVerificacion.hash_mensaje}</code>
              </p>
              <p>
                <strong>Operación usada:</strong>{" "}
                <code>{detalleVerificacion.operacion}</code>
              </p>
              <p>
                <strong>Resultado:</strong> {detalleVerificacion.motivo}
              </p>
            </div>
          )}
        </section>
      </main>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
