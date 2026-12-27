# film2.py tam ... ile çekilen kareleri tek uçuşta birleştirir
set -e; K="$(cd "$(dirname "$0")" && pwd)/dist"; cd /tmp/uf; F="-framerate 60 -i"
ffmpeg -v error -y $F sin_%04d.jpg $F gol_%04d.jpg $F kap_%04d.jpg $F kar_%04d.jpg $F deg_%04d.jpg $F son_%04d.jpg -filter_complex "[0][1]xfade=duration=0.35:offset=3.45[a];[a][2]xfade=duration=0.3:offset=5.95[b];[b][3]xfade=duration=0.3:offset=8.65[c];[c][4]xfade=duration=0.35:offset=11.30[d];[d][5]xfade=duration=0.2:offset=12.85,format=yuv420p[v]" -map "[v]" -c:v libvpx-vp9 -b:v 0 -crf 43 -row-mt 1 -tile-columns 2 -cpu-used 3 -g 240 "$K/ucus.webm"
