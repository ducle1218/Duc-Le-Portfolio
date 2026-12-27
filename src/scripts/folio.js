const filters = document.querySelectorAll('.toolbar button');
const studies = document.querySelectorAll('.study');
for (const button of filters) {
  button.addEventListener('click', () => {
    for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
    let count = 0;
    for (const study of studies) {
      study.hidden = button !== filters[0] && study.dataset.group !== button.textContent;
      if (!study.hidden) count++;
    }
    document.querySelector('.toolbar sup').textContent = count;
  });
}
