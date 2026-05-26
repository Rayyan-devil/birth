import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, doc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD6O5FJEiM8Ni0VYc87GbizxE5Tp7OYUqo",
  authDomain: "birthday-330f7.firebaseapp.com",
  projectId: "birthday-330f7",
  storageBucket: "birthday-330f7.firebasestorage.app",
  messagingSenderId: "992030178442",
  appId: "1:992030178442:web:40070f463416650298c173",
  measurementId: "G-F3XQF0JYZV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const currentFilename = window.location.pathname.split('/').pop() || 'index.html';
const pageModuleType = {
  'birthday.html': 'birthday',
  'soory.html': 'sorry',
  'festival.html': 'festival',
  'achievement.html': 'achievement',
  'anniversary.html': 'anniversary',
  'wedding.html': 'wedding'
}[currentFilename] || 'home';

const state = {
  base64ImageStr: '',
  payload: null,
  activeDocId: null,
  deepLinkId: new URLSearchParams(window.location.search).get('id') || null
};

const dom = {
  get(id) {
    return document.getElementById(id);
  },
  exists(id) {
    return !!document.getElementById(id);
  }
};

function createStyles() {
  if (document.querySelector('style[data-toast-styles]')) return;
  const style = document.createElement('style');
  style.dataset.toastStyles = 'true';
  style.textContent = `
    .app-toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; }
    .app-toast { padding: 14px 24px; border-radius: 12px; color: #fff; font-weight: 600; font-size: 14px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); opacity: 0; transform: translateY(20px); transition: all 0.25s ease; }
    .app-toast-success { background: linear-gradient(135deg,#10b981,#047857); }
    .app-toast-error { background: linear-gradient(135deg,#ef4444,#b91c1c); }
    .app-toast-info { background: linear-gradient(135deg,#2563eb,#1d4ed8); }
    .app-loader-overlay { position: fixed; inset: 0; background: rgba(8, 15, 31, 0.72); display: flex; align-items: center; justify-content: center; z-index: 9998; backdrop-filter: blur(4px); }
    .app-loader-card { background: rgba(15, 23, 42, 0.96); padding: 22px 26px; border-radius: 18px; color: #f8fafc; box-shadow: 0 20px 80px rgba(0,0,0,0.4); text-align: center; max-width: 320px; }
    .app-loader-card p { margin: 0; font-size: 14px; line-height: 1.75; }
  `;
  document.head.appendChild(style);
}

function showNotification(message, type = 'success') {
  createStyles();
  let container = dom.get('app-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-toast-container';
    container.className = 'app-toast-container';
    document.body.appendChild(container);
  }

  const notification = document.createElement('div');
  notification.className = `app-toast app-toast-${type}`;
  notification.textContent = message;
  container.appendChild(notification);

  requestAnimationFrame(() => {
    notification.style.opacity = '1';
    notification.style.transform = 'translateY(0)';
  });

  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(-20px)';
    setTimeout(() => notification.remove(), 260);
  }, 3800);
}

function showLoader(message = 'Loading your greeting…') {
  let overlay = dom.get('app-loader-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'app-loader-overlay';
    overlay.className = 'app-loader-overlay';
    overlay.innerHTML = `<div class="app-loader-card"><p>${message}</p></div>`;
    document.body.appendChild(overlay);
  } else {
    overlay.querySelector('p').textContent = message;
    overlay.style.display = 'flex';
  }
}

function hideLoader() {
  const overlay = dom.get('app-loader-overlay');
  if (overlay) overlay.style.display = 'none';
}

function toggleVisibility(id, visible) {
  const el = dom.get(id);
  if (!el) return;
  if (visible) {
    el.classList.remove('hidden-view', 'hidden-element', 'logic-hidden');
    el.style.display = '';
  } else {
    el.classList.add('hidden-view');
    el.style.display = 'none';
  }
}

function toggleCardScreen(visible) {
  ['display-screen', 'view-screen'].forEach(id => toggleVisibility(id, visible));
}

function setText(id, text) {
  const el = dom.get(id);
  if (el) el.innerText = text;
}

function getInputValue(...ids) {
  for (const id of ids) {
    const el = dom.get(id);
    if (el && el.value.trim() !== '') {
      return el.value.trim();
    }
  }
  return '';
}

function setInputValue(id, value) {
  const el = dom.get(id);
  if (el) el.value = value;
}

function getVisibleElement(...ids) {
  for (const id of ids) {
    const el = dom.get(id);
    if (el) return el;
  }
  return null;
}

function resetPasswordModal() {
  const gateInput = dom.get('gate-password-input');
  if (gateInput) {
    gateInput.value = '';
    gateInput.blur();
  }
}

function getPasswordFromPayload(data) {
  return data?.password?.trim() || data?.pass?.trim() || '';
}

function safeRoute(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

async function initApp() {
  createStyles();
  setupNavToggle();
  setupThemeToggle();
  setupCharCounter();
  setupSearchFilter();
  setupCopyButtons();
  setupImageUpload();
  setupFormSubmitHandlers();
  setupAuthVerification();
  setupQuickLinks();
  setupAiEnhancement();
  setupSorryPageInteractivity();

  if (state.deepLinkId) {
    await processDeepLink(state.deepLinkId);
  }
}

function setupNavToggle() {
  const toggle = dom.get('nav-toggle');
  const nav = document.querySelector('.site-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
  });
}

function setupThemeToggle() {
  const btn = dom.get('theme-toggle');
  if (!btn) return;
  const root = document.documentElement;
  const stored = localStorage.getItem('eg-theme');
  if (stored === 'light') root.classList.add('theme-light');
  btn.setAttribute('aria-pressed', stored === 'light' ? 'true' : 'false');
  btn.addEventListener('click', () => {
    const isLight = root.classList.toggle('theme-light');
    btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    localStorage.setItem('eg-theme', isLight ? 'light' : 'dark');
  });
}

function setupCharCounter() {
  const field = dom.get('input-message') || dom.get('input-msg');
  if (!field) return;
  let counter = dom.get('msg-counter');
  if (!counter) {
    counter = document.createElement('div');
    counter.id = 'msg-counter';
    counter.style.cssText = 'font-size:12px;color:var(--muted);margin-top:8px;text-align:right;';
    field.insertAdjacentElement('afterend', counter);
  }
  const update = () => {
    const remaining = Math.max(0, 500 - field.value.length);
    counter.textContent = `${remaining} characters remaining`;
  };
  field.addEventListener('input', update);
  update();
}

function setupSearchFilter() {
  const searchInput = dom.get('module-search');
  const cards = document.querySelectorAll('.selection-card');
  if (!searchInput || !cards.length) return;
  searchInput.addEventListener('input', (event) => {
    const searchTerm = event.target.value.toLowerCase().trim();
    cards.forEach(card => {
      const title = card.querySelector('.card-title')?.innerText.toLowerCase() || '';
      const desc = card.querySelector('.card-desc')?.innerText.toLowerCase() || '';
      const match = title.includes(searchTerm) || desc.includes(searchTerm);
      card.classList.toggle('card-hidden-filter', !match);
      card.style.opacity = match ? '1' : '0.45';
      card.style.transform = match ? 'scale(1)' : 'scale(0.98)';
    });
  });
}

function setupCopyButtons() {
  const copyUrl = dom.get('copy-url-btn');
  if (copyUrl) {
    copyUrl.addEventListener('click', () => {
      const urlField = getVisibleElement('generated-url-field');
      if (urlField && urlField.value) {
        navigator.clipboard.writeText(urlField.value);
        copyUrl.innerText = '✅ Copied!';
        setTimeout(() => { copyUrl.innerText = '📋 Copy Premium Link'; }, 1800);
        showNotification('Link copied to clipboard!', 'success');
      } else {
        showNotification('No generated link to copy.', 'error');
      }
    });
  }

  const copyGeneric = dom.get('copy-btn');
  if (copyGeneric) {
    copyGeneric.addEventListener('click', () => {
      const outputField = getVisibleElement('output-url');
      if (outputField && outputField.value) {
        outputField.select();
        navigator.clipboard.writeText(outputField.value).then(() => {
          copyGeneric.innerText = '✓ Copied!';
          setTimeout(() => { copyGeneric.innerText = 'Copy'; }, 1800);
          showNotification('Link copied successfully.', 'success');
        }).catch(() => showNotification('Cannot copy the link.', 'error'));
      } else {
        showNotification('No URL available to copy.', 'error');
      }
    });
  }
}

function setupImageUpload() {
  const photoInput = dom.get('input-photo');
  if (photoInput) {
    photoInput.addEventListener('change', (event) => handleImageUpload(event.target));
  }

  const dropZone = dom.get('drop-zone');
  if (!dropZone) return;

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, false);
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    dropZone.addEventListener(eventName, () => {
      dropZone.style.background = 'rgba(168, 85, 247, 0.08)';
      dropZone.style.borderColor = 'rgba(168, 85, 247, 0.6)';
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropZone.addEventListener(eventName, () => {
      dropZone.style.background = '';
      dropZone.style.borderColor = '';
    });
  });

  dropZone.addEventListener('drop', (event) => {
    const files = event.dataTransfer.files;
    const input = dom.get('input-photo');
    if (input && files.length) {
      input.files = files;
      handleImageUpload(input);
    }
  });
}

function setupAiEnhancement() {
  const aiBtn = dom.get('ai-enhance-btn');
  const msgField = dom.get('input-msg') || dom.get('input-message');
  if (!aiBtn || !msgField) return;

  aiBtn.dataset.originalText = aiBtn.innerText;
  aiBtn.addEventListener('click', () => {
    const name = getInputValue('input-name') || 'Friend';
    const occasion = getInputValue('input-extra') || (pageModuleType === 'festival' ? 'Eid Mubarak' : 'Special Day');

    aiBtn.disabled = true;
    aiBtn.innerText = '✨ Generating premium greeting...';

    setTimeout(() => {
      if (pageModuleType === 'festival') {
        msgField.value = `🌙✨ Aapko aur aapki family ko meri taraf se ${occasion} bohat mubarak ho! Allah aapki tamam duayein qubool kare. From: ${name}.`;
      } else if (pageModuleType === 'birthday') {
        msgField.value = `🎉 Happy Birthday ${name}! May your day be filled with love, laughter and special memories.`;
      } else if (pageModuleType === 'sorry') {
        msgField.value = `I am deeply sorry, ${name}. I truly value you and I hope we can move forward together.`;
      } else {
        msgField.value = `Wishing you strength, joy, and success on this wonderful occasion. Stay blessed.`;
      }
      showNotification('Premium greeting crafted successfully.', 'success');
      aiBtn.innerText = aiBtn.dataset.originalText;
      aiBtn.disabled = false;
    }, 700);
  });
}

function setupQuickLinks() {
  const makeBirthday = dom.get('make-own-birthday');
  if (makeBirthday) {
    makeBirthday.addEventListener('click', () => window.location.href = 'index.html');
  }

  const makeAchievement = dom.get('make-own-achievement');
  if (makeAchievement) {
    makeAchievement.addEventListener('click', () => window.location.href = 'index.html');
  }
}

function setupSorryPageInteractivity() {
  const yesBtn = dom.get('yes-btn');
  const noBtn = dom.get('no-btn');

  if (yesBtn) {
    yesBtn.addEventListener('click', () => {
      if (typeof window.daro === 'function') {
        window.daro();
        setTimeout(() => showNotification('💕 Thank you for forgiving me!', 'success'), 500);
      }
    });
  }

  if (noBtn) {
    noBtn.addEventListener('click', () => {
      if (typeof window.triggerConfettiRain === 'function') {
        window.triggerConfettiRain();
      }
      showNotification('😔 I understand. I hope to do better.', 'info');
    });
  }
}

function setupFormSubmitHandlers() {
  const festivalForm = dom.get('festival-form');
  if (festivalForm) {
    festivalForm.addEventListener('submit', handleFestivalSubmit);
  }

  const submitBtn = dom.get('submit-btn');
  const generateBtn = dom.get('generate-btn');

  if (submitBtn) submitBtn.addEventListener('click', handleGenericFormSubmit);
  if (generateBtn) generateBtn.addEventListener('click', handleGenericFormSubmit);
}

function setupAuthVerification() {
  const authBtn = dom.get('auth-verify-btn');
  if (!authBtn) return;
  authBtn.addEventListener('click', verifyVaultAccess);
}

async function handleFestivalSubmit(event) {
  event.preventDefault();
  const submitButton = event.target.querySelector('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.innerText = '⏳ Saving secure festival greeting...';
  }

  const name = getInputValue('input-name');
  const occasion = getInputValue('input-extra') || 'Eid-ul-Adha Mubarak';
  const message = getInputValue('input-msg');
  const password = dom.get('input-password')?.value.trim() || '';

  if (!name || !message) {
    showNotification('Please enter your name and blessing message.', 'error');
    if (submitButton) submitButton.disabled = false;
    return;
  }

  const payload = {
    module: 'festival',
    sender: name,
    extra: occasion,
    message,
    password: password || null,
    timestamp: serverTimestamp()
  };

  try {
    const docRef = await addDoc(collection(db, 'greetings'), payload);
    const shareLink = `${window.location.origin}${window.location.pathname}?id=${docRef.id}`;
    const urlField = dom.get('generated-url-field');
    const outputBox = dom.get('link-output-box');
    if (urlField) urlField.value = shareLink;
    if (outputBox) toggleVisibility('link-output-box', true);
    state.activeDocId = docRef.id;
    showNotification('Festival link created successfully.', 'success');
  } catch (error) {
    console.error('Festival submit failure:', error);
    showNotification('Unable to create the festival invitation link.', 'error');
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerText = '🚀 Generate Secure Festival Link';
    }
  }
}

async function handleGenericFormSubmit(event) {
  event.preventDefault();
  const submitButton = event.currentTarget;
  if (!submitButton) return;

  submitButton.disabled = true;
  const originalText = submitButton.innerText;
  submitButton.innerText = '⏳ Generating shareable link...';

  const name = getInputValue('input-name');
  const message = getInputValue('input-msg', 'input-message');
  const extra = getInputValue('input-extra');
  const password = dom.get('input-password')?.value.trim() || '';
  const expiry = parseInt(dom.get('input-expiry')?.value, 10) || 86400000;

  if (!name || !message) {
    showNotification('Name and message are required.', 'error');
    submitButton.disabled = false;
    submitButton.innerText = originalText;
    return;
  }

  const payload = {
    m: pageModuleType,
    n: name,
    txt: message,
    extra: extra || null,
    img: state.base64ImageStr || null,
    pass: password || null,
    expiresIn: expiry,
    createdAt: serverTimestamp()
  };

  try {
    const docRef = await addDoc(collection(db, 'greetings'), payload);
    const baseUrl = window.location.href.split('?')[0];
    const shareLink = `${baseUrl}?id=${docRef.id}`;
    const outputField = getVisibleElement('output-url', 'generated-url-field');
    const outputBlock = getVisibleElement('link-output-box', 'output-block');
    if (outputField) outputField.value = shareLink;
    if (outputBlock) {
      toggleVisibility(outputBlock.id, true);
    }
    state.activeDocId = docRef.id;
    showNotification('Shareable link created successfully.', 'success');
  } catch (error) {
    console.error('Generic submit failure:', error);
    showNotification('Unable to create the link right now.', 'error');
  } finally {
    submitButton.disabled = false;
    submitButton.innerText = originalText;
  }
}

function handleImageUpload(input) {
  const file = input.files?.[0];
  if (!file) return;

  const maxSize = 800_000;
  if (file.size > maxSize) {
    showNotification(`Image exceeds ${Math.round(maxSize / 1024)}KB. Please choose a smaller file.`, 'error');
    input.value = '';
    return;
  }

  const status = dom.get('file-status');
  if (status) {
    status.innerText = `✓ ${file.name} (${(file.size / 1024).toFixed(1)}KB)`;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    state.base64ImageStr = event.target.result;
    showNotification('Image uploaded and encoded successfully.', 'success');
  };
  reader.onerror = () => {
    showNotification('Failed to read the image file.', 'error');
    input.value = '';
  };
  reader.readAsDataURL(file);
}

async function processDeepLink(docId) {
  showLoader('Retrieving secure greeting…');
  if (pageModuleType === 'festival') {
    await loadFestivalGreeting(docId);
  } else {
    await loadGenericGreeting(docId);
  }
  hideLoader();
}

async function loadFestivalGreeting(docId) {
  toggleVisibility('form-screen', false);
  toggleVisibility('view-screen', false);
  toggleVisibility('password-gate-screen', false);

  try {
    const docSnap = await getDoc(doc(db, 'greetings', docId));
    if (!docSnap.exists()) {
      showNotification('This greeting is invalid or has been removed.', 'error');
      return;
    }
    const data = docSnap.data();
    state.payload = data;
    const password = getPasswordFromPayload(data);
    if (password) {
      toggleVisibility('password-gate-screen', true);
      resetPasswordModal();
      setupFestivalUnlockEngine();
    } else {
      renderFestivalCard(data);
    }
  } catch (error) {
    console.error('Festival load error:', error);
    showNotification('Unable to load the festival greeting.', 'error');
  }
}

function setupFestivalUnlockEngine() {
  const unlockBtn = dom.get('unlock-card-btn');
  const gateInput = dom.get('gate-password-input');
  const passwordGate = dom.get('password-gate-screen');
  const viewScreen = dom.get('view-screen');

  if (!unlockBtn || !gateInput) return;

  unlockBtn.onclick = () => {
    const enteredPassword = gateInput.value.trim();
    const expected = getPasswordFromPayload(state.payload);
    if (enteredPassword && enteredPassword === expected) {
      showNotification('Access granted. Showing the greeting now.', 'success');
      if (passwordGate) toggleVisibility('password-gate-screen', false);
      renderFestivalCard(state.payload);
      if (viewScreen) toggleVisibility('view-screen', true);
    } else {
      showNotification('Incorrect password. Please try again.', 'error');
      gateInput.value = '';
      gateInput.focus();
    }
  };
}

function renderFestivalCard(data) {
  if (!data) return;
  toggleVisibility('form-screen', false);
  toggleVisibility('password-gate-screen', false);
  toggleVisibility('view-screen', true);

  setText('card-badge-occ', `🌙 ${safeRoute(data.extra, 'Eid Mubarak')}`);
  setText('festival-sender', `From: ${safeRoute(data.sender, 'Friend')}`);
  setText('festival-message', safeRoute(data.message, 'Warm wishes on this special day.'));

  if (typeof window.fireFestivalConfetti === 'function') {
    setTimeout(window.fireFestivalConfetti, 350);
  }
}

async function loadGenericGreeting(docId) {
  toggleVisibility('form-screen', false);
  toggleVisibility('auth-screen', false);
  toggleCardScreen(false);

  try {
    const docSnap = await getDoc(doc(db, 'greetings', docId));
    if (!docSnap.exists()) {
      showNotification('This link is expired or invalid.', 'error');
      return;
    }
    const data = docSnap.data();
    state.payload = data;
    const password = getPasswordFromPayload(data);
    if (password && dom.exists('auth-screen')) {
      toggleVisibility('auth-screen', true);
    } else {
      renderGenericCard(data);
    }
  } catch (error) {
    console.error('Generic load failed:', error);
    showNotification('Unable to load the greeting.', 'error');
  }
}

function renderGenericCard(data) {
  if (!data) return;
  toggleVisibility('form-screen', false);
  toggleVisibility('auth-screen', false);
  toggleCardScreen(true);

  const safeText = (id, value) => {
    const el = dom.get(id);
    if (el) el.innerText = safeRoute(value, el.innerText || '');
  };

  if (pageModuleType === 'birthday') {
    safeText('bday-title', `Happy Birthday, ${safeRoute(data.n, 'Friend')}! 🎉`);
    safeText('bday-message', `"${safeRoute(data.txt, 'Wishing you a fantastic day!')}"`);
    const avatar = dom.get('user-avatar');
    if (avatar && data.img) avatar.src = data.img;
    if (typeof window.triggerConfettiRain === 'function') window.triggerConfettiRain();
  } else if (pageModuleType === 'sorry') {
    safeText('sorry-heading', data.n ? `Hey ${data.n},` : 'Hello,');
    safeText('sorry-message', `"${safeRoute(data.txt, 'I am sorry. Please accept this message.')}"`);
  } else if (pageModuleType === 'achievement') {
    safeText('achieve-title', `Congratulations, ${safeRoute(data.n, 'Champion')}!`);
    safeText('achieve-message', `"${safeRoute(data.txt, 'Outstanding performance — keep it up!')}"`);
    const achievementImg = dom.get('achievement-img');
    if (achievementImg && data.img) achievementImg.src = data.img;
  } else if (pageModuleType === 'wedding') {
    safeText('wedding-title', safeRoute(data.n, 'Together Forever'));
    safeText('wedding-tag', safeRoute(data.extra, 'Celebrating Love'));
    safeText('wedding-message', `"${safeRoute(data.txt, 'Wishing you a lifetime of happiness.')}"`);
  } else if (pageModuleType === 'anniversary') {
    safeText('anniversary-title', safeRoute(data.extra, `Happy Anniversary`));
    safeText('anniversary-message', `"${safeRoute(data.txt, 'Thank you for your dedication.')}"`);
  }
}

function verifyVaultAccess() {
  const enteredPass = dom.get('vault-password')?.value.trim();
  if (!enteredPass) {
    showNotification('Please enter the password.', 'error');
    return;
  }
  const expected = getPasswordFromPayload(state.payload);
  if (enteredPass && expected && enteredPass === expected) {
    renderGenericCard(state.payload);
    showNotification('Access granted. Displaying your greeting.', 'success');
  } else {
    showNotification('Incorrect password. Please verify and try again.', 'error');
  }
}

window.fireFestivalConfetti = function() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#10b981', '#34d399', '#6ee7b7', '#fbbf24', '#ffffff']
    });
  }
};

// Generic confetti rain used by birthday and other pages
window.triggerConfettiRain = function(duration = 1500) {
  if (typeof confetti !== 'function') return;
  const end = Date.now() + duration;
  const colors = ['#ff5a5f','#ffb085','#ffd166','#8ecae6','#219ebc','#34d399'];
  (function frame() {
    confetti({
      particleCount: 6,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors
    });
    confetti({
      particleCount: 6,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  }());
};

// Wedding style confetti (softer, romantic palette)
window.fireWeddingConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({
    particleCount: 160,
    spread: 140,
    origin: { y: 0.6 },
    colors: ['#f43f5e','#fb7185','#f472b6','#fff1f2']
  });
};

// Achievement / victory confetti (golden stream)
window.fireVictoryConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({
    particleCount: 180,
    spread: 100,
    origin: { y: 0.55 },
    colors: ['#f59e0b', '#fbbf24', '#fde68a']
  });
};

// Corporate / anniversary confetti (subtle blues)
window.fireCorporateConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({
    particleCount: 120,
    spread: 90,
    origin: { y: 0.6 },
    colors: ['#0ea5e9', '#38bdf8', '#7dd3fc']
  });
};

// 'daro' — full-screen multi-burst celebration for "all the world"
window.daro = function() {
  if (typeof confetti !== 'function') return;
  // multiple bursts, center then edges
  confetti({ particleCount: 300, spread: 200, scalar: 1.2, startVelocity: 30 });
  setTimeout(() => confetti({ particleCount: 220, spread: 160, origin: { y: 0.6 } }), 250);
  setTimeout(() => confetti({ particleCount: 180, spread: 120, origin: { y: 0.5 } }), 500);
};

// Generic/Per-page confetti utilities so every page's "Re-fire" buttons work
window.triggerConfettiRain = function() {
  if (typeof confetti !== 'function') return;
  const colors = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6'];
  const duration = 2000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

  const interval = setInterval(function() {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 6 * (timeLeft / duration);
    // since particles fall from top, vary the origin x
    confetti(Object.assign({}, defaults, { particleCount: Math.max(4, Math.floor(particleCount)), origin: { x: Math.random(), y: Math.random() * 0.3 }, colors }));
  }, 250);
};

window.fireWeddingConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({ particleCount: 80, angle: 90, spread: 70, origin: { y: 0.5 }, colors: ['#f43f5e', '#fb7185', '#f472b6', '#fff1f2'] });
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 50, origin: { x: 0.25, y: 0.4 }, colors: ['#f43f5e', '#fb7185', '#f472b6'] }), 200);
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 50, origin: { x: 0.75, y: 0.4 }, colors: ['#f43f5e', '#fb7185', '#f472b6'] }), 400);
};

window.fireVictoryConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({ particleCount: 200, spread: 120, origin: { y: 0.6 }, colors: ['#f59e0b', '#fde68a', '#ffffff'] });
  setTimeout(() => confetti({ particleCount: 100, spread: 80, origin: { y: 0.65 }, colors: ['#f59e0b', '#ffffff'] }), 300);
};

window.fireCorporateConfetti = function() {
  if (typeof confetti !== 'function') return;
  confetti({ particleCount: 90, spread: 60, origin: { y: 0.55 }, colors: ['#0ea5e9', '#0891b2', '#06b6d4'] });
};

// Share helper: uses Web Share API when available, otherwise copies link
window.shareToWorld = async function() {
  try {
    const visible = typeof getVisibleElement === 'function' ? (getVisibleElement('output-url') || getVisibleElement('generated-url-field')) : null;
    const url = (visible && visible.value) ? visible.value : window.location.href;
    if (navigator.share) {
      await navigator.share({ title: 'Greeting', text: 'Open this greeting', url });
      showNotification('Shared successfully.', 'success');
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      showNotification('Link copied to clipboard for sharing.', 'success');
    } else {
      showNotification('Sharing not available on this device.', 'error');
    }
  } catch (err) {
    console.error('Share failed:', err);
    showNotification('Unable to share the link right now.', 'error');
  }
};

document.addEventListener('DOMContentLoaded', initApp);
