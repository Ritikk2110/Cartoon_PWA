const loader = document.getElementById("loader");
const app = document.getElementById("app");
const homeScreen = document.getElementById("homeScreen");
const videoScreen = document.getElementById("videoScreen");
const videoFeed = document.getElementById("videoFeed");
const categoryTitle = document.getElementById("categoryTitle");
const backBtn = document.getElementById("backBtn");
const goHomeBtn = document.getElementById("goHomeBtn");
const emptyState = document.getElementById("emptyState");
const clickSound = document.getElementById("clickSound");
const installBtn = document.getElementById("installBtn");
const parentBtn = document.getElementById("parentBtn");

let allVideos = [];
let currentVideos = [];
let currentIndex = 0;
let deferredPrompt = null;
let touchStartY = 0;
let touchEndY = 0;

function playClick() {
  if (!clickSound) return;
  clickSound.currentTime = 0;
  clickSound.play().catch(() => {});
}

async function initApp() {
  try {
    const res = await fetch("videos.json");
    allVideos = await res.json();
  } catch (err) {
    console.error("Failed to load videos:", err);
    allVideos = [];
  }

  setTimeout(() => {
    loader.classList.add("hidden");
    app.classList.remove("hidden");
  }, 1200);
}

function showScreen(screen) {
  homeScreen.classList.remove("active");
  videoScreen.classList.remove("active");
  screen.classList.add("active");
}

function filterVideos(category) {
  if (category === "dog") {
    return allVideos.filter(v => v.category === "dog");
  }
  return allVideos.filter(v => v.category !== "dog");
}

function openCategory(category) {
  playClick();
  currentVideos = filterVideos(category);
  currentIndex = 0;

  categoryTitle.textContent = category === "dog" ? "🐶 Dog Videos" : "🎥 Other Videos";

  if (!currentVideos.length) {
    emptyState.classList.remove("hidden");
    showScreen(videoScreen);
    videoFeed.innerHTML = "";
    return;
  }

  emptyState.classList.add("hidden");
  renderVideos(currentVideos);
  showScreen(videoScreen);
  activateVideo(0);
}

function renderVideos(videos) {
  videoFeed.innerHTML = `
    <div class="hint" id="swipeHint">⬆ Next  ⬇ Previous</div>
  `;

  videos.forEach((video, index) => {
    const card = document.createElement("div");
    card.className = "video-card";
    card.dataset.index = index;

    card.innerHTML = `
      <video
        class="video-el"
        src="${video.src}"
        playsinline
        webkit-playsinline
        preload="metadata"
        muted
        loop
      ></video>

      <div class="video-overlay"></div>

      <div class="video-info">
        <div class="video-title">${video.title}</div>
        <div class="video-desc">${video.description}</div>
      </div>

      <div class="video-actions">
        <button class="action-btn mute-btn" title="Mute/Unmute">🔇</button>
        <button class="action-btn like" title="Like">💖</button>
      </div>
    `;

    videoFeed.appendChild(card);
  });

  bindVideoEvents();
  bindSwipeEvents();

  const hint = document.getElementById("swipeHint");
  setTimeout(() => hint?.classList.add("show"), 500);
  setTimeout(() => hint?.classList.remove("show"), 2500);
}

function bindVideoEvents() {
  const cards = document.querySelectorAll(".video-card");

  cards.forEach(card => {
    const video = card.querySelector(".video-el");
    const muteBtn = card.querySelector(".mute-btn");
    const likeBtn = card.querySelector(".like");

    muteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playClick();
      video.muted = !video.muted;
      muteBtn.textContent = video.muted ? "🔇" : "🔊";
    });

    likeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playClick();
      likeBtn.classList.toggle("active");
      likeBtn.textContent = likeBtn.classList.contains("active") ? "💗" : "💖";
    });

    card.addEventListener("click", () => {
      video.muted = !video.muted;
      muteBtn.textContent = video.muted ? "🔇" : "🔊";
    });
  });
}

function activateVideo(index) {
  const cards = [...document.querySelectorAll(".video-card")];
  if (!cards.length) return;

  if (index < 0 || index >= cards.length) return;
  currentIndex = index;

  cards.forEach((card, i) => {
    const video = card.querySelector("video");
    if (i === index) {
      card.classList.add("active");
      video.play().catch(() => {});
    } else {
      card.classList.remove("active");
      video.pause();
      video.currentTime = 0;
    }
  });
}

function nextVideo() {
  if (currentIndex < currentVideos.length - 1) {
    activateVideo(currentIndex + 1);
  }
}

function prevVideo() {
  if (currentIndex > 0) {
    activateVideo(currentIndex - 1);
  }
}

function bindSwipeEvents() {
  videoFeed.ontouchstart = (e) => {
    touchStartY = e.changedTouches[0].screenY;
  };

  videoFeed.ontouchend = (e) => {
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
  };

  let wheelLock = false;
  videoFeed.onwheel = (e) => {
    if (wheelLock) return;
    wheelLock = true;

    if (e.deltaY > 0) nextVideo();
    else prevVideo();

    setTimeout(() => {
      wheelLock = false;
    }, 400);
  };
}

function handleSwipe() {
  const diff = touchStartY - touchEndY;

  if (Math.abs(diff) < 50) return;

  if (diff > 0) {
    nextVideo();
  } else {
    prevVideo();
  }
}

function goHome() {
  playClick();
  stopAllVideos();
  showScreen(homeScreen);
}

function stopAllVideos() {
  document.querySelectorAll(".video-el").forEach(video => {
    video.pause();
    video.currentTime = 0;
  });
}

document.querySelectorAll(".cta-btn[data-category]").forEach(btn => {
  btn.addEventListener("click", () => {
    const category = btn.dataset.category;
    openCategory(category);
  });
});

backBtn.addEventListener("click", goHome);
goHomeBtn?.addEventListener("click", goHome);

parentBtn.addEventListener("click", () => {
  playClick();
  const pin = prompt("Parent PIN:");
  if (pin === "1234") {
    alert("Parental access granted!");
  } else if (pin !== null) {
    alert("Wrong PIN");
  }
});

/* PWA install */
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.classList.remove("hidden");
});

installBtn.addEventListener("click", async () => {
  playClick();
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.classList.add("hidden");
});

window.addEventListener("appinstalled", () => {
  installBtn.classList.add("hidden");
});

/* Service Worker */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js")
      .then(() => console.log("Service Worker registered"))
      .catch(err => console.error("SW registration failed:", err));
  });
}

initApp();
