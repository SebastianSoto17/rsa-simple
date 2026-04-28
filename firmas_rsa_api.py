from __future__ import annotations

from importlib.machinery import SourceFileLoader
from pathlib import Path
from types import ModuleType

from flask import Flask, jsonify, request


def cargar_modulo_firmas() -> ModuleType:
    ruta = Path(__file__).with_name("firmas_rsa.py")
    loader = SourceFileLoader("firmas_rsa_mod", str(ruta))
    return loader.load_module()


firmas = cargar_modulo_firmas()
app = Flask(__name__)


def error_json(mensaje: str, codigo: int = 400, **extra):
    payload = {"error": mensaje}
    payload.update(extra)
    return jsonify(payload), codigo


def parsear_llave(valor, nombre):
    if not isinstance(valor, list) or len(valor) != 2:
        raise ValueError(f"{nombre} invalida")

    try:
        a = int(valor[0])
        b = int(valor[1])
    except (TypeError, ValueError):
        raise ValueError(f"{nombre} mal formada")

    if a <= 0 or b <= 1:
        raise ValueError(f"{nombre} mal formada")

    return a, b


def parsear_firma(valor):
    try:
        firma = int(valor)
    except (TypeError, ValueError):
        raise ValueError("firma mal formada")

    if firma <= 0:
        raise ValueError("firma mal formada")

    return firma


@app.get("/api/health")
def health():
    return jsonify({"ok": True})


@app.post("/api/generar-llaves")
def generar_llaves():
    pub, priv, p, q, totient = firmas.generar_llaves_con_detalle()
    return jsonify(
        {
            "llave_publica": [pub[0], pub[1]],
            "llave_privada": [priv[0], priv[1]],
            "p": p,
            "q": q,
            "totient": totient,
        }
    )


@app.post("/api/firmar")
def firmar():
    data = request.get_json(silent=True) or {}
    mensaje = data.get("mensaje")
    llave_privada = data.get("llave_privada")

    if not isinstance(mensaje, str):
        return error_json("entrada no valida o mal formada", detalle="mensaje invalido")

    if not mensaje.strip():
        return error_json("mensaje vacio", detalle="Ingrese un mensaje antes de firmar")

    try:
        d, n = parsear_llave(llave_privada, "llave_privada")
        hash_mensaje = firmas.preparar_mensaje(mensaje, n)
        ascii_mensaje = firmas.mensaje_ascii(mensaje)
        firma = firmas.firmar(mensaje, (d, n))
    except ValueError as exc:
        return error_json("entrada no valida o mal formada", detalle=str(exc))

    return jsonify(
        {
            "firma": firma,
            "hash_mensaje": hash_mensaje,
            "ascii_mensaje": ascii_mensaje,
            "operacion": f"{hash_mensaje}^{d} mod {n}",
            "n": n,
        }
    )


@app.post("/api/verificar")
def verificar():
    data = request.get_json(silent=True) or {}
    mensaje = data.get("mensaje")
    firma = data.get("firma")
    llave_publica = data.get("llave_publica")

    if not isinstance(mensaje, str):
        return error_json("entrada no valida o mal formada", detalle="mensaje invalido")

    if not mensaje.strip():
        return error_json("mensaje vacio", detalle="Ingrese un mensaje antes de verificar")

    try:
        firma_int = parsear_firma(firma)
        e, n = parsear_llave(llave_publica, "llave_publica")
    except ValueError as exc:
        return error_json("entrada no valida o mal formada", detalle=str(exc))

    hash_recuperado = pow(firma_int, e, n)
    try:
        hash_mensaje = firmas.preparar_mensaje(mensaje, n)
        valido = firmas.verificar(mensaje, firma_int, (e, n))
    except ValueError as exc:
        return error_json("entrada no valida o mal formada", detalle=str(exc))

    motivo = "firma valida"
    if not valido:
        motivo = "la firma no corresponde al mensaje recibido"
        if firma_int >= n:
            motivo = "entrada no valida o mal formada"
        elif hash_recuperado != hash_mensaje:
            motivo = "mensaje alterado, firma incorrecta o llave publica incorrecta"

    return jsonify(
        {
            "verificacion": bool(valido),
            "hash_recuperado": hash_recuperado,
            "hash_mensaje": hash_mensaje,
            "operacion": f"{firma_int}^{e} mod {n}",
            "n": n,
            "motivo": motivo,
        }
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=True)
