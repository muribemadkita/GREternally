// ================= KONFIGURASI HARI H =================
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx1azPSJxp-WpfTnwin5GpN1xiHUduQFS-M4s99nyt89pkWpZ57KOq8SVNg1XJbVmF9/exec";
const TANGGAL_HARI_H = "2027-01-17"; // YYYY-MM-DD (Minggu, 17 Januari 2027)
const VENUE_LAT = -6.5510906;
const VENUE_LNG = 106.8165799;
const MAX_JARAK_METER = 1500;
const BATAS_DETIK_MEDIA = 10;

const paramsHH = new URLSearchParams(window.location.search);
const isPreviewMode = paramsHH.get("preview") === "1";
const tamuParam = paramsHH.get("to");

let lokasiValid = false;
let absenTerbuka = false;
let modeMedia = "foto_voice"; // "foto_voice" | "video"

let fotoBlobSiapKirim = null;
let fotoMimeSiapKirim = "";
let fotoNamaFileSiapKirim = "";

let voiceBlobSiapKirim = null;
let voiceMimeSiapKirim = "";
let voiceNamaFileSiapKirim = "";

let videoBlobSiapKirim = null;
let videoMimeSiapKirim = "";
let videoNamaFileSiapKirim = "";

let mediaRecorder = null;
let liveStream = null;
let chunksRekaman = [];
let timerInterval = null;
let detikBerjalan = 0;

// ================= 0. MUSIK LATAR WEDDING EXPERIENCE (AUTO-ON) =================
const hhMusic = document.getElementById("hh-music");
const hhMusicBtn = document.getElementById("hh-music-toggle");
let musikHariHNyala = false;

function sinkronMusikHariH() {
  if (!hhMusicBtn) return;
  hhMusicBtn.textContent = musikHariHNyala ? "♪ On" : "♪ Off";
  hhMusicBtn.classList.toggle("is-playing", musikHariHNyala);
}

function putarMusikHariH() {
  if (!hhMusic) return Promise.resolve();
  return hhMusic
    .play()
    .then(() => {
      musikHariHNyala = true;
      sinkronMusikHariH();
    })
    .catch(() => {
      musikHariHNyala = !hhMusic.paused;
      sinkronMusikHariH();
    });
}

function toggleMusikHariH() {
  if (!hhMusic) return;
  if (hhMusic.paused) {
    putarMusikHariH();
  } else {
    hhMusic.pause();
    musikHariHNyala = false;
    sinkronMusikHariH();
  }
}

(function autoPlaySaatMasukHariH() {
  if (!hhMusic) return;

  putarMusikHariH();
  window.addEventListener("load", () => {
    if (hhMusic.paused) putarMusikHariH();
  });

  function bukaKunciAudioPertamaKali() {
    if (hhMusic.paused && !musikHariHNyala) {
      putarMusikHariH();
    }
    document.removeEventListener("pointerdown", bukaKunciAudioPertamaKali);
    document.removeEventListener("touchstart", bukaKunciAudioPertamaKali);
    document.removeEventListener("keydown", bukaKunciAudioPertamaKali);
  }

  document.addEventListener("pointerdown", bukaKunciAudioPertamaKali, { passive: true });
  document.addEventListener("touchstart", bukaKunciAudioPertamaKali, { passive: true });
  document.addEventListener("keydown", bukaKunciAudioPertamaKali);
})();

const inputAbsenNama = document.getElementById("absen-nama");
const inputMediaPengirim = document.getElementById("media-pengirim");
if (tamuParam) {
  if (inputAbsenNama && !inputAbsenNama.value) inputAbsenNama.value = tamuParam;
  if (inputMediaPengirim && !inputMediaPengirim.value) inputMediaPengirim.value = tamuParam;
}

if (isPreviewMode) {
  const bypassEl = document.getElementById("bypass-geo");
  if (bypassEl) bypassEl.checked = true;
}

// ================= 1. CEK WAKTU HARI H & LOKASI =================
function cekWaktuHariH() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hariIni = `${y}-${m}-${d}`;
  const cocokHariH = hariIni === TANGGAL_HARI_H;

  const pillWaktu = document.getElementById("pill-waktu");
  if (pillWaktu) {
    pillWaktu.textContent = cocokHariH
      ? "Waktu: Hari H Aktif ✓"
      : `Waktu: ${hariIni} (Hari H: ${TANGGAL_HARI_H})`;
  }
  return cocokHariH;
}

function hitungJarakMeter(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function cekLokasiVenue() {
  const titleEl = document.getElementById("geo-status-title");
  const subEl = document.getElementById("geo-status-sub");
  const pillLokasi = document.getElementById("pill-lokasi");

  if (!navigator.geolocation) {
    if (subEl) subEl.textContent = "Browser tidak mendukung GPS. Centang mode uji coba di bawah.";
    return;
  }

  if (subEl) subEl.textContent = "Mendeteksi posisi Anda...";

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const jarak = hitungJarakMeter(pos.coords.latitude, pos.coords.longitude, VENUE_LAT, VENUE_LNG);
      lokasiValid = jarak <= MAX_JARAK_METER;
      const jarakBulat = Math.round(jarak);

      if (lokasiValid) {
        if (titleEl) titleEl.textContent = "Lokasi Terverifikasi di Area Venue ✓";
        if (subEl) subEl.textContent = `Jarak Anda sekitar ${jarakBulat} m dari Sakha Ballroom.`;
        if (pillLokasi) pillLokasi.textContent = `Lokasi: ${jarakBulat} m (Valid ✓)`;
      } else {
        if (titleEl) titleEl.textContent = "Di Luar Radius Venue";
        if (subEl) subEl.textContent = `Jarak sekitar ${jarakBulat} m. Aktifkan mode uji coba bila ingin menguji fitur.`;
        if (pillLokasi) pillLokasi.textContent = `Lokasi: ${jarakBulat} m`;
      }
      perbaruiAksesHariH();
    },
    () => {
      lokasiValid = false;
      if (subEl) subEl.textContent = "Izin lokasi ditolak/tidak aktif. Centang mode uji coba bila diperlukan.";
      perbaruiAksesHariH();
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function perbaruiAksesHariH() {
  const cocokWaktu = cekWaktuHariH();
  const bypassChecked = Boolean(document.getElementById("bypass-geo")?.checked);
  const track = document.getElementById("swipe-track");
  const bolehAbsen = (cocokWaktu && lokasiValid) || bypassChecked || isPreviewMode;

  if (track) {
    track.classList.toggle("locked", !bolehAbsen && !absenTerbuka);
  }
}

// ================= 2. SLIDE ABSENSI PRESISI (HP & DESKTOP) =================
window.prosesAbsensiHariH = function () {
  const nama = (document.getElementById("absen-nama")?.value || "").trim();
  const statusEl = document.getElementById("absen-status");
  const pillAbsen = document.getElementById("pill-absen");

  if (!nama) {
    if (statusEl) {
      statusEl.textContent = "Silakan isi nama tamu terlebih dahulu sebelum menggeser.";
      statusEl.style.color = "#b91c1c";
    }
    if (typeof window.resetSlideAbsensi === "function") {
      window.resetSlideAbsensi();
    }
    return;
  }

  absenTerbuka = true;
  putarMusikHariH();

  if (pillAbsen) pillAbsen.textContent = `Status: Hadir (${nama}) ✓`;
  if (statusEl) {
    statusEl.textContent = `Absensi ${nama} berhasil! Musik latar, Live Wedding Moment & Kuis Doorprize telah dibuka.`;
    statusEl.style.color = "#0a4d39";
  }

  if (inputMediaPengirim && !inputMediaPengirim.value) {
    inputMediaPengirim.value = nama;
  }

  const lockedWrap = document.getElementById("locked-media-section");
  const lockBanner = document.getElementById("media-lock-banner");
  const dpLocked = document.getElementById("doorprize-locked");
  const dpUnlocked = document.getElementById("doorprize-unlocked");

  if (lockedWrap) lockedWrap.classList.remove("is-locked");
  if (lockBanner) lockBanner.classList.add("hidden");
  if (dpLocked) dpLocked.classList.add("hidden");
  if (dpUnlocked) dpUnlocked.classList.remove("hidden");

  muatSoalKuis();

  if (!APPS_SCRIPT_URL.includes("GANTI_DENGAN")) {
    fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "absensi_hari_h",
        nama: nama,
        waktu: new Date().toISOString()
      })
    }).catch(() => {});
  }
};

(function initSlideAbsensiPresisi() {
  const track = document.querySelector(".swipe-track");
  const thumb = document.querySelector(".swipe-thumb");
  const fill = document.querySelector(".swipe-fill");
  const label = document.querySelector(".swipe-label");
  if (!track || !thumb) return;

  let isDragging = false;
  let startX = 0;
  let currentX = 0;
  let maxGeser = 0;
  let sudahSelesai = false;

  function hitungBatasGeser() {
    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    const style = window.getComputedStyle(track);
    const padLeft = parseFloat(style.paddingLeft) || 5;
    const padRight = parseFloat(style.paddingRight) || 5;
    const lebarThumb = thumbRect.width || thumb.offsetWidth || 42;
    maxGeser = Math.max(0, trackRect.width - lebarThumb - padLeft - padRight);
  }

  function terapkanPosisi(jarakPx, animasi = false) {
    const clamped = Math.max(0, Math.min(jarakPx, maxGeser));
    currentX = clamped;

    thumb.style.transition = animasi ? "transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)" : "none";
    thumb.style.transform = `translate3d(${clamped}px, -50%, 0)`;

    if (fill) {
      const thumbCenterOffset = (thumb.offsetWidth || 42) / 2;
      fill.style.transition = animasi ? "width 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)" : "none";
      fill.style.width = `${clamped + thumbCenterOffset + 4}px`;
    }

    if (label && maxGeser > 0) {
      const rasio = clamped / maxGeser;
      label.style.opacity = String(Math.max(0.15, 1 - rasio * 0.85));
    }
  }

  function resetSlide() {
    if (sudahSelesai) return;
    thumb.classList.remove("is-dragging");
    terapkanPosisi(0, true);
  }

  function selesaikanSlide() {
    sudahSelesai = true;
    thumb.classList.remove("is-dragging");
    terapkanPosisi(maxGeser, true);
    if (label) {
      label.textContent = "Absensi Tercatat ✓";
      label.style.opacity = "1";
    }
    track.classList.add("locked");

    if (typeof window.prosesAbsensiHariH === "function") {
      window.prosesAbsensiHariH();
    }
  }

  function mulaiGeser(clientX) {
    if (sudahSelesai || track.classList.contains("locked")) return;
    hitungBatasGeser();
    if (maxGeser <= 0) return;

    isDragging = true;
    startX = clientX - currentX;
    thumb.classList.add("is-dragging");
  }

  function bergerakGeser(clientX) {
    if (!isDragging || sudahSelesai) return;
    terapkanPosisi(clientX - startX, false);
  }

  function lepasGeser() {
    if (!isDragging || sudahSelesai) return;
    isDragging = false;
    thumb.classList.remove("is-dragging");

    if (maxGeser > 0 && currentX >= maxGeser * 0.72) {
      selesaikanSlide();
    } else {
      resetSlide();
    }
  }

  thumb.addEventListener("pointerdown", (e) => {
    if (track.classList.contains("locked")) return;
    e.preventDefault();
    if (thumb.setPointerCapture) {
      try { thumb.setPointerCapture(e.pointerId); } catch (_) {}
    }
    mulaiGeser(e.clientX);
  });

  thumb.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    e.preventDefault();
    bergerakGeser(e.clientX);
  });

  thumb.addEventListener("pointerup", lepasGeser);
  thumb.addEventListener("pointercancel", resetSlide);

  thumb.addEventListener("touchstart", (e) => {
    if (track.classList.contains("locked")) return;
    if (!e.touches || !e.touches.length) return;
    mulaiGeser(e.touches[0].clientX);
  }, { passive: true });

  thumb.addEventListener("touchmove", (e) => {
    if (!isDragging || !e.touches || !e.touches.length) return;
    e.preventDefault();
    bergerakGeser(e.touches[0].clientX);
  }, { passive: false });

  thumb.addEventListener("touchend", lepasGeser);
  thumb.addEventListener("touchcancel", resetSlide);

  window.addEventListener("resize", () => {
    hitungBatasGeser();
    terapkanPosisi(sudahSelesai ? maxGeser : 0, false);
  });

  window.resetSlideAbsensi = function () {
    sudahSelesai = false;
    track.classList.remove("locked");
    if (label) label.textContent = "Geser ke kanan untuk Absen & Buka Experience";
    hitungBatasGeser();
    terapkanPosisi(0, true);
  };
})();

// ================= 3. LIVE WEDDING MOMENT: FOTO + VOICE NOTE & VIDEO (LANGSUNG PERANGKAT, MAKS. 10 DETIK) =================
function formatErrorPerangkat(err) {
  if (!err) return "Kesalahan tidak diketahui saat membuka kamera/mikrofon.";
  if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
    return "Izin kamera/mikrofon ditolak. Buka pengaturan situs di browser lalu izinkan Kamera & Mikrofon.";
  }
  if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
    return "Kamera atau mikrofon tidak ditemukan pada perangkat ini.";
  }
  if (err.name === "NotReadableError" || err.name === "TrackStartError") {
    return "Kamera atau mikrofon sedang dipakai aplikasi/tab lain. Tutup aplikasi lain lalu coba lagi.";
  }
  return `Gagal mengakses perangkat (${err.name || "Error"}: ${err.message || "cek HTTPS & izin browser"}).`;
}

function cekLingkunganPerangkatAman(statusEl) {
  const aman = window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!aman) {
    if (statusEl) {
      statusEl.textContent = "Akses kamera & mic butuh HTTPS atau localhost. Buka lewat link GitHub Pages (https://).";
      statusEl.style.color = "#b91c1c";
    }
    return false;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (statusEl) {
      statusEl.textContent = "Browser ini tidak mendukung akses kamera & mikrofon langsung.";
      statusEl.style.color = "#b91c1c";
    }
    return false;
  }
  return true;
}

function pilihModeMedia(mode) {
  hentikanRekamMedia(true);
  tutupKameraLangsung();
  bersihkanPilihanMedia();
  modeMedia = mode;

  const tabFotoVoice = document.getElementById("tab-foto-voice");
  const tabVideo = document.getElementById("tab-video");
  const recLabel = document.getElementById("recorder-label");
  const timerEl = document.getElementById("recorder-timer");
  const liveVid = document.getElementById("live-video-preview");
  const btnBukaKamera = document.getElementById("btn-buka-kamera");
  const btnJepretFoto = document.getElementById("btn-jepret-foto");
  const btnMulaiRekam = document.getElementById("btn-mulai-rekam");
  const btnStopRekam = document.getElementById("btn-stop-rekam");
  const btnTutupKamera = document.getElementById("btn-tutup-kamera");
  const rekamHint = document.getElementById("rekam-hint");

  tabFotoVoice?.classList.toggle("active", mode === "foto_voice");
  tabVideo?.classList.toggle("active", mode === "video");

  if (timerEl) timerEl.textContent = `00 / ${BATAS_DETIK_MEDIA} dtk`;
  btnStopRekam?.classList.add("hidden");

  if (mode === "foto_voice") {
    if (recLabel) recLabel.textContent = "Kamera Foto & Rekam Voice Note";
    liveVid?.classList.remove("hidden");
    btnBukaKamera?.classList.remove("hidden");
    btnJepretFoto?.classList.add("hidden");
    if (btnMulaiRekam) {
      btnMulaiRekam.textContent = "Mulai Rekam Voice";
      btnMulaiRekam.classList.remove("hidden");
    }
    btnTutupKamera?.classList.add("hidden");
    if (rekamHint) {
      rekamHint.innerHTML = `Ambil foto lewat kamera lalu rekam voice note langsung di perangkat (otomatis berhenti di <strong>${BATAS_DETIK_MEDIA} detik</strong>).`;
    }
  } else {
    if (recLabel) recLabel.textContent = "Kamera Video Langsung (Maks. 10 Detik)";
    liveVid?.classList.remove("hidden");
    btnBukaKamera?.classList.add("hidden");
    btnJepretFoto?.classList.add("hidden");
    if (btnMulaiRekam) {
      btnMulaiRekam.textContent = "Mulai Rekam Video";
      btnMulaiRekam.classList.remove("hidden");
    }
    btnTutupKamera?.classList.add("hidden");
    if (rekamHint) {
      rekamHint.innerHTML = `Klik <strong>Mulai Rekam Video</strong> untuk merekam langsung dari kamera + mic perangkat (otomatis berhenti di <strong>${BATAS_DETIK_MEDIA} detik</strong>).`;
    }
  }
}

function bersihkanPilihanMedia() {
  fotoBlobSiapKirim = null;
  fotoMimeSiapKirim = "";
  fotoNamaFileSiapKirim = "";

  voiceBlobSiapKirim = null;
  voiceMimeSiapKirim = "";
  voiceNamaFileSiapKirim = "";

  videoBlobSiapKirim = null;
  videoMimeSiapKirim = "";
  videoNamaFileSiapKirim = "";

  const wrap = document.getElementById("media-preview-wrap");
  const pFoto = document.getElementById("preview-foto");
  const pAudio = document.getElementById("preview-audio");
  const pVideo = document.getElementById("preview-video");
  const durInfo = document.getElementById("media-durasi-info");

  if (wrap) wrap.classList.add("hidden");
  if (pFoto) {
    pFoto.src = "";
    pFoto.classList.add("hidden");
  }
  if (pAudio) {
    pAudio.pause();
    pAudio.src = "";
    pAudio.classList.add("hidden");
  }
  if (pVideo) {
    pVideo.pause();
    pVideo.src = "";
    pVideo.classList.add("hidden");
  }
  if (durInfo) durInfo.textContent = "";
}

function perbaruiPreviewKombinasi() {
  const wrap = document.getElementById("media-preview-wrap");
  const pFoto = document.getElementById("preview-foto");
  const pAudio = document.getElementById("preview-audio");
  const pVideo = document.getElementById("preview-video");
  const durInfo = document.getElementById("media-durasi-info");
  if (!wrap) return;

  if (modeMedia === "foto_voice") {
    pVideo?.classList.add("hidden");

    const adaFoto = Boolean(fotoBlobSiapKirim);
    const adaVoice = Boolean(voiceBlobSiapKirim);

    if (!adaFoto && !adaVoice) {
      wrap.classList.add("hidden");
      return;
    }

    wrap.classList.remove("hidden");

    if (adaFoto && pFoto) {
      pFoto.classList.remove("hidden");
      pFoto.src = URL.createObjectURL(fotoBlobSiapKirim);
    }
    if (adaVoice && pAudio) {
      pAudio.classList.remove("hidden");
      pAudio.src = URL.createObjectURL(voiceBlobSiapKirim);
    }

    if (durInfo) {
      if (adaFoto && adaVoice) {
        durInfo.textContent = "Foto & Voice Note siap dikirim bersamaan ke Google Drive.";
      } else if (adaFoto) {
        durInfo.textContent = "Foto siap. Lanjutkan rekam Voice Note (maks. 10 detik) sebelum kirim.";
      } else {
        durInfo.textContent = "Voice Note siap. Lanjutkan ambil Foto lewat kamera sebelum kirim.";
      }
    }
  } else {
    pFoto?.classList.add("hidden");
    pAudio?.classList.add("hidden");

    if (!videoBlobSiapKirim) {
      wrap.classList.add("hidden");
      return;
    }

    wrap.classList.remove("hidden");
    if (pVideo) {
      pVideo.classList.remove("hidden");
      pVideo.src = URL.createObjectURL(videoBlobSiapKirim);
    }
    if (durInfo) {
      const dtk = detikBerjalan > 0 ? Math.min(BATAS_DETIK_MEDIA, detikBerjalan) : BATAS_DETIK_MEDIA;
      durInfo.textContent = `Video siap dikirim • Durasi: ${dtk} detik (Maks. ${BATAS_DETIK_MEDIA} detik)`;
    }
  }
}

async function bukaKameraLangsung() {
  if (!absenTerbuka && !isPreviewMode) return;
  const statusEl = document.getElementById("media-status");
  if (statusEl) statusEl.textContent = "";
  if (!cekLingkunganPerangkatAman(statusEl)) return;

  try {
    tutupKameraLangsung();
    liveStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    const liveVid = document.getElementById("live-video-preview");
    if (liveVid) {
      liveVid.srcObject = liveStream;
      liveVid.classList.remove("hidden");
      await liveVid.play().catch(() => {});
    }

    document.getElementById("btn-buka-kamera")?.classList.add("hidden");
    document.getElementById("btn-jepret-foto")?.classList.remove("hidden");
    document.getElementById("btn-tutup-kamera")?.classList.remove("hidden");
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = formatErrorPerangkat(err);
      statusEl.style.color = "#b91c1c";
    }
  }
}

function jepretFotoKamera() {
  const liveVid = document.getElementById("live-video-preview");
  const canvas = document.getElementById("photo-capture-canvas");
  if (!liveVid || !canvas || !liveStream) return;

  const w = liveVid.videoWidth || 720;
  const h = liveVid.videoHeight || 960;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(liveVid, 0, 0, w, h);

  canvas.toBlob((blob) => {
    if (!blob) return;
    fotoBlobSiapKirim = blob;
    fotoMimeSiapKirim = "image/jpeg";
    fotoNamaFileSiapKirim = "foto_momen.jpg";
    tutupKameraLangsung();
    perbaruiPreviewKombinasi();
  }, "image/jpeg", 0.9);
}

function tutupKameraLangsung() {
  if (liveStream) {
    liveStream.getTracks().forEach((t) => t.stop());
    liveStream = null;
  }
  const liveVid = document.getElementById("live-video-preview");
  if (liveVid) {
    liveVid.srcObject = null;
  }
  if (modeMedia === "foto_voice") {
    document.getElementById("btn-buka-kamera")?.classList.remove("hidden");
    document.getElementById("btn-jepret-foto")?.classList.add("hidden");
    document.getElementById("btn-tutup-kamera")?.classList.add("hidden");
  }
}

async function mulaiRekamMedia() {
  if (!absenTerbuka && !isPreviewMode) return;
  const statusEl = document.getElementById("media-status");
  if (statusEl) statusEl.textContent = "";
  if (!cekLingkunganPerangkatAman(statusEl)) return;

  if (!window.MediaRecorder) {
    if (statusEl) {
      statusEl.textContent = "Perekaman langsung tidak didukung di browser ini.";
      statusEl.style.color = "#b91c1c";
    }
    return;
  }

  hentikanRekamMedia(true);
  tutupKameraLangsung();

  chunksRekaman = [];
  detikBerjalan = 0;

  try {
    const isVideo = modeMedia === "video";
    const constraints = isVideo
      ? { video: { facingMode: "user" }, audio: true }
      : { audio: true };

    liveStream = await navigator.mediaDevices.getUserMedia(constraints);

    if (isVideo) {
      const liveVid = document.getElementById("live-video-preview");
      if (liveVid) {
        liveVid.srcObject = liveStream;
        liveVid.classList.remove("hidden");
        await liveVid.play().catch(() => {});
      }
    }

    mediaRecorder = new MediaRecorder(liveStream);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRekaman.push(e.data);
    };

    mediaRecorder.onstop = () => {
      clearInterval(timerInterval);
      const timerEl = document.getElementById("recorder-timer");
      timerEl?.classList.remove("recording");

      const mime = mediaRecorder.mimeType || (isVideo ? "video/webm" : "audio/webm");
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRekaman, { type: mime });

      if (isVideo) {
        videoBlobSiapKirim = blob;
        videoMimeSiapKirim = mime;
        videoNamaFileSiapKirim = `video_ucapan_10s.${ext}`;
      } else {
        voiceBlobSiapKirim = blob;
        voiceMimeSiapKirim = mime;
        voiceNamaFileSiapKirim = `voice_note_10s.${ext}`;
      }

      if (liveStream) {
        liveStream.getTracks().forEach((t) => t.stop());
        liveStream = null;
      }

      perbaruiPreviewKombinasi();
      document.getElementById("btn-mulai-rekam")?.classList.remove("hidden");
      document.getElementById("btn-stop-rekam")?.classList.add("hidden");
    };

    mediaRecorder.start(250);
    document.getElementById("btn-mulai-rekam")?.classList.add("hidden");
    document.getElementById("btn-stop-rekam")?.classList.remove("hidden");

    const timerEl = document.getElementById("recorder-timer");
    if (timerEl) {
      timerEl.classList.add("recording");
      timerEl.textContent = `00 / ${BATAS_DETIK_MEDIA} dtk`;
    }

    timerInterval = setInterval(() => {
      detikBerjalan += 1;
      const padded = String(detikBerjalan).padStart(2, "0");
      if (timerEl) timerEl.textContent = `${padded} / ${BATAS_DETIK_MEDIA} dtk`;

      if (detikBerjalan >= BATAS_DETIK_MEDIA) {
        hentikanRekamMedia(false);
      }
    }, 1000);
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = formatErrorPerangkat(err);
      statusEl.style.color = "#b91c1c";
    }
  }
}

function hentikanRekamMedia(batalkan = false) {
  clearInterval(timerInterval);
  if (batalkan && mediaRecorder) {
    mediaRecorder.onstop = null;
  }
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    try { mediaRecorder.stop(); } catch (_) {}
  }
  if (liveStream) {
    liveStream.getTracks().forEach((t) => t.stop());
    liveStream = null;
  }
  document.getElementById("btn-mulai-rekam")?.classList.remove("hidden");
  document.getElementById("btn-stop-rekam")?.classList.add("hidden");
  document.getElementById("recorder-timer")?.classList.remove("recording");
}

function blobKeBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function kirimMediaDrive(e) {
  e.preventDefault();
  if (!absenTerbuka && !isPreviewMode) return;

  const btn = document.getElementById("btn-kirim-media");
  const statusEl = document.getElementById("media-status");
  const pengirim = (document.getElementById("media-pengirim")?.value || "").trim();
  const ucapan = (document.getElementById("media-ucapan")?.value || "").trim();

  if (modeMedia === "foto_voice") {
    if (!fotoBlobSiapKirim || !voiceBlobSiapKirim) {
      if (statusEl) {
        statusEl.textContent = "Harap ambil Foto lewat kamera DAN rekam Voice Note (maks. 10 detik) terlebih dahulu.";
        statusEl.style.color = "#b91c1c";
      }
      return;
    }
  } else if (!videoBlobSiapKirim) {
    if (statusEl) {
      statusEl.textContent = "Harap rekam Video (maks. 10 detik) langsung dari kamera terlebih dahulu.";
      statusEl.style.color = "#b91c1c";
    }
    return;
  }

  if (APPS_SCRIPT_URL.includes("GANTI_DENGAN")) {
    if (statusEl) {
      statusEl.textContent = "Preview media perangkat siap! Isi APPS_SCRIPT_URL agar tersimpan ke Google Drive.";
      statusEl.style.color = "#a87e16";
    }
    return;
  }

  btn.disabled = true;
  btn.textContent = "Mengunggah ke Google Drive...";
  if (statusEl) statusEl.textContent = "";

  try {
    let bodyPayload = {
      action: "upload_media_10s",
      jenis: modeMedia,
      nama: pengirim,
      ucapan: ucapan
    };

    if (modeMedia === "foto_voice") {
      bodyPayload.fotoFileName = fotoNamaFileSiapKirim;
      bodyPayload.fotoMimeType = fotoMimeSiapKirim;
      bodyPayload.fotoBase64 = await blobKeBase64(fotoBlobSiapKirim);

      bodyPayload.voiceFileName = voiceNamaFileSiapKirim;
      bodyPayload.voiceMimeType = voiceMimeSiapKirim;
      bodyPayload.voiceBase64 = await blobKeBase64(voiceBlobSiapKirim);
    } else {
      bodyPayload.fileName = videoNamaFileSiapKirim;
      bodyPayload.mimeType = videoMimeSiapKirim;
      bodyPayload.base64 = await blobKeBase64(videoBlobSiapKirim);
    }

    const res = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(bodyPayload)
    });
    const data = await res.json();

    btn.disabled = false;
    btn.textContent = "Kirim ke Google Drive";

    if (data.status === "success") {
      if (statusEl) {
        statusEl.textContent = "Berhasil! Momenmu sudah tersimpan di Google Drive mempelai.";
        statusEl.style.color = "#0a4d39";
      }
      document.getElementById("media-ucapan").value = "";
      bersihkanPilihanMedia();
    } else {
      throw new Error(data.message || "Gagal mengunggah");
    }
  } catch (_) {
    btn.disabled = false;
    btn.textContent = "Kirim ke Google Drive";
    if (statusEl) {
      statusEl.textContent = "Gagal mengunggah ke Google Drive. Periksa URL Web App & izin Drive.";
      statusEl.style.color = "#b91c1c";
    }
  }
}

// ================= 4. KUIS DOORPRIZE =================
const soalKuis = [
  {
    q: "Tanggal berapa akad nikah & resepsi Gissa & Rizki diselenggarakan?",
    opts: ["Minggu, 17 Januari 2027", "Sabtu, 16 Januari 2027", "Minggu, 24 Januari 2027"],
    ans: 0
  },
  {
    q: "Di mana lokasi acara pernikahan Gissa & Rizki berlangsung?",
    opts: ["Sakha Ballroom LRT City Royal Sentul", "Balai Kartini Jakarta", "Gedung Sate Bandung"],
    ans: 0
  }
];

let idxSoal = 0;
let skorKuis = 0;
let jawabanTerpilih = null;

function muatSoalKuis() {
  const s = soalKuis[idxSoal];
  if (!s) return;
  document.getElementById("quiz-progress").textContent = `Soal ${idxSoal + 1} / ${soalKuis.length}`;
  document.getElementById("quiz-score").textContent = `Skor: ${skorKuis}`;
  document.getElementById("quiz-question").textContent = s.q;
  document.getElementById("quiz-result").textContent = "";

  const optsWrap = document.getElementById("quiz-options");
  optsWrap.innerHTML = "";
  jawabanTerpilih = null;

  s.opts.forEach((opt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "quiz-opt-btn";
    b.textContent = opt;
    b.onclick = () => {
      jawabanTerpilih = i;
      optsWrap.querySelectorAll(".quiz-opt-btn").forEach((el) => el.classList.remove("selected"));
      b.classList.add("selected");
    };
    optsWrap.appendChild(b);
  });
}

function lanjutKuis() {
  const resEl = document.getElementById("quiz-result");
  if (jawabanTerpilih === null) {
    resEl.textContent = "Pilih salah satu jawaban terlebih dahulu.";
    return;
  }
  if (jawabanTerpilih === soalKuis[idxSoal].ans) {
    skorKuis += 50;
  }
  idxSoal += 1;
  if (idxSoal < soalKuis.length) {
    muatSoalKuis();
  } else {
    document.getElementById("quiz-options").innerHTML = "";
    document.getElementById("btn-next-quiz").classList.add("hidden");
    resEl.textContent = `Kuis selesai! Skor akhir kamu: ${skorKuis}. Tunjukkan layar ini ke panitia doorprize.`;
  }
}

cekWaktuHariH();
perbaruiAksesHariH();