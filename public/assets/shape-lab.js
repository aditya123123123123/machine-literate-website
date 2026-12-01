/* A deliberately small, deterministic teaching model; no network or storage. */
for (const lab of document.querySelectorAll('[data-shape-lab]')) {
  const controls = lab.querySelector('[data-lab-controls]');
  const feedback = lab.querySelector('[data-lab-feedback]');
  controls.hidden = false;
  lab.querySelector('[data-lab-fallback]').hidden = true;
  const explain = () => {
    const mixed = lab.querySelector('input:checked').value === 'mixed';
    lab.dataset.result = mixed ? 'shape' : 'color';
    feedback.innerHTML = mixed
      ? '<strong>Triangle. Right this time.</strong> Color varied in your examples, so this model used shape.'
      : '<strong>Circle? That’s a mistake.</strong> Color matched shape in your examples, so this model took a color shortcut.';
  };
  controls.addEventListener('change', () => {
    delete lab.dataset.result;
    feedback.textContent = 'Examples changed. Test the purple triangle again.';
  });
  lab.querySelector('[data-lab-test]').addEventListener('click', explain);
}
