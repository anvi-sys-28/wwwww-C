/**
 * Generates stable CSS selector for an element in the browser page context.
 */
function getStableSelector(element) {
  if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';

  // 1. Direct ID if valid and not dynamically generated random string
  if (element.id && !element.id.match(/^[0-9]/) && !element.id.includes('tmp_')) {
    return `#${element.id}`;
  }

  // 2. Data attributes often used in modern apps
  const testAttr = element.getAttribute('data-testid') || element.getAttribute('data-id') || element.getAttribute('data-field');
  if (testAttr) {
    return `[data-testid="${testAttr}"], [data-id="${testAttr}"], [data-field="${testAttr}"]`;
  }

  // 3. Unique class
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.trim().split(/\s+/).filter(c => !c.startsWith('hover:') && !c.includes(':'));
    for (const c of classes) {
      if (document.querySelectorAll(`.${c}`).length === 1) {
        return `.${c}`;
      }
    }
  }

  // 4. Hierarchical path
  const path = [];
  let curr = element;
  while (curr && curr.nodeType === Node.ELEMENT_NODE && curr !== document.body) {
    let selector = curr.nodeName.toLowerCase();
    if (curr.id) {
      selector = `#${curr.id}`;
      path.unshift(selector);
      break;
    } else {
      let sibling = curr;
      let nth = 1;
      while (sibling = sibling.previousElementSibling) {
        if (sibling.nodeName.toLowerCase() === selector) nth++;
      }
      if (nth > 1) {
        selector += `:nth-of-type(${nth})`;
      }
    }
    path.unshift(selector);
    curr = curr.parentNode;
  }

  return path.join(' > ');
}

if (typeof module !== 'undefined') {
  module.exports = { getStableSelector };
}
