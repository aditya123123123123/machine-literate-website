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
      ? '<strong>Triangle (learned the shape)</strong> Mixed colors made shape the useful clue.'
      : '<strong>Circle (color shortcut)</strong> Every purple example was a circle, so it followed color.';
  };
  controls.addEventListener('change', () => {
    delete lab.dataset.result;
    feedback.textContent = 'Examples changed. Test the purple triangle again.';
  });
  lab.querySelector('[data-lab-test]').addEventListener('click', explain);
}
