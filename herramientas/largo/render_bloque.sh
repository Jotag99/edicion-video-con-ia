#!/bin/zsh
# Renderiza un bloque de un video largo y lo deja a -14 LUFS, listo para unir.
#
#   herramientas/largo/render_bloque.sh <entrada.jsx> <IdComposición> <salida.mp4> [carpeta de trabajo]
#   herramientas/largo/render_bloque.sh src/ia2027/entrada-b4.jsx IA2027B4 "/…/videos/<video>/render/bloque4-v2.mp4"
#
# <entrada.jsx> es relativa a remotion/ (una entrada por bloque, para no cargar los demás al renderizar).
# El render crudo va a la carpeta de trabajo (por defecto trabajo-temporal/render, en la raíz del proyecto)
# y se borra al terminar; TMPDIR también apunta ahí para que Remotion no llene el disco del Mac.
# Volumen: ganancia = -14 - (LUFS medidos) + 0,1 y un limitador a -1,5 dB de pico.
set -e
ENTRADA=$1; COMP=$2; SALIDA=$3; T=${4:-${0:A:h}/../../trabajo-temporal/render}
[ -n "$SALIDA" ] || { echo "Uso: render_bloque.sh <entrada.jsx> <IdComposición> <salida.mp4> [carpeta de trabajo]"; exit 1; }
SALIDA=${SALIDA:a}; mkdir -p "${SALIDA:h}"   # la salida se cuenta desde donde se llama, no desde remotion/
cd "${0:A:h}/../../remotion"
export TMPDIR=$T/tmp-$COMP; mkdir -p $TMPDIR
crudo=$T/$COMP-crudo.mp4
npx remotion render $ENTRADA $COMP $crudo --crf=18 --concurrency=4 --log=error
I=$(ffmpeg -hide_banner -i $crudo -af loudnorm=print_format=summary -f null - 2>&1 | awk '/Input Integrated/{print $3}')
g=$(python3 -I -c "print(round(-14.0-($I)+0.1,2))")
ffmpeg -v error -y -i $crudo -c:v copy -af "volume=${g}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -c:a aac -b:a 256k -movflags +faststart "$SALIDA"
F=$(ffmpeg -hide_banner -i "$SALIDA" -af loudnorm=print_format=summary -f null - 2>&1 | awk '/Input Integrated/{i=$3}/Input True Peak/{p=$4}END{print i" LUFS, pico "p" dBTP"}')
echo "$COMP listo: crudo $I LUFS, ganancia $g dB, final $F, $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$SALIDA") cuadros"
rm -rf $TMPDIR $crudo
