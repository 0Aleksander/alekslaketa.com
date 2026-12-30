// Three true stories in one room. Pick one, have a guess, then hear what happened.
const room = document.querySelector('.guess');
const stories = [...room.querySelectorAll('.story')], picks = [...room.querySelectorAll('.pick button')];

function open(id, move) {
  for (const s of stories) s.hidden = s.id !== id;
  for (const b of picks) b.setAttribute('aria-pressed', String(b.dataset.story === id));
  room.dataset.on = id;
  if (move) { room.scrollIntoView({ block: 'start' }); picks.find((b) => b.dataset.story === id).focus({ preventScroll: true }); }
}
for (const b of picks) b.addEventListener('click', () => open(b.dataset.story));
for (const s of stories) {
  const truth = s.querySelector('.truth'), more = s.querySelector('.more'); if (!truth) continue;
  // The answer keeps its place on the page, so nothing jumps when it arrives.
  const text = truth.firstElementChild, said = truth.querySelector('.said'), answers = [...s.querySelectorAll('.answers button')];
  text.classList.add('later'); more.classList.add('later');
  for (const b of answers) b.addEventListener('click', () => {
    for (const a of answers) a.setAttribute('aria-pressed', String(a === b));
    said.textContent = b.dataset.say; text.classList.remove('later'); more.classList.remove('later');
  });
  more.addEventListener('click', () => open(more.dataset.story, true));
}
room.classList.add('on'); open('boat');
