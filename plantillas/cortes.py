# Decisiones de montaje de un video largo. Copia este archivo a videos/<video>/grabacion/cortes.py y cambia los datos.
# Lo ejecuta herramientas/largo/montaje.py; al principio de ese script está explicado cada nombre.
# Los datos de ejemplo son los de una grabación de un minuto, para que se vea la forma de cada uno.
import os

NOMBRE = 'mi-video'   # carpeta del video en remotion/src y remotion/public/media: solo letras, números y guiones
# Carpeta de trabajo (el audio de cada parte y los segmentos). Es la misma que se le pasa a transcribir_tramos.py:
# trabajo-temporal/<NOMBRE>, en la raíz del proyecto.
TMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'trabajo-temporal', NOMBRE)
FPS = 30              # cuadros por segundo de la grabación (ffprobe lo dice)

# Tramos que se quedan, por parte: los números son los «i» de grabacion/tramosN.json. Lo que no está aquí se corta.
QUEDAN = {
    '1': rango((0, 4), 6),   # del 0 al 4 y el 6. El 5 era un arranque en falso que se repite entero en el 6
}

# Lo que sigue es opcional: se deja vacío lo que no haga falta.
COLA = {}             # {('1', 4): 'de verdad'}: el tramo se queda hasta justo antes de esas palabras (última aparición)
COLA_FRASE = set()    # {('1', 4)}: colas que acaban donde acaba una frase
CABEZA = {}           # {('1', 6): 'después de'}: el tramo empieza en esas palabras
QUITA = {}            # {('1', 3): (27.4, 27.9)}: muletilla que se quita por tiempo de la grabación, en segundos
DENTRO = {}           # {('1', 2): ('cuando tienen', 'y cada área')}: trozo de en medio que se quita
GANANCIA = {}         # {'1': 1.8}: si una parte quedó más baja que las demás (dB)

# Escenas del storyboard: dónde empieza cada una (parte, tramo y, si empieza a mitad de tramo, sus primeras palabras).
ESCENAS = [('s01', '1', 0), ('s02', '1', 1), ('s03', '1', 3), ('s04', '1', 4), ('s05', '1', 6)]
# Bloques en los que se edita y se renderiza el video: cada uno empieza en la primera escena que nombra.
BLOQUES = [('b1', 's01'), ('b2', 's04')]
# Lo que Whisper oye mal, corregido para los textos en pantalla.
CORRIGE = [(r'\bHGPT\b', 'ChatGPT')]
# La transcripción corregida a mano en un sitio (lo que se corrige en el panel con «Corregir»): no cambia el corte.
TEXTO = []            # [('1', 9.77, 10.14, 'ChatDPT', 'ChatGPT')]: parte, desde, hasta (segundos), lo que decía, cómo se escribe
