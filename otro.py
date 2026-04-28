import math
import random
import hashlib


# determinar si un numero es primo
def es_primo(n):
    if n < 2:
        return False

    for i in range(2, int(math.sqrt(n))+1):
        if n % i == 0:
            return False

    return True


# inverso modular usando Euclides extendido
def inverso_mod(a,m):

    m_original = m
    x0 = 0
    x1 = 1

    while a > 1:
        q = a // m

        a,m = m,a % m

        x0,x1 = x1-q*x0,x0

    if x1 < 0:
        x1 += m_original

    return x1

#generar los parametros p, q, n y totient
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



# generar llaves
def generar_llaves():

    p,q,n,totient = _generar_parametros()

    while True:
        e = random.randint(2,totient-1)

        if math.gcd(e,totient)==1:
            break


    d = inverso_mod(e,totient)

    llave_publica=(e,n)
    llave_privada=(d,n)

    return llave_publica,llave_privada



# preparar mensaje con hash
def preparar_mensaje(mensaje,n):

    if not mensaje:
        raise ValueError("Mensaje vacio")


    hash_bytes = hashlib.sha256(
        mensaje.encode()
    ).digest()


    hash_entero = int.from_bytes(
        hash_bytes,
        byteorder="big"
    )


    hash_reducido = hash_entero % n


    if hash_reducido < 2:
        hash_reducido = 2

    return hash_reducido



def mensaje_ascii(mensaje):

    if not mensaje:
        raise ValueError("Mensaje vacio")

    valores=[ord(c) for c in mensaje]

    return " ".join(
        str(v) for v in valores
    )



# firmar mensaje
def firmar(mensaje,llave_privada):

    if not isinstance(mensaje,str):
        raise TypeError("Entrada invalida")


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



# verificar firma
def verificar(
    mensaje,
    firma,
    llave_publica
):

    if not isinstance(mensaje,str):
        return False

    if not isinstance(firma,int):
        return False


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



# validaciones solicitadas
def validaciones(
    llave_publica,
    llave_privada
):

    #mensaje vacio
    try:
        firmar(
            "",
            llave_privada
        )

    except Exception as e:
        print(
            "Mensaje vacio:",
            e
        )


    #mensaje alterado
    mensaje = "Transferir 100"

    firma = firmar(
        mensaje,
        llave_privada
    )

    print(
        "Mensaje alterado:",
        verificar(
            "Transferir 9999",
            firma,
            llave_publica
        )
    )


    # 3 llave publica incorrecta
    llave_publica_falsa,_ = generar_llaves()

    print(
        "Llave publica incorrecta:",
        verificar(
            mensaje,
            firma,
            llave_publica_falsa
        )
    )


    # 4 entrada mal formada
    try:
        firmar(
            12345,
            llave_privada
        )

    except Exception as e:
        print(
            "Entrada invalida:",
            e
        )


    # 5 firma no corresponde
    firma_falsa = firma + 1

    print(
        "Firma incorrecta:",
        verificar(
            mensaje,
            firma_falsa,
            llave_publica
        )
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


    print(
        "Llave publica:",
        llave_publica
    )

    print(
        "Llave privada:",
        llave_privada
    )

    print(
        "ASCII:",
        mensaje_ascii(mensaje)
    )

    print(
        "Firma:",
        firma
    )

    print(
        "Verificacion:",
        es_valida
    )


    validaciones(
        llave_publica,
        llave_privada
    )



if __name__=="__main__":
    main()