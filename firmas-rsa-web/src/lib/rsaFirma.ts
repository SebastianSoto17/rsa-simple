/** Implementación equivalente a `firmas_rsa` (Python): SHA-256 → entero → mod n, RSA firmar/verificar. */

export type LlavePublica = readonly [e: bigint, n: bigint];
export type LlavePrivada = readonly [d: bigint, n: bigint];
export type TransformacionMensaje = {
  mensaje: string;
  utf8Hex: string;
  hashHex: string;
  hashEntero: bigint;
  hashReducido: bigint;
};

function esPrimo(n: number): boolean {
  if (n < 2) return false;
  const lim = Math.floor(Math.sqrt(n)) + 1;
  for (let i = 2; i < lim; i++) {
    if (n % i === 0) return false;
  }
  return true;
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function inversoMod(a: bigint, m: bigint): bigint {
  const mOriginal = m;
  let aa = a;
  let mm = m;
  let x0 = 0n;
  let x1 = 1n;

  while (aa > 1n) {
    const q = aa / mm;
    const newA = mm;
    const newM = aa % mm;
    aa = newA;
    mm = newM;
    const newX0 = x1 - q * x0;
    const newX1 = x0;
    x0 = newX0;
    x1 = newX1;
  }

  if (x1 < 0n) x1 += mOriginal;
  return x1;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generarLlaves(): {
  llavePublica: LlavePublica;
  llavePrivada: LlavePrivada;
  p: number;
  q: number;
} {
  let p: number;
  let q: number;

  do {
    p = randInt(50, 300);
  } while (!esPrimo(p));

  do {
    q = randInt(50, 300);
  } while (!esPrimo(q) || q === p);

  const n = BigInt(p * q);
  const totient = BigInt((p - 1) * (q - 1));

  let e: bigint;
  do {
    e = BigInt(randInt(2, Number(totient) - 1));
  } while (gcd(e, totient) !== 1n);

  const d = inversoMod(e, totient);

  return {
    llavePublica: [e, n],
    llavePrivada: [d, n],
    p,
    q,
  };
}

/** SHA-256 del mensaje como entero big-endian, luego mod n (mínimo 2). */
export async function prepararMensaje(mensaje: string, n: bigint): Promise<bigint> {
  const t = await transformarMensaje(mensaje, n);
  return t.hashReducido;
}

export async function transformarMensaje(
  mensaje: string,
  n: bigint,
): Promise<TransformacionMensaje> {
  if (!mensaje) {
    throw new Error("Mensaje vacío");
  }

  const utf8Bytes = new TextEncoder().encode(mensaje);
  const buf = await crypto.subtle.digest("SHA-256", utf8Bytes);
  const hashBytes = new Uint8Array(buf);

  let hashEntero = 0n;
  for (let i = 0; i < hashBytes.length; i++) {
    hashEntero = (hashEntero << 8n) + BigInt(hashBytes[i]);
  }

  let hashReducido = hashEntero % n;
  if (hashReducido < 2n) {
    hashReducido = 2n;
  }

  const utf8Hex = Array.from(utf8Bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const hashHex = Array.from(hashBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return {
    mensaje,
    utf8Hex,
    hashHex,
    hashEntero,
    hashReducido,
  };
}

export function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  base %= mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * base) % mod;
    e >>= 1n;
    base = (base * base) % mod;
  }
  return result;
}

export async function firmar(
  mensaje: string,
  llavePrivada: LlavePrivada,
): Promise<{ firma: bigint; hashMensaje: bigint }> {
  const [d, n] = llavePrivada;
  const hashMensaje = await prepararMensaje(mensaje, n);
  const firma = modPow(hashMensaje, d, n);
  return { firma, hashMensaje };
}

export async function verificar(
  mensaje: string,
  firma: bigint,
  llavePublica: LlavePublica,
): Promise<{ valido: boolean; hashRecuperado: bigint; hashMensaje: bigint }> {
  const [e, n] = llavePublica;
  const hashRecuperado = modPow(firma, e, n);
  const hashMensaje = await prepararMensaje(mensaje, n);
  return {
    valido: hashRecuperado === hashMensaje,
    hashRecuperado,
    hashMensaje,
  };
}
