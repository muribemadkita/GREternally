// ================= KONFIGURASI =================
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx1azPSJxp-WpfTnwin5GpN1xiHUduQFS-M4s99nyt89pkWpZ57KOq8SVNg1XJbVmF9/exec";

// ================= 1. NAMA TAMU (?to=Nama+Tamu) =================
const urlParams = new URLSearchParams(window.location.search);
const namaTamuURL = urlParams.get("to");

const elNamaTamu = document.getElementById("nama-tamu");
const inputRsvpNama = document.getElementById("rsvp-nama");

if (namaTamuURL) {
  if (elNamaTamu) elNamaTamu.textContent = namaTamuURL;
  if (inputRsvpNama && !inputRsvpNama.value) inputRsvpNama.value = namaTamuURL;

  document.querySelectorAll("a[href^='hari-h.html']").forEach((a) => {
    const href = a.getAttribute("href");
    const sep = href.includes("?") ? "&" : "?";
    a.setAttribute("href", `${href}${sep}to=${encodeURIComponent(namaTamuURL)}`);
  });
}

// ================= 2. MUSIK LATAR & BUKA UNDANGAN =================
const bgMusic = document.getElementById("bg-music");
const musicBtn = document.getElementById("music-toggle");
let musikNyala = false;

function sinkronMusik() {
  if (!musicBtn) return;
  musicBtn.textContent = musikNyala ? "♪ On" : "♪ Off";
}

function putarMusik() {
  if (!bgMusic) return;
  bgMusic.play()
    .then(() => {
      musikNyala = true;
      sinkronMusik();
    })
    .catch(() => {
      musikNyala = false;
      sinkronMusik();
    });
}

function toggleMusik() {
  if (!bgMusic) return;
  if (bgMusic.paused) {
    putarMusik();
  } else {
    bgMusic.pause();
    musikNyala = false;
    sinkronMusik();
  }
}

function bukaUndangan() {
  const cover = document.getElementById("cover-section");
  const main = document.getElementById("main-experience");

  if (main) {
    main.classList.remove("hidden");
  }

  if (cover) {
    cover.classList.add("cover-leaving");
    setTimeout(() => {
      cover.classList.add("hidden");
      cover.classList.remove("cover-leaving");
      window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        aktifkanScrollReveal();
        siapkanAnimasiBertingkat();
      } catch (err) {}
    }, 1050);
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      aktifkanScrollReveal();
      siapkanAnimasiBertingkat();
    } catch (err) {}
  }

  try {
    putarMusik();
  } catch (err) {}

  try {
    muatUcapanTerbaru();
  } catch (err) {}
}

function tandaiSelesaiMasuk(sec) {
  setTimeout(() => {
    sec.querySelectorAll(".profile-card, .royal-card, .story-card").forEach((el) => {
      el.classList.add("is-settled");
    });
  }, 2200);
}

// ================= SCROLL REVEAL SAAT SAMPAI DI LAYAR =================
function aktifkanScrollReveal() {
  const sections = document.querySelectorAll("#main-experience .section-block");
  if (!sections.length) return;

  sections.forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    const sedangDiLayar = rect.top < window.innerHeight * 0.52 && rect.bottom > 150;
    if (sedangDiLayar) {
      sec.classList.add("is-visible");
      tandaiSelesaiMasuk(sec);
    } else {
      sec.classList.remove("is-visible");
    }
  });

  if (!("IntersectionObserver" in window)) {
    sections.forEach((sec) => {
      sec.classList.add("is-visible");
      tandaiSelesaiMasuk(sec);
    });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          tandaiSelesaiMasuk(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.3,
      rootMargin: "0px 0px -18% 0px"
    }
  );

  sections.forEach((sec) => {
    if (!sec.classList.contains("is-visible")) {
      observer.observe(sec);
    }
  });
}

function siapkanAnimasiBertingkat() {
  const tiles = document.querySelectorAll("#sec-gallery .gallery-tile");
  tiles.forEach((tile, idx) => {
    tile.style.setProperty("--stagger-delay", `${idx * 0.08}s`);
  });

  const dockLinks = document.querySelectorAll(".bottom-dock a[href^='#']");
  dockLinks.forEach((link) => {
    if (link.dataset.boundNav) return;
    link.dataset.boundNav = "1";
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href");
      const targetSec = document.querySelector(targetId);
      if (!targetSec) return;

      targetSec.classList.add("is-visible", "nav-highlight");
      tandaiSelesaiMasuk(targetSec);
      setTimeout(() => {
        targetSec.classList.remove("nav-highlight");
      }, 2200);
    });
  });
}

// ================= EFEK KELOPAK BUNGA =================
(function buatKelopakBunga() {
  const layer = document.getElementById("floral-petals-layer");
  if (!layer) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const warnaKelopak = ["#f9dfe6", "#fde7d6", "#fff8eb", "#f3c6d3", "#f4dc86"];
  const jumlahKelopak = window.innerWidth < 600 ? 10 : 18;

  for (let i = 0; i < jumlahKelopak; i += 1) {
    const petal = document.createElement("span");
    petal.className = "petal-item";

    const ukuran = 9 + Math.random() * 8;
    const kiriPersen = Math.random() * 100;
    const durasi = 15 + Math.random() * 10;
    const delay = -(Math.random() * durasi);
    const drift = (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 35);
    const putar = (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 150);
    const warna = warnaKelopak[i % warnaKelopak.length];

    petal.style.width = `${ukuran}px`;
    petal.style.height = `${ukuran * 0.85}px`;
    petal.style.left = `${kiriPersen}%`;
    petal.style.background = warna;
    petal.style.animationDuration = `${durasi}s`;
    petal.style.animationDelay = `${delay}s`;
    petal.style.setProperty("--drift-x", `${drift}px`);
    petal.style.setProperty("--spin-deg", `${putar}deg`);

    layer.appendChild(petal);
  }
})();

// ================= 3. LIGHTBOX GALLERY =================
function bukaLightbox(src, caption = "") {
  const modal = document.getElementById("lightbox-modal");
  const img = document.getElementById("lightbox-img");
  const cap = document.getElementById("lightbox-caption");
  if (!modal || !img) return;
  img.src = src;
  if (cap) cap.textContent = caption;
  modal.classList.remove("hidden");
}

function tutupLightbox(event) {
  const modal = document.getElementById("lightbox-modal");
  if (!modal) return;
  if (!event || event.target === modal || event.target.classList.contains("lightbox-close")) {
    modal.classList.add("hidden");
  }
}

// ================= 4. LOVE STORY SLIDING GALLERY =================
const posisiSlide = {
  awal: 0,
  pasca: 0
};

function geserSlide(bagian, arah) {
  const container = document.getElementById(`slider-${bagian}`);
  const indikator = document.getElementById(`indikator-${bagian}`);
  if (!container) return;

  const slides = container.querySelectorAll(".story-slide");
  if (!slides.length) return;

  posisiSlide[bagian] = (posisiSlide[bagian] + arah + slides.length) % slides.length;
  slides.forEach((slide, idx) => {
    slide.classList.toggle("active", idx === posisiSlide[bagian]);
  });

  if (indikator) {
    indikator.textContent = `${posisiSlide[bagian] + 1} / ${slides.length}`;
  }
}

(function aktifkanSwipeSlideHP() {
  const sliders = [
    { id: "slider-awal", key: "awal" },
    { id: "slider-pasca", key: "pasca" }
  ];

  sliders.forEach(({ id, key }) => {
    const el = document.getElementById(id);
    if (!el) return;

    let startX = 0;
    let startY = 0;

    el.addEventListener("touchstart", (e) => {
      if (!e.touches || !e.touches.length) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    el.addEventListener("touchend", (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const deltaX = e.changedTouches[0].clientX - startX;
      const deltaY = e.changedTouches[0].clientY - startY;

      if (Math.abs(deltaX) > 36 && Math.abs(deltaX) > Math.abs(deltaY)) {
        geserSlide(key, deltaX < 0 ? 1 : -1);
      }
    }, { passive: true });
  });
})();

// ================= 5. RSVP & DAFTAR UCAPAN LIVE =================
function kirimRSVP(e) {
  e.preventDefault();
  const btn = document.getElementById("btn-rsvp");
  const statusEl = document.getElementById("rsvp-status");

  const payload = {
    action: "rsvp",
    nama: document.getElementById("rsvp-nama").value.trim(),
    kehadiran: document.getElementById("rsvp-hadir").value,
    jumlah: document.getElementById("rsvp-jumlah").value,
    ucapan: document.getElementById("rsvp-ucapan").value.trim()
  };

  if (APPS_SCRIPT_URL.includes("GANTI_DENGAN")) {
    renderKartuUcapan(payload.nama, payload.kehadiran, payload.ucapan, true);
    document.getElementById("rsvp-ucapan").value = "";
    statusEl.textContent = "Ucapan tampil di daftar! Isi APPS_SCRIPT_URL agar tersimpan permanen ke Sheets.";
    statusEl.style.color = "#a87e16";
    return;
  }

  btn.disabled = true;
  btn.textContent = "Mengirim...";
  statusEl.textContent = "";

  fetch(APPS_SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify(payload)
  })
    .then((res) => res.json())
    .then((res) => {
      btn.disabled = false;
      btn.textContent = "Kirim RSVP & Ucapan";
      if (res.status === "success") {
        document.getElementById("rsvp-ucapan").value = "";
        statusEl.textContent = "Terima kasih! RSVP dan ucapan Anda sudah tercatat.";
        statusEl.style.color = "#0a4d39";
        muatUcapanTerbaru();
      } else {
        throw new Error(res.message || "Gagal");
      }
    })
    .catch(() => {
      btn.disabled = false;
      btn.textContent = "Kirim RSVP & Ucapan";
      statusEl.textContent = "Gagal mengirim RSVP. Cek URL Web App.";
      statusEl.style.color = "#b91c1c";
    });
}

function renderKartuUcapan(nama, kehadiran, ucapan, prepend = false) {
  const list = document.getElementById("daftar-ucapan");
  if (!list) return;

  const card = document.createElement("article");
  card.className = "ucapan-card";

  const top = document.createElement("div");
  top.className = "ucapan-top";

  const namaSpan = document.createElement("span");
  namaSpan.className = "ucapan-nama";
  namaSpan.textContent = nama;

  const badgeSpan = document.createElement("span");
  badgeSpan.className = "ucapan-status";
  badgeSpan.textContent = kehadiran;

  const isiP = document.createElement("p");
  isiP.className = "ucapan-isi";
  isiP.textContent = ucapan;

  top.appendChild(namaSpan);
  top.appendChild(badgeSpan);
  card.appendChild(top);
  card.appendChild(isiP);

  if (prepend) {
    list.prepend(card);
  } else {
    list.appendChild(card);
  }
}

function muatUcapanTerbaru() {
  if (APPS_SCRIPT_URL.includes("GANTI_DENGAN")) return;
  const list = document.getElementById("daftar-ucapan");
  fetch(`${APPS_SCRIPT_URL}?type=ucapan`)
    .then((res) => res.json())
    .then((res) => {
      if (res.status !== "success" || !Array.isArray(res.data)) return;
      list.innerHTML = "";
      res.data.forEach((item) => {
        renderKartuUcapan(item.nama, item.kehadiran, item.ucapan, false);
      });
    })
    .catch(() => {});
}

setInterval(() => {
  const mainEl = document.getElementById("main-experience");
  if (mainEl && !mainEl.classList.contains("hidden")) {
    muatUcapanTerbaru();
  }
}, 20000);