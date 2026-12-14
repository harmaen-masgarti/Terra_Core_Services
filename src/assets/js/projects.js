/* Completed Projects register — interactive filter, search & pagination */
(function () {
  'use strict';

  const grid = document.getElementById('project-grid');
  const chipsWrap = document.getElementById('project-chips');
  const searchInput = document.getElementById('project-search');
  const emirateSelect = document.getElementById('project-emirate');
  const countLine = document.getElementById('project-count');
  const moreBtn = document.getElementById('project-more');

  if (!grid || !Array.isArray(window.TC_PROJECTS)) return;

  const SCOPE_MAP = {
    A: 'Electrical Testing, Thermography & HVAC Testing',
    B: 'Electrical & HVAC Testing',
    C: 'Electrical Testing & Thermography',
    D: 'Electrical Testing'
  };

  const detectEmirate = (venue) => {
    const v = venue.toLowerCase();
    if (/abu dhabi|al ain|masdar|reem mall|dalma mall|maryah|yas island|eastern mangroves|khalifa city|marina mall/.test(v)) return 'Abu Dhabi';
    if (/sharjah|al zahia|sahara centre/.test(v)) return 'Sharjah';
    if (/ras al khaimah|hamra mall/.test(v)) return 'Ras Al Khaimah';
    if (/fujairah/.test(v)) return 'Fujairah';
    return 'Dubai';
  };

  const getCategories = (scope) => {
    const s = scope.toLowerCase();
    const cats = [];
    if (s.includes('electrical')) cats.push('electrical');
    if (s.includes('hvac') || s.includes('balancing')) cats.push('hvac');
    if (s.includes('thermography') || s.includes('thermal')) cats.push('thermography');
    if (s.includes('audit') || s.includes('portable appliance')) cats.push('audit-pat');
    return cats;
  };

  const projects = window.TC_PROJECTS.map((row, idx) => {
    const [name, rawScope, consultant, venue] = row;
    const scope = SCOPE_MAP[rawScope] || rawScope;
    const emirate = detectEmirate(venue);
    const cats = getCategories(scope);
    return {
      no: idx + 1,
      name,
      scope,
      consultant,
      venue,
      emirate,
      cats,
      haystack: (name + ' ' + scope + ' ' + consultant + ' ' + venue + ' ' + emirate).toLowerCase()
    };
  });

  // Update category chip counts
  if (chipsWrap) {
    chipsWrap.querySelectorAll('.chip').forEach((chip) => {
      const cat = chip.dataset.cat;
      const n = cat === 'all' ? projects.length : projects.filter((p) => p.cats.includes(cat)).length;
      const badge = chip.querySelector('.count');
      if (badge) badge.textContent = String(n);
    });
  }

  const PAGE_SIZE = 24;
  let activeCat = 'all';
  let activeEmirate = 'all';
  let query = '';
  let shown = PAGE_SIZE;

  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const tagMarkup = (p) => {
    const tags = [];
    if (p.cats.includes('electrical')) tags.push('<span class="tag t-electrical">Electrical</span>');
    if (p.cats.includes('hvac')) tags.push('<span class="tag t-hvac">HVAC</span>');
    if (p.cats.includes('thermography')) tags.push('<span class="tag t-thermography">Thermography</span>');
    if (p.scope.toLowerCase().includes('audit')) tags.push('<span class="tag">MEP Audit</span>');
    if (p.scope.toLowerCase().includes('portable appliance')) tags.push('<span class="tag">PAT</span>');
    return tags.join('');
  };

  const render = () => {
    const q = query.trim().toLowerCase();
    const filtered = projects.filter((p) => {
      if (activeCat !== 'all' && !p.cats.includes(activeCat)) return false;
      if (activeEmirate !== 'all' && p.emirate !== activeEmirate) return false;
      if (q && !p.haystack.includes(q)) return false;
      return true;
    });

    const slice = filtered.slice(0, shown);

    if (countLine) {
      if (!filtered.length) {
        countLine.innerHTML = 'No projects match your current filter.';
      } else {
        countLine.innerHTML =
          'Showing <strong>' + slice.length + '</strong> of <strong>' + filtered.length + '</strong> completed projects';
      }
    }

    if (!slice.length) {
      grid.innerHTML =
        '<div class="empty-state"><p>No matching projects found. Try clearing your search or selecting All Emirates.</p>' +
        '<button class="btn btn-outline btn-sm" type="button" id="reset-projects">Reset filters</button></div>';
      const reset = document.getElementById('reset-projects');
      if (reset) {
        reset.addEventListener('click', () => {
          activeCat = 'all';
          activeEmirate = 'all';
          query = '';
          shown = PAGE_SIZE;
          if (searchInput) searchInput.value = '';
          if (emirateSelect) emirateSelect.value = 'all';
          if (chipsWrap) {
            chipsWrap.querySelectorAll('.chip').forEach((c) => {
              c.setAttribute('aria-pressed', String(c.dataset.cat === 'all'));
            });
          }
          render();
        });
      }
    } else {
      grid.innerHTML = slice
        .map(
          (p, i) =>
            '<article class="project-card" style="animation-delay:' + Math.min(i % PAGE_SIZE, 11) * 28 + 'ms">' +
            '<div class="pc-top">' +
            '<span class="pc-no">#' + String(p.no).padStart(3, '0') + '</span>' +
            '<span class="pc-emirate">' + esc(p.emirate) + '</span>' +
            '</div>' +
            '<h3>' + esc(p.name) + '</h3>' +
            '<div class="pc-venue"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg><span>' + esc(p.venue) + '</span></div>' +
            '<p class="pc-scope">' + esc(p.scope) + '</p>' +
            '<div class="pc-consultant">Coordinated with: ' + esc(p.consultant) + '</div>' +
            '<div class="pc-tags">' + tagMarkup(p) + '</div>' +
            '</article>'
        )
        .join('');
    }

    if (moreBtn) {
      const remaining = filtered.length - slice.length;
      if (remaining > 0) {
        moreBtn.hidden = false;
        moreBtn.textContent = 'Load more projects (' + remaining + ' remaining)';
      } else {
        moreBtn.hidden = true;
      }
    }
  };

  if (chipsWrap) {
    chipsWrap.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      activeCat = chip.dataset.cat || 'all';
      shown = PAGE_SIZE;
      chipsWrap.querySelectorAll('.chip').forEach((c) => {
        c.setAttribute('aria-pressed', String(c === chip));
      });
      render();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      query = searchInput.value;
      shown = PAGE_SIZE;
      render();
    });
  }

  if (emirateSelect) {
    emirateSelect.addEventListener('change', () => {
      activeEmirate = emirateSelect.value;
      shown = PAGE_SIZE;
      render();
    });
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      shown += PAGE_SIZE;
      render();
    });
  }

  render();
})();
