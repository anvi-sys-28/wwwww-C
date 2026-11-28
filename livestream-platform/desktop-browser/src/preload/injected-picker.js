(function() {
  if (window.__livestreamPickerActive) {
    if (window.__livestreamPickerCleanup) window.__livestreamPickerCleanup();
    return;
  }

  window.__livestreamPickerActive = true;

  // Create highlight overlay
  const overlay = document.createElement('div');
  overlay.id = '__livestream_picker_overlay';
  overlay.style.position = 'fixed';
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = '99999999';
  overlay.style.border = '2px solid #06b6d4';
  overlay.style.backgroundColor = 'rgba(6, 182, 212, 0.2)';
  overlay.style.transition = 'all 0.05s ease';
  overlay.style.borderRadius = '4px';
  overlay.style.display = 'none';

  // Badge with selector preview and text snippet
  const badge = document.createElement('div');
  badge.style.position = 'absolute';
  badge.style.bottom = '100%';
  badge.style.left = '0';
  badge.style.background = '#0a192f';
  badge.style.border = '1px solid #0891b2';
  badge.style.color = '#38bdf8';
  badge.style.fontSize = '11px';
  badge.style.fontFamily = 'monospace';
  badge.style.padding = '3px 8px';
  badge.style.borderRadius = '4px';
  badge.style.whiteSpace = 'nowrap';
  badge.style.marginBottom = '4px';
  badge.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.5)';
  overlay.appendChild(badge);

  document.body.appendChild(overlay);

  function getSelector(el) {
    if (!el || el === document.body || el === document.documentElement) return '';
    if (el.id && !/^[0-9]/.test(el.id)) return `#${CSS.escape(el.id)}`;
    if (el.dataset && el.dataset.testid) return `[data-testid="${CSS.escape(el.dataset.testid)}"]`;
    if (el.dataset && el.dataset.id) return `[data-id="${CSS.escape(el.dataset.id)}"]`;

    // Try clean unique class
    if (el.className && typeof el.className === 'string') {
      const classes = el.className.trim().split(/\s+/).filter(c => c && !c.includes(':') && !c.startsWith('hover:'));
      for (const c of classes) {
        try {
          if (document.querySelectorAll(`.${CSS.escape(c)}`).length === 1) {
            return `.${CSS.escape(c)}`;
          }
        } catch {}
      }
    }

    const tag = el.tagName.toLowerCase();
    const parent = el.parentElement;
    if (!parent) return tag;
    const siblings = Array.from(parent.children).filter(c => c.tagName === el.tagName);
    if (siblings.length > 1) {
      const idx = siblings.indexOf(el) + 1;
      return `${getSelector(parent)} > ${tag}:nth-of-type(${idx})`;
    }
    return `${getSelector(parent)} > ${tag}`;
  }

  let hoveredEl = null;

  function onMouseMove(e) {
    const target = e.target;
    if (target === overlay || target === badge || target === document.body || target === document.documentElement) return;
    hoveredEl = target;

    const rect = target.getBoundingClientRect();
    overlay.style.display = 'block';
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;

    const selector = getSelector(target);
    const snippet = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 35);
    badge.innerText = `${selector} ${snippet ? `("${snippet}")` : ''}`;
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();

    if (hoveredEl) {
      const selector = getSelector(hoveredEl);
      const rawText = (hoveredEl.innerText || hoveredEl.textContent || hoveredEl.value || '').replace(/\s+/g, ' ').trim();

      console.log('__LIVESTREAM_ELEMENT_PICKED__', JSON.stringify({
        selector,
        text: rawText.slice(0, 200),
        tagName: hoveredEl.tagName.toLowerCase(),
        targetField: window.__livestreamPickerTargetField || null
      }));
    }

    cleanup();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      cleanup();
    }
  }

  function cleanup() {
    window.__livestreamPickerActive = false;
    window.__livestreamPickerTargetField = null;
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    window.__livestreamPickerCleanup = null;
  }

  window.__livestreamPickerCleanup = cleanup;
  document.addEventListener('mousemove', onMouseMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown, true);
})();
