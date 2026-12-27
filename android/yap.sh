set -e
cd "$(dirname "$0")"; A=arac/at/prebuilt/linux/aapt2_64; F=arac/at/prebuilt/android-framework.jar; unset _JAVA_OPTIONS JAVA_TOOL_OPTIONS
cp ../oyun/dist/COR.html app/assets/oyun/index.html; cp ../oyun/dist/{muzik.mp3,ses2.mp3,ucus.webm,SESLER.txt} app/assets/oyun/
for f in index 404; do sed 's#ovm://ana/#https://ekran.overmoor.invalid/#g' ../windows/app/ekran/$f.html > app/assets/ekran/$f.html; done
rm -rf o; mkdir -p o/stub o/cls o/dex; python3 -I sap.py
javac -nowarn --release 8 -d o/stub $(find app/stub -name '*.java') 2>&1 | grep -v "warning" || true
javac -nowarn --release 8 -cp o/stub -d o/cls $(find app/java -name '*.java') 2>&1 | grep -v "warning\|^Note" || true
java -cp arac/jx/lib/jadx-1.5.3-all.jar com.android.tools.r8.D8 --release --min-api 26 --classpath o/stub --output o/dex $(find o/cls -name '*.class')
$A compile --dir app/res -o o/res.zip
$A link -o o/t.apk -I $F --manifest app/AndroidManifest.xml -A app/assets --min-sdk-version 26 --target-sdk-version 34 --compile-sdk-version-code 34 --compile-sdk-version-name 14 -0 mp3 -0 webm -0 arsc o/res.zip
(cd o/dex && zip -q ../t.apk classes.dex)
rm -rf cikti; java -jar arac/uas.jar -a o/t.apk --ks gizli/overmoor.p12 --ksAlias overmoor --ksPass "$(cat gizli/parola.txt)" --ksKeyPass "$(cat gizli/parola.txt)" -o cikti | grep -v "^$" | head -20
mv cikti/*.apk cikti/Mudreel.apk; ls -la cikti
