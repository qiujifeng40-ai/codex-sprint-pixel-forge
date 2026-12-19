// A quick swipe scrolls the strip. A held finger (or a mouse drag) moves a frame.
// Only the final drop mutates the project, so it takes exactly one undo step.
export function enableReorder(list, reorder) {
  let drag, blockClick = false;
  function lift() {
    if (!drag || drag.scrolling || drag.ghost) return;
    const {source} = drag;
    const box = source.getBoundingClientRect();
    const ghost = source.cloneNode(true);
    ghost.querySelector('canvas').getContext('2d').drawImage(source.querySelector('canvas'), 0, 0);
    ghost.removeAttribute('data-index');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.tabIndex = -1;
    ghost.classList.add('ghost');
    ghost.style.width = box.width + 'px';
    ghost.style.height = box.height + 'px';
    document.body.append(ghost);
    drag.ghost = ghost;
    source.classList.add('moving');
    tick();
  }
  function tick() {
    if (!drag?.ghost) return;
    const {x, y, ghost} = drag;
    const bounds = list.getBoundingClientRect();
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
    const near = y > bounds.top - 70 && y < bounds.bottom + 70;
    if (near && x < bounds.left + 18) list.scrollLeft -= 4;
    if (near && x > bounds.right - 18) list.scrollLeft += 4;
    let nearest, distance = Infinity;
    for (const button of list.querySelectorAll('.frame')) {
      const rect = button.getBoundingClientRect();
      const gap = Math.abs(x - rect.left - rect.width / 2);
      if (near && gap < distance) {
        distance = gap;
        nearest = button;
      }
    }
    if (nearest !== drag.target) {
      drag.target?.classList.remove('drop');
      drag.target = nearest;
      nearest?.classList.add('drop');
    }
    drag.raf = requestAnimationFrame(tick);
  }
  list.addEventListener('pointerdown', e => {
    const source = e.target.closest('.frame');
    if (!source || drag || e.button !== 0) return;
    blockClick = false;
    const x = e.clientX, y = e.clientY;
    drag = {x, y, startX:x, startY:y, scroll:list.scrollLeft, source, id:e.pointerId};
    source.setPointerCapture(e.pointerId);
    drag.timer = setTimeout(lift, 330);
  });
  list.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (!drag.ghost && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) >= 5) {
      if (e.pointerType === 'mouse') lift();
      else drag.scrolling = true;
    }
    if (drag.scrolling) list.scrollLeft = drag.scroll + drag.startX - drag.x;
  });
  function finish(e) {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const {source, target, ghost, timer, raf, scrolling} = drag;
    drag = null;
    blockClick = !!(scrolling || ghost);
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    ghost?.remove();
    target?.classList.remove('drop');
    source.classList.remove('moving');
    if (target && e.type === 'pointerup') reorder(+source.dataset.index, +target.dataset.index);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) list.addEventListener(type, finish);
  window.addEventListener('blur', finish);
  list.addEventListener('click', e => {
    if (blockClick && e.detail && e.target.closest('.frame')) {
      e.preventDefault();
      e.stopPropagation();
      blockClick = false;
    }
  }, true);
  list.addEventListener('contextmenu', e => e.preventDefault());
}
