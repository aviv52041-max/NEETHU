// ============================================================
// Frontend logic: talks to the Node/Express backend at /api/reasons
// ============================================================

const form = document.getElementById('reason-form');
const statusEl = document.getElementById('form-status');
const grid = document.getElementById('reasons-grid');
const emptyState = document.getElementById('empty-state');
const countEl = document.getElementById('reason-count');
const submitBtn = form.querySelector('.submit-btn');

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderReasons(reasons) {
  grid.innerHTML = '';

  if (!reasons.length) {
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
    // newest first
    reasons
      .slice()
      .reverse()
      .forEach((r) => {
        const card = document.createElement('article');
        card.className = 'reason-card';
        card.innerHTML = `
          <p>"${escapeHtml(r.reason)}"</p>
          <p class="reason-author">— ${escapeHtml(r.author)}</p>
        `;
        grid.appendChild(card);
      });
  }

  countEl.textContent = reasons.length;
}

async function loadReasons() {
  try {
    const res = await fetch('/api/reasons');
    if (!res.ok) throw new Error('Failed to load');
    const data = await res.json();
    renderReasons(data.reasons || []);
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Could not load the wall right now. Please refresh.';
    statusEl.className = 'form-status error';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const author = document.getElementById('author').value.trim();
  const reason = document.getElementById('reason').value.trim();

  if (!author || !reason) {
    statusEl.textContent = 'Please fill in both your name and a reason.';
    statusEl.className = 'form-status error';
    return;
  }

  submitBtn.disabled = true;
  statusEl.textContent = 'Adding to the wall…';
  statusEl.className = 'form-status';

  try {
    const res = await fetch('/api/reasons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, reason }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Something went wrong');
    }

    const data = await res.json();
    renderReasons(data.reasons || []);
    form.reset();
    statusEl.textContent = 'Added! Thank you for sharing.';
    statusEl.className = 'form-status success';
  } catch (err) {
    console.error(err);
    statusEl.textContent = err.message || 'Could not save your reason. Please try again.';
    statusEl.className = 'form-status error';
  } finally {
    submitBtn.disabled = false;
  }
});

loadReasons();
