(() => {
  const form = document.querySelector('[data-request]');
  if (!form) return;

  const { model, type, name, message } = form.elements;
  const languageLinks = document.querySelectorAll('.languages a[hreflang], head link[hreflang]');
  const status = form.querySelector('.request-status');
  const params = new URLSearchParams(window.location.search);

  for (const control of [model, type]) {
    const value = params.get(control.name);
    if ([...control.options].some(option => option.value === value)) control.value = value;
  }

  function updateLanguageLinks() {
    for (const link of languageLinks) {
      const target = new URL(link.href);
      target.searchParams.set('model', model.value);
      target.searchParams.set('type', type.value);
      if (link.tagName === 'A') target.hash = 'teklif';
      link.href = target.href;
    }
  }

  if (params.has('model') || params.has('type') || window.location.hash === '#teklif') updateLanguageLinks();
  model.addEventListener('change', updateLanguageLinks);
  type.addEventListener('change', updateLanguageLinks);
  document.querySelector('.contact-cta a[href="#teklif"]')?.addEventListener('click', () => {
    type.value = 'quote';
    updateLanguageLinks();
  });

  for (const field of [name, message]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }

  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of [name, message]) {
      field.setCustomValidity(field.value.trim() ? '' : form.dataset.empty);
    }
    if (!form.reportValidity()) return;

    const product = model.selectedOptions[0].textContent;
    const requestType = type.selectedOptions[0].textContent;
    const subject = model.value === 'general' ? requestType : `${requestType} — ${product}`;
    const lines = [...form.elements].filter(field => field.name && field !== message && field.value.trim())
      .map(field => {
        const label = field.labels[0].querySelector('span').textContent.replace(/ \*$/, '');
        const value = field instanceof HTMLSelectElement ? field.selectedOptions[0].textContent : field.value.trim();
        return `${label}: ${value}`;
      });
    const text = message.value.trim().replace(/\r?\n/g, '\r\n');
    const messageLabel = message.labels[0].querySelector('span').textContent.replace(/ \*$/, '');
    const body = [...lines, '', `${messageLabel}:`, text].join('\r\n');
    const mail = `${form.action}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (mail.length > 3800) {
      status.textContent = form.dataset.limit;
      message.focus();
      return;
    }
    const link = document.createElement('a');
    link.href = mail;
    form.append(link);
    link.click();
    link.remove();
  });

  form.hidden = false;
})();
