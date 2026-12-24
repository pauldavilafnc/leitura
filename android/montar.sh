#!/usr/bin/env bash
# Monta o APK a partir de dist/, só com as ferramentas do próprio Android SDK (sem Gradle e sem bibliotecas).
#   uso: android/montar.sh saida.apk codigo versao [chave-de-teste]
# DEPURAR=1 deixa o teste enxergar a tela, mesmo com a chave verdadeira.
# Precisa de ANDROID_HOME. Para assinar de verdade: CHAVE_APK, no formato senha:conteúdo-em-base64.
set -euo pipefail
cd "$(dirname "$0")/.."
SAIDA=$1 CODIGO=$2 VERSAO=$3 TESTE=${4:-}
BT=$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | grep -E '^[0-9.]+$' | sort -V | tail -1)/
JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[5-9]/android.jar | sort -V | tail -1)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets" "$T/java" "$T/classes"
cp -r dist "$T/assets/site"; rm -f "$T/assets/site/"{sw.js,ravenhall.apk,apk.json}
"${BT}aapt2" compile --dir android/res -o "$T/res.zip"
"${BT}aapt2" link -o "$T/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml -A "$T/assets" --java "$T/java" --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODIGO" --version-name "$VERSAO" ${TESTE:+--debug-mode} ${DEPURAR:+--debug-mode} "$T/res.zip"
javac -nowarn -encoding UTF-8 -Xlint:-options -source 8 -target 8 -classpath "$JAR" -d "$T/classes" $(find android/java "$T/java" -name '*.java')
"${BT}d8" --release --min-api 26 --lib "$JAR" --output "$T" $(find "$T/classes" -name '*.class')
(cd "$T" && zip -q base.apk classes.dex)
"${BT}zipalign" -p -f 4 "$T/base.apk" "$T/alinhado.apk"
if [ -n "$TESTE" ]; then
  # chave descartável, reaproveitada entre montagens para testar a atualização por cima
  [ -f "$TESTE" ] || keytool -genkeypair -keystore "$TESTE" -storepass teste123 -alias ravenhall -keyalg EC -groupname secp256r1 -validity 9000 -dname CN=Teste 2>/dev/null
  cp "$TESTE" "$T/chave"; SENHA=teste123
else
  SENHA=${CHAVE_APK%%:*}; printf %s "${CHAVE_APK#*:}" | tr -d ' \r\n' | base64 -d > "$T/chave"
fi
SENHA=$SENHA "${BT}apksigner" sign --ks "$T/chave" --ks-key-alias ravenhall --ks-pass env:SENHA --out "$SAIDA" "$T/alinhado.apk"
"${BT}apksigner" verify --print-certs "$SAIDA" | head -3
