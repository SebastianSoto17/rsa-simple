import math
import random
import hashlib

#determinar si un numero es primo
def es_primo(n):
    if n < 2:
        return False

    for i in range(2, int(math.sqrt(n))+1):
        if n % i == 0:
            return False

    return True

#inverso modular usando algoritmo de Euclides extendido
def inverso_mod(a,m):

    m_original = m
    x0 = 0
    x1 = 1

    while a > 1:
        q = a // m

        a,m = m, a % m

        x0,x1 = x1 - q*x0, x0

    if x1 < 0:
        x1 += m_original

    return x1

def _generar_parametros():
    while True:
        p = random.randint(50,300)
        if es_primo(p):
            break

    while True:
        q = random.randint(50,300)
        if es_primo(q) and q != p:
            break

    n = p*q
    totient = (p-1)*(q-1)
    return p,q,n,totient


#generar las llaves publicas y privadas utilizando los valores de p y q aleatorios primos
def generar_llaves():
    p,q,n,totient = _generar_parametros()

    while True:
        e = random.randint(2,totient-1)

        if math.gcd(e,totient)==1:
            break


    d = inverso_mod(e,totient)


    llave_publica = (e,n)
    llave_privada = (d,n)

    return llave_publica,llave_privada


def generar_llaves_con_detalle():
    p,q,n,totient = _generar_parametros()

    while True:
        e = random.randint(2,totient-1)

        if math.gcd(e,totient)==1:
            break

    d = inverso_mod(e,totient)
    llave_publica = (e,n)
    llave_privada = (d,n)

    return llave_publica,llave_privada,p,q,totient


#preparar el mensaje para ser firmado usando SHA-256
def preparar_mensaje(mensaje,n):

    if not isinstance(mensaje, str):
        raise ValueError("Mensaje invalido")

    if not mensaje.strip():
        raise ValueError("Mensaje vacio")


    hash_bytes = hashlib.sha256(
        mensaje.encode()
    ).digest()


    hash_entero = int.from_bytes(
        hash_bytes,
        byteorder="big"
    )

#reducir el hash a un valor entre 2 y n-1
    hash_reducido = hash_entero % n


    if hash_reducido < 2:
        hash_reducido = 2


    return hash_reducido


def mensaje_ascii(mensaje):

    if not isinstance(mensaje, str):
        raise ValueError("Mensaje invalido")

    if not mensaje.strip():
        raise ValueError("Mensaje vacio")

    valores = [ord(c) for c in mensaje]
    representacion = " ".join(str(v) for v in valores)
    return representacion


#generar la firma digital del mensaje usando la llave privada
def firmar(mensaje,llave_privada):

    if (
        not isinstance(llave_privada, tuple) or
        len(llave_privada) != 2
    ):
        raise ValueError("Llave privada invalida")

    d,n = llave_privada

    hash_mensaje = preparar_mensaje(
        mensaje,
        n
    )

    firma = pow(
        hash_mensaje,
        d,
        n
    )

    return firma


#verificar la firma digital del mensaje usando la llave publica
def verificar(
    mensaje,
    firma,
    llave_publica
):

    if (
        not isinstance(llave_publica, tuple) or
        len(llave_publica) != 2
    ):
        raise ValueError("Llave publica invalida")

    if not isinstance(firma, int):
        raise ValueError("Firma invalida")

    e,n = llave_publica


    hash_recuperado = pow(
        firma,
        e,
        n
    )


    hash_mensaje = preparar_mensaje(
        mensaje,
        n
    )


    return (
        hash_recuperado ==
        hash_mensaje
    )



def main():

    llave_publica, llave_privada = generar_llaves()


    mensaje = input(
        "Ingrese mensaje: "
    ).strip()


    if not mensaje:
        return


    firma = firmar(
        mensaje,
        llave_privada
    )


    es_valida = verificar(
        mensaje,
        firma,
        llave_publica
    )


    print("Llave publica:",llave_publica)
    print("Llave privada:",llave_privada)
    print("Firma:",firma)
    print("Verificacion:",es_valida)


if __name__ == "__main__":
    main()