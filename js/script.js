/* ============================================================
   DIGITAL INVITATION – Arcie A. Angeles
   Vanilla JavaScript (no frameworks)
   ============================================================ */

/* ------------------------------------------------------------
   CONFIGURATION – edit these values as needed
   ------------------------------------------------------------ */
const CONFIG = {
  // Event date & time.
  // IMPORTANT: include the timezone offset or use 'Z' for UTC.
  // Format: 'YYYY-MM-DDTHH:mm:ss+08:00'  (Philippines = UTC+8)
  // Example: '2025-12-20T10:00:00+08:00'
  eventDate: '2027-01-02T10:00:00+08:00', // <-- SET YOUR REAL DATE HERE

  // Google Maps destination (search query or place name).
  // Leave as empty string '' to disable the maps button.
  mapsDestination: 'STA. Maria Purok 1',

  // Share text shown in the Web Share API dialog
  shareTitle: 'You are invited!',
  shareText: 'Arcie A. Angeles – Join us for a special celebration.',
};

/* ------------------------------------------------------------
   DOM REFERENCES
   ------------------------------------------------------------ */
const envelopeSection   = document.getElementById('envelopeSection');
const envelopeContainer = document.getElementById('envelopeContainer');
const openInvitationBtn = document.getElementById('openInvitationBtn');
const mainInvitation    = document.getElementById('mainInvitation');

const daysEl    = document.getElementById('days');
const hoursEl   = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');

const mapsButton  = document.getElementById('mapsButton');
const shareButton = document.getElementById('shareButton');
const copyMessage = document.getElementById('copyMessage');

const musicToggle = document.getElementById('musicToggle');
const bgMusic     = document.getElementById('bgMusic');

/* ------------------------------------------------------------
   ENVELOPE INTERACTION
   ------------------------------------------------------------ */

/**
 * Opens the envelope and transitions to the main invitation.
 */
function openEnvelope() {
  // Prevent double-triggering
  if (envelopeContainer.classList.contains('open')) return;

  // 1. Trigger the flap + card slide animation
  envelopeContainer.classList.add('open');

  // 2. After the animation completes, fade out envelope section
  //    and show the main invitation.
  const OPEN_ANIMATION_MS = 900; // matches CSS transition (0.8s) + buffer
  setTimeout(() => {
    envelopeSection.classList.add('d-none');
    mainInvitation.classList.remove('d-none');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Ensure countdown and maps are ready once visible
    initCountdown();
    initMapsButton();
  }, OPEN_ANIMATION_MS);
}

// Click on the envelope
envelopeContainer.addEventListener('click', openEnvelope);

// Keyboard accessibility (Enter / Space) on the envelope
envelopeContainer.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openEnvelope();
  }
});

// The "Open Invitation" button does the same
openInvitationBtn.addEventListener('click', openEnvelope);

/* ------------------------------------------------------------
   COUNTDOWN TIMER
   ------------------------------------------------------------ */

let countdownInterval = null;

/**
 * Formats a number to always have two digits (e.g. 5 -> "05").
 */
function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Parses CONFIG.eventDate into a timestamp (ms).
 * Returns NaN if invalid or empty.
 */
function getEventTimestamp() {
  if (!CONFIG.eventDate) return NaN;
  const ts = new Date(CONFIG.eventDate).getTime();
  return isNaN(ts) ? NaN : ts;
}

/**
 * Calculates remaining time between now and the event.
 * Returns null if the date is invalid.
 */
function getRemainingTime() {
  const target = getEventTimestamp();
  if (isNaN(target)) return null;

  const diff = target - Date.now();

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days    = Math.floor(totalSeconds / 86400);
  const hours   = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, expired: false };
}

/**
 * Sets the four countdown cells to a given text value.
 */
function setCountdownText(d, h, m, s) {
  daysEl.textContent    = d;
  hoursEl.textContent   = h;
  minutesEl.textContent = m;
  secondsEl.textContent = s;
}

/**
 * Updates the countdown DOM elements.
 * Returns true if the countdown is still running, false if it
 * has expired or is invalid (so the caller can stop the interval).
 */
function updateCountdownDisplay() {
  const remaining = getRemainingTime();

  // Invalid or missing date → show dashes
  if (!remaining) {
    setCountdownText('—', '—', '—', '—');
    return false;
  }

  // Event has passed → show zeros
  if (remaining.expired) {
    setCountdownText('00', '00', '00', '00');
    return false;
  }

  setCountdownText(
    pad2(remaining.days),
    pad2(remaining.hours),
    pad2(remaining.minutes),
    pad2(remaining.seconds)
  );
  return true;
}

/**
 * Starts the countdown. Clears any existing interval first.
 * Stops automatically when the event passes.
 */
function initCountdown() {
  // Clear any previous interval
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Draw immediately
  const stillRunning = updateCountdownDisplay();

  // Only start the interval if the date is valid and not expired
  if (stillRunning && !isNaN(getEventTimestamp())) {
    countdownInterval = setInterval(() => {
      const running = updateCountdownDisplay();
      if (!running) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
    }, 1000);
  }
}

/**
 * Resync the countdown when the tab becomes visible again
 * (mobile browsers throttle timers in background tabs).
 */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    updateCountdownDisplay();
  }
});

/* ------------------------------------------------------------
   GOOGLE MAPS BUTTON
   ------------------------------------------------------------ */

/**
 * Sets the Google Maps link based on CONFIG.mapsDestination.
 * If empty, hides the button and shows a note.
 */
function initMapsButton() {
  if (!CONFIG.mapsDestination) {
    mapsButton.classList.add('d-none');
    return;
  }

  const query = encodeURIComponent(CONFIG.mapsDestination);
  mapsButton.href = `https://maps.app.goo.gl/AiZMYJVMVM1fAqf9A?api=1&query=${query}`;
  mapsButton.classList.remove('d-none');
}

/* ------------------------------------------------------------
   SHARE INVITATION
   ------------------------------------------------------------ */

/**
 * Copies text to the clipboard using the Clipboard API with a
 * fallback for older browsers.
 */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    // Fallback: temporary textarea
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    let success = false;
    try {
      success = document.execCommand('copy');
    } catch (err) {
      success = false;
    }
    document.body.removeChild(textarea);
    return success;
  } catch (err) {
    return false;
  }
}

/**
 * Shows a temporary "Link copied!" message.
 */
function showCopyMessage() {
  copyMessage.classList.remove('d-none');
  setTimeout(() => {
    copyMessage.classList.add('d-none');
  }, 2500);
}

/**
 * Handles the Share Invitation button.
 * Uses Web Share API when available; otherwise copies the link.
 */
async function handleShare() {
  const shareUrl  = window.location.href;
  const shareData = {
    title: CONFIG.shareTitle,
    text: CONFIG.shareText,
    url: shareUrl,
  };

  // Prefer the native Web Share API (mobile browsers)
  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return; // success, no fallback needed
    } catch (err) {
      // User cancelled or share failed – fall through to copy
      if (err && err.name === 'AbortError') return;
    }
  }

  // Fallback: copy the link
  const copied = await copyToClipboard(shareUrl);
  if (copied) {
    showCopyMessage();
  } else {
    // Last-resort: prompt the user
    window.prompt('Copy this link to share the invitation:', shareUrl);
  }
}

shareButton.addEventListener('click', handleShare);

/* ------------------------------------------------------------
   BACKGROUND MUSIC
   ------------------------------------------------------------ */

let musicIsPlaying = false;

/**
 * Toggles play/pause of the background music and updates the icon.
 */
async function toggleMusic() {
  try {
    if (!musicIsPlaying) {
      await bgMusic.play();
      musicIsPlaying = true;
      musicToggle.classList.add('playing');
      musicToggle.setAttribute('aria-label', 'Pause background music');
      musicToggle.innerHTML = '<i class="bi bi-pause-fill"></i>';
    } else {
      bgMusic.pause();
      musicIsPlaying = false;
      musicToggle.classList.remove('playing');
      musicToggle.setAttribute('aria-label', 'Play background music');
      musicToggle.innerHTML = '<i class="bi bi-music-note-beamed"></i>';
    }
  } catch (err) {
    // Autoplay blocked or file missing – fail silently
    console.warn('Music playback failed:', err);
  }
}

musicToggle.addEventListener('click', toggleMusic);

/* Reset icon if audio ends (loop is set, but just in case) */
bgMusic.addEventListener('ended', () => {
  musicIsPlaying = false;
  musicToggle.classList.remove('playing');
  musicToggle.innerHTML = '<i class="bi bi-music-note-beamed"></i>';
});

/* ------------------------------------------------------------
   IMAGE SLIDESHOW
   ------------------------------------------------------------ */
function initSlideshow() {
  const track     = document.getElementById('slideshowTrack');
  const slideshow = document.getElementById('invitationSlideshow');
  const dotsWrap  = document.getElementById('slideshowDots');

  if (!track || !slideshow) return;

  const slides = Array.from(track.querySelectorAll('.slideshow-slide'));
  if (slides.length === 0) return;

  let index = 0;

  // Build dots
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'slideshow-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    });
  }

  function update() {
    track.style.transform = `translateX(-${index * 100}%)`;
    if (dotsWrap) {
      dotsWrap.querySelectorAll('.slideshow-dot').forEach((d, i) => {
        d.classList.toggle('active', i === index);
      });
    }
  }

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    update();
  }

  function next() { goTo(index + 1); }
  function prev() { goTo(index - 1); }

  // Keyboard support
  slideshow.setAttribute('tabindex', '0');
  slideshow.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft')  prev();
  });

  // Touch swipe
  let startX = 0;
  slideshow.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
  }, { passive: true });

  slideshow.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      dx < 0 ? next() : prev();
    }
  }, { passive: true });

  update();
}

/* ------------------------------------------------------------
   INITIALISATION
   ------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  // Show the countdown right away, even before opening
  initCountdown();

  // Initialize the slideshow (works even while main section is hidden)
  initSlideshow();
});