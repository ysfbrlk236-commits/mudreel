# Mudreel

Ege'den Erzurum'a tek yolculuk: çamur, taş, buz ve vinç halatıyla ilerlenen, sakin ama zorlu bir arazi sürüş oyunu. Windows için.

**[Son sürümü indir](../../releases/latest)**

![Karadeniz](gorsel/1.jpg)

| | |
| --- | --- |
| ![Ege](gorsel/2.jpg) | ![Kapadokya](gorsel/3.jpg) |
| ![Erzurum](gorsel/4.jpg) | ![Kapadokya kanyonu](gorsel/5.jpg) |

## Neler var

- Dört bölge, tek yol: Ege, Karadeniz, Kapadokya, Erzurum
- Süspansiyonu, kaymayı ve zemine batmayı hesaplayan araç fiziği (saniyede 480 adım)
- Ezilen kaporta, kırılan ve kopan parçalar
- Üç araç: Keçi, Çekirge, Katır
- Asma köprü, çöken mağara çatısı, çatlayan buz gibi bölgeye özgü engeller
- Balık tutma, hayvan izi sürme, kurtarma ve yarış görevleri
- Oynadıkça açılan sticker, jant ve parçalar
- En çok 3 kişiyle online sürüş

## Kurulum

1. [Releases](../../releases/latest) sayfasından `Mudreel-Windows.zip` dosyasını indir.
2. Zip dosyasını bir klasöre çıkar.
3. `Mudreel.exe` dosyasını aç.

Uygulama imzalı olmadığı için Windows uyarı gösterebilir: **Ek bilgi > Yine de çalıştır**.

## Tuşlar

| Tuş | İş |
| --- | --- |
| W A S D | Sürüş |
| E / Q | Vites artır / azalt |
| F | Vinç |
| R (basılı tut) | Son bayrağa dön |
| O | Hasar raporu |
| N | Araç ekranı |
| Esc | Menü |

## Derle

Node.js gerekir.

```
node yap.mjs
```

Bu komut oyunu derleyip `windows/app/oyun/` klasörüne koyar. Denemek için:

```
cd windows/app
npx electron@45.8.2 .
```

Windows zip dosyası `windows/paket.mjs` ile (Linux ya da WSL), APK `android/yap.sh` ile hazırlanır. APK için derleme araçları ve imza anahtarı ayrıca gerekir; bu depoda yoktur.

## Klasörler

- `oyun/src/` oyunun kodu: `main.js` ana döngü, `physics.js` araç fiziği, `terrain.js` arazi ve parkurlar, `world.js` ışık, ağaç, çim, `truck.js` araç modelleri ve hasar, `net.js` online
- `windows/`, `android/` uygulama kabukları

Oyunun eski adı Overmoor'du. Kayıtlar ve Android paketi içeride bu adı kullanmaya devam eder.

## Yapım

Fikir, tasarım kararları ve denemeler bana ait; kod Claude ile birlikte yazıldı.

Kullanılan kütüphane, yazı tipi ve ses kaynakları: [UCUNCU_TARAF.md](UCUNCU_TARAF.md)

---

**English:** Mudreel is a calm but demanding low-poly off-road game set on one continuous journey across four regions of Türkiye. It runs on Windows and is built with three.js. The game is in Turkish.
