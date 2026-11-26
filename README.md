# 📷 3D Sinematik Kamera Vizörü Scrollytelling Deneyimi

**Three.js**, **GSAP ScrollTrigger**, **Lenis** ve **Vite** ile geliştirilmiş, Awwwards düzeyinde web tabanlı 3D scrollytelling portfolyo deneyimi. Proje; kullanıcıyı klasik bir Canon analog fotoğraf makinesinin dışından başlatır, gerçekçi optik vizör HUD'uyla prizmadan içeri daldırır, dahili lens tünelinden geçirir ve rüzgar shader'lı çimenlik vadiye fırlatarak orkide çiçeğine ve çift taraflı 3D imza amblemine makro odaklanır.

---

## ✨ Özellikler

- **🎬 GSAP ScrollTrigger & Lenis Pürüzsüz Scrollytelling Rotası**
  - **1. Aşama — Gövde:** Canon gövdesine dışarıdan yumuşak sinematik yaklaşma ve vizör eksenine hizalanma.
  - **2. Aşama — Vizör:** Gerçekçi Canon optik vizör kadrajı (`f/1.4 · 1/1000 · ISO 100 · 50mm`) eşliğinde prizmadan içeri dalış.
  - **3. Aşama — Lens Tüneli:** Mercek eksenine (`Y: 0.24`) kontrollü iniş, pozlama karartması ve mercek kırılması (Chromatic Aberration).
  - **4. Aşama — Işığa Çıkış:** Ön mercekten altın saat güneşine, prosedürel `Lensflare` parlamasına ve bloom efektli doğaya ani çıkış.
  - **5. Aşama — Makro & İmza:** Orkide çiçeğine sığ alan derinliği (`BokehPass` DOF) ile makro odaklanma, 3D cam amblem ve final portfolyo kartı.

- **🎨 Sinematik Aydınlatma, Shader ve Post-Processing**
  - `RoomEnvironment` PMREM yansıma haritası ve yumuşak PCF gölgeler.
  - `MeshStandardMaterial.onBeforeCompile` ile kökleri zemine sabitlenmiş, her yaprağı bağımsız dalgalanan **GLSL rüzgar shader'lı çimenler** (`THREE.InstancedMesh`).
  - Özel shader'lı atmosferik polen/toz parçacıkları ve prosedürel engebeli doğa zemini.
  - Lineer renk uzayında `UnrealBloomPass`, `BokehPass` (DOF), `SMAAPass` ve özel `CinematicLensShader` (Chromatic Aberration + Vignette + Film Grain).

- **📱 Çift Katmanlı Varlık Yükleyici (Desktop Ultra / Mobile Draco)**
  - **Masaüstü:** Orijinal yüksek çözünürlüklü `camera.glb` ve `flower.glb` modelleri kalite kaybı olmadan yüklenir.
  - **Mobil / Düşük Bellekli Cihazlar:** `gltf-transform` (Draco + WebP 1024px) ile sıkıştırılmış `camera-mobile.glb` ve `flower-mobile.glb` varyantları otomatik seçilir; GPU efektleri FPS'i koruyacak şekilde ölçeklenir.

- **🎧 Prosedürel Web Audio API Ses Motoru & Çift Dilli Arayüz (TR / EN)**
  - Harici ses dosyası olmadan gerçek zamanlı sentezlenen mekanik **deklanşör**, **AF odak kilidi** ve arayüz mikro sesleri (sağ üstten açılıp kapatılabilir).
  - Yüzdelikli diyafram preloader'ı, sağ kenarda tıklanabilir 5 aşamalı bölüm çubuğu ve tek tıkla **TR / EN** dil geçişi.

- **🕹️ Hibrit OrbitControls & Raya Dönüş**
  - Kullanıcı istediği an sol tık ile döndürüp sağ tık ile sahneyi kaydırarak inceleme yapabilir; kaydırma veya **"Raya Dön"** komutu ile kamera `lerpVectors` üzerinden pürüzsüzce yönetmen rayına döner.

---

## 🛠️ Kullanılan Teknolojiler

- **[Three.js](https://threejs.org/)** (`v0.187+`) — WebGL sahne, PMREM IBL, `InstancedMesh`, özel GLSL shader'lar, `EffectComposer` post-processing ve `DRACOLoader`.
- **[GSAP & ScrollTrigger](https://greensock.com/scrolltrigger/)** — 5 aşamalı zaman çizelgesi, scrub interpolasyonu ve dinamik pozlama/efekt geçişleri.
- **[Lenis](https://lenis.darkroom.engineering/)** — Sinematik akıcılıkta pürüzsüz kaydırma fiziği.
- **[Vite](https://vitejs.dev/)** (`v8+`) — Modern geliştirme sunucusu ve üretim derleyicisi.

---

## 🕹️ Kontroller ve Etkileşim

| Etkileşim | Eylem |
| --- | --- |
| **Kaydırma / Fare Tekerleği** | Sinematik 5 aşamalı rota boyunca akıcı ilerleme |
| **Sol Tık + Sürükle** | Serbest inceleme modunda kamerayı döndürme |
| **Sağ Tık + Sürükle** | Serbest inceleme modunda bakış açısını kaydırma (Pan) |
| **Sağ Kenar Çubuğu** | Doğrudan ilgili sahne aşamasına yumuşak geçiş |
| **Tekrar Kaydırma / Raya Dön** | Sinematik kamera rayına pürüzsüz dönüş |

---

## 🚀 Kurulum ve Çalıştırma

### Gereksinimler

- [Node.js](https://nodejs.org/) (v18 veya üzeri önerilir)

### Adımlar

1. Repoyu klonlayın:
   ```bash
   git clone https://github.com/loxiwwxd/3d-cinematic-camera-scrollytelling.git
   cd 3d-cinematic-camera-scrollytelling
   ```

2. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```

4. Canlı (production) derleme alın ve önizleyin:
   ```bash
   npm run build
   npm run preview
   ```

---

## 📁 Proje Dosya Yapısı

```text
├── public/
│   ├── models/
│   │   ├── camera.glb            # Orijinal Canon F-1 kamera modeli (Masaüstü)
│   │   ├── camera-mobile.glb     # Draco + WebP optimize kamera modeli (Mobil)
│   │   ├── flower.glb            # Orijinal orkide modeli (Masaüstü)
│   │   └── flower-mobile.glb     # Draco + WebP optimize orkide modeli (Mobil)
│   └── favicon.svg
├── src/
│   ├── audio/
│   │   └── soundEngine.js        # Prosedürel Web Audio deklanşör ve AF sesleri
│   ├── loaders/
│   │   └── modelLoader.js        # Cihaz algılamalı GLTF + DRACOLoader yöneticisi
│   ├── scene/
│   │   ├── creditSignature.js    # Çift taraflı cam "made by loxiw" 3D amblemi
│   │   ├── environment.js        # PMREM aydınlatma, gölge, zemin ve Lensflare
│   │   ├── foliage.js            # Rüzgar shader'lı InstancedMesh çimenler ve polenler
│   │   └── postprocessing.js     # Bloom, Bokeh (DOF), SMAA, Aberration, Grain
│   ├── ui/
│   │   └── hud.js                # Preloader, Canon vizör HUD, aşama rayı, final kart
│   ├── i18n.js                   # TR / EN metin sözlüğü
│   ├── main.js                   # Ana giriş noktası, render döngüsü ve dispose
│   ├── style.css                 # Editoryal HUD ve duyarlı stiller
│   └── trajectory.js             # Lenis + GSAP timeline ve hibrit OrbitControls
├── index.html
├── package.json
└── README.md
```

---

## 👤 Geliştirici

**loxiw** tarafından geliştirilmiştir.

- GitHub: [@loxiwwxd](https://github.com/loxiwwxd)
