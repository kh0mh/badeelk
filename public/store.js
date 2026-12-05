// Simulated store page interactions (visual only: nothing is bought).
const $ = (s, r = document) => r.querySelector(s);
document.querySelectorAll('.chips').forEach((group) => {
  group.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    group.querySelectorAll('.chip').forEach((c) => c.classList.remove('on'));
    b.classList.add('on');
  });
});
const add = $('#add');
if (add) {
  add.addEventListener('click', () => {
    const n = $('#cartn');
    if (n) n.textContent = '1';
    const note = $('#note');
    if (note) note.classList.add('show');
  });
}
