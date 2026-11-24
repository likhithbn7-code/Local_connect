/**
 * Local Connect — Shared JavaScript Interactions
 * 
 * Preserves 100% of the original Google Stitch event handlers, interactive states,
 * and navigation flows across all seven screens.
 * 
 * Each handler is guarded with element presence checks so all pages can load
 * this script and run independently without console errors.
 */

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // 1. Welcome / Splash Screen (welcome.html)
  // =========================================================================
  const continueBtn = document.getElementById('continueBtn');
  const splashRoot = document.getElementById('splashRoot');
  if (continueBtn && splashRoot) {
    continueBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = continueBtn.getAttribute('href') || 'role-selection.html';
      splashRoot.classList.add('lc-page-exit');
      window.setTimeout(() => {
        window.location.href = target;
      }, 220);
    });
  }

  // =========================================================================
  // 2. Customer Sign In & Registration (consumer-login.html)
  // =========================================================================
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const nameField = document.getElementById('nameField');
  const submitBtn = document.getElementById('submitBtn');
  const forgotBtn = document.getElementById('forgotBtn');
  const forgotNotice = document.getElementById('forgotNotice');

  if (tabLogin && tabRegister && submitBtn) {
    tabLogin.addEventListener('click', () => {
      tabLogin.className = 'pb-2 border-b-2 border-light-primary font-title text-title-md text-light-primary';
      tabRegister.className = 'pb-2 border-b-2 border-transparent font-title text-title-md text-light-on-surface-variant hover:text-light-on-surface';
      if (nameField) {
        nameField.classList.add('hidden');
        nameField.classList.remove('flex');
      }
      submitBtn.textContent = 'Sign In as Customer';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.className = 'pb-2 border-b-2 border-light-primary font-title text-title-md text-light-primary';
      tabLogin.className = 'pb-2 border-b-2 border-transparent font-title text-title-md text-light-on-surface-variant hover:text-light-on-surface';
      if (nameField) {
        nameField.classList.remove('hidden');
        nameField.classList.add('flex');
      }
      submitBtn.textContent = 'Create Customer Account';
    });
  }

  if (forgotBtn && forgotNotice) {
    forgotBtn.addEventListener('click', () => {
      forgotNotice.classList.remove('hidden');
    });
  }

  // =========================================================================
  // 3. Service Provider Registration & Sign In (provider-login.html)
  // =========================================================================
  const tabProRegister = document.getElementById('tabProRegister');
  const tabProLogin = document.getElementById('tabProLogin');
  const regFields = document.querySelectorAll('.pro-reg-field');
  const proSubmitBtn = document.getElementById('proSubmitBtn');

  if (tabProRegister && tabProLogin && proSubmitBtn) {
    tabProRegister.addEventListener('click', () => {
      tabProRegister.className = 'pb-2 border-b-2 border-light-primary font-title text-title-md text-light-primary';
      tabProLogin.className = 'pb-2 border-b-2 border-transparent font-title text-title-md text-light-on-surface-variant hover:text-light-on-surface';
      regFields.forEach((f) => {
        f.classList.remove('hidden');
        f.classList.add('flex');
      });
      proSubmitBtn.textContent = 'Register as Service Provider';
    });

    tabProLogin.addEventListener('click', () => {
      tabProLogin.className = 'pb-2 border-b-2 border-light-primary font-title text-title-md text-light-primary';
      tabProRegister.className = 'pb-2 border-b-2 border-transparent font-title text-title-md text-light-on-surface-variant hover:text-light-on-surface';
      regFields.forEach((f) => {
        f.classList.add('hidden');
        f.classList.remove('flex');
      });
      proSubmitBtn.textContent = 'Sign In to Provider Portal';
    });
  }

  // =========================================================================
  // 4. Customer Dashboard (consumer-home.html)
  // =========================================================================
  const pills = document.querySelectorAll('.cat-pill');
  const cards = document.querySelectorAll('.pro-card');
  const proSearch = document.getElementById('proSearch');
  const searchBtn = document.getElementById('searchBtn');
  const countEl = document.getElementById('proCount');

  if (cards.length > 0 && countEl) {
    let activeCat = 'All';

    function filterPros() {
      const q = (proSearch ? proSearch.value : '').trim().toLowerCase();
      let visible = 0;
      cards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        const text = card.textContent.toLowerCase();
        const matchCat = activeCat === 'All' || cat === activeCat;
        const matchQ = !q || text.includes(q);
        if (matchCat && matchQ) {
          card.classList.remove('hidden');
          visible += 1;
        } else {
          card.classList.add('hidden');
        }
      });
      countEl.textContent = `${visible} pros nearby`;
    }

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        activeCat = pill.getAttribute('data-cat') || 'All';
        pills.forEach((p) => {
          p.classList.remove('bg-light-primary', 'text-light-on-primary');
          p.classList.add('border', 'border-light-outline-variant', 'bg-light-surface', 'text-light-on-surface');
        });
        pill.classList.add('bg-light-primary', 'text-light-on-primary');
        pill.classList.remove('border', 'border-light-outline-variant', 'bg-light-surface', 'text-light-on-surface');
        filterPros();
      });
    });

    if (proSearch) {
      proSearch.addEventListener('input', filterPros);
    }
    if (searchBtn) {
      searchBtn.addEventListener('click', filterPros);
    }

    document.querySelectorAll('.book-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.textContent = 'Requested ✓';
      });
    });
  }

  // =========================================================================
  // 5. Provider Dashboard (provider-home.html)
  // =========================================================================
  const pendingEl = document.getElementById('pendingCount');
  const requestRows = document.querySelectorAll('.request-row');

  if (requestRows.length > 0 && pendingEl) {
    let pending = parseInt(pendingEl.textContent.trim(), 10) || requestRows.length;

    requestRows.forEach((row) => {
      const pill = row.querySelector('.status-pill');
      const accept = row.querySelector('.accept-btn');
      const reject = row.querySelector('.reject-btn');

      if (accept && pill) {
        accept.addEventListener('click', () => {
          pill.textContent = 'Accepted';
          pill.className = 'status-pill rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container';
          accept.disabled = true;
          if (reject) reject.disabled = true;
          pending = Math.max(0, pending - 1);
          pendingEl.textContent = String(pending);
        });
      }

      if (reject && pill) {
        reject.addEventListener('click', () => {
          pill.textContent = 'Declined';
          pill.className = 'status-pill rounded-full bg-light-error-container px-2.5 py-0.5 font-label text-label-sm text-light-on-error-container';
          if (accept) accept.disabled = true;
          reject.disabled = true;
          pending = Math.max(0, pending - 1);
          pendingEl.textContent = String(pending);
        });
      }
    });
  }
});
