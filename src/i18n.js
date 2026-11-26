/**
 * Bilingual (TR / EN) editorial copy and HUD translations.
 */
export const TRANSLATIONS = {
  tr: {
    brandSub: 'OPTİK YOLCULUK',
    loadingLabel: 'SAHNE HAZIRLANIYOR',
    loadingDesktop: 'MASAÜSTÜ ULTRA KALİTE (ORİJİNAL MESH)',
    loadingMobile: 'MOBİL OPTİMİZE MOD (DRACO)',
    enterBtn: 'DENEYİME GİR',
    scrollPrompt: 'Keşfetmek için kaydır',
    controlsIdle: 'Sol Tık: Döndür · Sağ Tık: Kaydır · Tekerlek: Akış',
    controlsInspecting: 'Serbest İnceleme Modu Aktif',
    resetCam: 'Raya Dön',
    soundOn: 'Ses Açık',
    soundOff: 'Ses Kapalı',
    vfFocus: 'ODAK KİLİTLİ',
    vfMode: 'MANUEL M',
    finalTag: 'İNTERAKTİF WEBGL PORTFOLYO',
    finalTitle: 'Optik & Doğa',
    finalDesc:
      'Canon F-1 mekanik vizöründen doğanın makro derinliğine uzanan gerçek zamanlı Three.js scrollytelling çalışması.',
    githubBtn: 'GitHub @loxiwwxd',
    replayBtn: 'Başa Dön',
    loadError: '3D modeller yüklenirken bir sorun oluştu. Lütfen sayfayı yenileyin.',
    webglError: 'Tarayıcınızda WebGL desteği bulunamadı veya devre dışı bırakılmış.',
    stages: [
      {
        num: '01',
        label: 'Gövde',
        title: 'Analog Mühendislik',
        desc: 'Işığın ve mekaniğin buluştuğu klasik Canon gövdesine dışarıdan ilk bakış.'
      },
      {
        num: '02',
        label: 'Vizör',
        title: 'Kadrajın Eşiği',
        desc: 'Optik vizör penceresine hizalanma; gerçek ile objektif arasındaki sınır.'
      },
      {
        num: '03',
        label: 'Lens Tüneli',
        title: 'Camın İçinden',
        desc: 'Karanlık optik tünelden geçerken mercek elemanları ışığı büker.'
      },
      {
        num: '04',
        label: 'Işığa Çıkış',
        title: 'Doğaya Açılım',
        desc: 'Ön mercekten altın saat güneşine ve rüzgârlı vadiye ani geçiş.'
      },
      {
        num: '05',
        label: 'Makro',
        title: 'Odak Noktası',
        desc: 'Orkidenin narin dokusunda sığ alan derinliği ve loxiw imzası.'
      }
    ]
  },
  en: {
    brandSub: 'OPTICAL JOURNEY',
    loadingLabel: 'PREPARING SCENE',
    loadingDesktop: 'DESKTOP ULTRA QUALITY (ORIGINAL MESH)',
    loadingMobile: 'MOBILE OPTIMIZED MODE (DRACO)',
    enterBtn: 'ENTER EXPERIENCE',
    scrollPrompt: 'Scroll to explore',
    controlsIdle: 'Left Drag: Rotate · Right Drag: Pan · Scroll: Rail',
    controlsInspecting: 'Free Inspection Active',
    resetCam: 'Reset Rail',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
    vfFocus: 'FOCUS LOCKED',
    vfMode: 'MANUAL M',
    finalTag: 'INTERACTIVE WEBGL SHOWCASE',
    finalTitle: 'Optics & Nature',
    finalDesc:
      'Real-time Three.js scrollytelling journey traveling through a mechanical Canon F-1 viewfinder into macro nature.',
    githubBtn: 'GitHub @loxiwwxd',
    replayBtn: 'Replay',
    loadError: 'Failed to load 3D models. Please refresh the page.',
    webglError: 'WebGL is unavailable or disabled in your browser.',
    stages: [
      {
        num: '01',
        label: 'Body',
        title: 'Analog Precision',
        desc: 'An exterior study of the classic Canon chassis where mechanics meet light.'
      },
      {
        num: '02',
        label: 'Viewfinder',
        title: 'Through the Prism',
        desc: 'Aligning with the optical viewfinder—the threshold between observer and frame.'
      },
      {
        num: '03',
        label: 'Lens Barrel',
        title: 'Inside the Glass',
        desc: 'Descending along the optical axis as multi-coated elements bend incoming light.'
      },
      {
        num: '04',
        label: 'Emergence',
        title: 'Into the Meadow',
        desc: 'Bursting past the front element into golden-hour flare and swaying grass.'
      },
      {
        num: '05',
        label: 'Macro',
        title: 'Focal Point',
        desc: 'Shallow depth of field resting on the orchid bloom and the loxiw emblem.'
      }
    ]
  }
};

export function getStageTranslation(lang, stageIndex) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.tr;
  const clamped = Math.max(0, Math.min(dict.stages.length - 1, stageIndex));
  return dict.stages[clamped];
}
