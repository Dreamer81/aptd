const header = document.querySelector('.site-header');
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelectorAll('nav a');
const menu = document.querySelector('#menu');
const memo = document.querySelector('#memo');
const visit = document.querySelector('.visit');
const backTop = document.querySelector('.back-top');

function setNavigation(open) {
  if (open) hideBackTop();
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '목차 닫기' : '목차 열기');
}

toggle.addEventListener('click', () => {
  setNavigation(toggle.getAttribute('aria-expanded') !== 'true');
});

document.addEventListener('click', (event) => {
  if (!toggle.contains(event.target)) setNavigation(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setNavigation(false);
    toggle.focus();
  }
});

header.addEventListener('focusout', (event) => {
  if (!header.contains(event.relatedTarget)) setNavigation(false);
});

// 두 안내가 나란히 있을 때는 선택한 링크를, 세로 배치에서는 스크롤 위치를 따릅니다.
function markSection() {
  const guide = header.offsetHeight + Math.min(window.innerHeight * 0.3, 320);
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const menuTop = menu.getBoundingClientRect().top;
  let current = menuTop <= guide ? '#menu' : '#intro';
  if (memo.getBoundingClientRect().top <= guide) current = '#memo';
  if (visit.getBoundingClientRect().top <= guide || atEnd) {
    const locationTop = document.querySelector('#location').getBoundingClientRect().top;
    const stacked = locationTop > document.querySelector('#hours').getBoundingClientRect().top + 1;
    const showLocation = stacked && !atEnd ? locationTop <= guide : location.hash === '#location';
    current = showLocation ? '#location' : '#hours';
  }
  // 큰 화면에서는 여러 링크를 눌러도 스크롤이 같은 위치에서 멈춥니다.
  if (atEnd && window.scrollY === 0) current = location.hash || '#intro';
  if (atEnd && location.hash === '#menu' && menuTop >= header.offsetHeight - 2) current = '#menu';
  if (atEnd && location.hash === '#memo' && memo.getBoundingClientRect().top >= header.offsetHeight - 2) current = '#memo';
  for (const link of links) {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('hashchange', markSection);
window.addEventListener('resize', () => {
  setNavigation(false);
  markSection();
  hideBackTop();
});
document.documentElement.classList.add('enhanced');
markSection();

// 갤러리에서도 메뉴 카드의 사진, 가격, 소개를 그대로 사용합니다.
const viewer = menu.querySelector('.photo-viewer');
const cards = menu.querySelectorAll('.coffee-card');
const largePhoto = viewer.querySelector('img');
const caption = viewer.querySelector('.coffee-copy');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentIndex = 0;

function showCoffee(index) {
  currentIndex = (index + cards.length) % cards.length;
  const card = cards[currentIndex];
  const photo = card.querySelector('img');
  largePhoto.src = photo.src;
  largePhoto.alt = photo.alt;
  caption.querySelector('h3').textContent = card.querySelector('h3').textContent;
  caption.querySelector('span').textContent = card.querySelector('.coffee-copy span').textContent;
  caption.querySelector('p').innerText = card.querySelector('p').innerText;
  viewer.querySelector('.gallery-count').textContent = `${currentIndex + 1} / ${cards.length}`;

  if (viewer.open && !reducedMotion.matches) {
    for (const element of [largePhoto, caption]) {
      element.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }
  }
}

cards.forEach((card, index) => {
  card.querySelector('.coffee-photo').addEventListener('click', () => {
    hideBackTop();
    showCoffee(index);
    viewer.showModal();
    viewer.scrollTop = 0;
  });
});

// 화면 하단 중앙에서 사진·문구·버튼을 피할 수 있는 여백만 사용합니다.
const protectedAreas = Array.from(document.querySelectorAll(
  '.hero, #menu-title, .coffee-photo, .coffee-card .coffee-copy > *, #memo, .visit section > *, footer > span'
)).reverse();
let hideTimer;
let scrollFrame;
let returningToTop = false;

function hideBackTop() {
  clearTimeout(hideTimer);
  backTop.classList.remove('is-visible');
}

function placeBackTop() {
  scrollFrame = 0;
  if (window.scrollY < 64 || returningToTop || document.querySelector('dialog[open]') || toggle.getAttribute('aria-expanded') === 'true') {
    hideBackTop();
    return;
  }

  const button = backTop.getBoundingClientRect();
  const gap = 6;
  const base = window.innerHeight - parseFloat(getComputedStyle(backTop).bottom);
  let bottom = base;
  for (const area of protectedAreas) {
    const rect = area.getBoundingClientRect();
    if (rect.right < button.left - gap || rect.left > button.right + gap) continue;
    if (rect.top < bottom + gap && rect.bottom > bottom - button.height - gap) {
      bottom = rect.top - gap;
    }
  }
  if (base - bottom > Math.min(110, window.innerHeight * .18)) {
    hideBackTop();
    return;
  }
  backTop.style.marginBottom = (base - bottom) + 'px';
  backTop.classList.add('is-visible');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (!backTop.matches(':focus-visible')) hideBackTop();
  }, 1800);
}

window.addEventListener('scroll', () => {
  if (window.scrollY <= 1) returningToTop = false;
  if (!scrollFrame) scrollFrame = requestAnimationFrame(placeBackTop);
}, { passive: true });
backTop.addEventListener('blur', hideBackTop);
backTop.addEventListener('click', () => {
  hideBackTop();
  returningToTop = true;
});
window.addEventListener('scrollend', () => { returningToTop = false; });

viewer.querySelector('.gallery-prev').addEventListener('click', () => showCoffee(currentIndex - 1));
viewer.querySelector('.gallery-next').addEventListener('click', () => showCoffee(currentIndex + 1));
viewer.querySelector('.gallery-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});

// Esc로 닫기와 원래 버튼으로 초점 복귀는 기본 대화상자 기능을 사용합니다.
viewer.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showCoffee(currentIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

// 이전 버전의 메모도 같은 저장 키에서 읽습니다.
const memoKey = 'port-diary.coffee-memo.v1';
const memoForm = document.querySelector('#memo-form');
const memoStatus = document.querySelector('#memo-status');
const cancelEdit = document.querySelector('#cancel-edit');
const saveLabel = document.querySelector('#save-label');
const memoList = document.querySelector('#memo-list');
const listStatus = document.querySelector('#list-status');
const deleteDialog = document.querySelector('#delete-dialog');
const nickname = document.querySelector('#nickname');
const drink = document.querySelector('#drink');
const quantity = document.querySelector('#quantity');
const pickup = document.querySelector('#pickup');
const fields = [nickname, drink, quantity, pickup];
const previewPhoto = document.querySelector('#memo-photo');
const coffees = new Map();
const won = amount => amount.toLocaleString('ko-KR') + '원';

// 갤러리와 메모에서 같은 메뉴명, 사진, 가격을 사용합니다.
for (const card of cards) {
  const name = card.querySelector('h3').textContent;
  const price = Number(card.querySelector('.coffee-copy span').textContent.replace(/[,원]/g, ''));
  const photo = card.querySelector('img');
  coffees.set(name, { price, photo });
  drink.add(new Option(name, name));
}

function memoProblem(field) {
  if (field === nickname) {
    if (!nickname.value.trim()) return '메모에 쓸 별명을 적어 주세요.';
    if (nickname.value.length > nickname.maxLength) return '별명은 20자 이내로 적어 주세요.';
  }
  if (field === drink && !coffees.has(drink.value)) return '마시고 싶은 메뉴를 골라 주세요.';
  if (field === quantity && (!/^\d+$/.test(quantity.value) || !quantity.validity.valid)) {
    return '수량은 1~10 사이의 정수로 입력해 주세요.';
  }
  if (field === pickup && !pickup.validity.valid) return '찾을 시간을 시와 분까지 입력해 주세요.';
  return '';
}

function checkMemoField(field) {
  const message = memoProblem(field);
  const atLimit = field === nickname && nickname.value.length === nickname.maxLength;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(field.id + '-error').textContent =
    message || (atLimit ? '별명은 최대 20자까지 입력할 수 있어요.' : '');
  return !message;
}

function updatePreview() {
  const coffee = coffees.get(drink.value);
  const count = memoProblem(quantity) ? null : quantity.valueAsNumber;
  document.querySelector('#name-count').textContent = nickname.value.length + ' / 20자';
  previewPhoto.hidden = !coffee;
  if (coffee) {
    previewPhoto.src = coffee.photo.src;
    previewPhoto.alt = coffee.photo.alt;
  } else {
    previewPhoto.removeAttribute('src');
    previewPhoto.alt = '';
  }
  document.querySelector('#memo-name').textContent = coffee ? drink.value : '선택한 메뉴';
  document.querySelector('#memo-price').textContent = coffee ? won(coffee.price) : '—';
  document.querySelector('#memo-quantity').textContent = count ? count + '개' : '—';
  document.querySelector('#memo-total').textContent = coffee && count ? won(coffee.price * count) : '—';
}

function editMemo(event) {
  if (event.isComposing) return;
  hideBackTop();
  checkMemoField(event.target);
  if (event.target === nickname) {
    document.querySelector('#name-count').textContent = nickname.value.length + ' / 20자';
  } else if (event.target !== pickup) {
    updatePreview();
  }
  memoStatus.textContent = editing ? '수정 내용을 저장하면 이 메모에 반영돼요.' : '';
}

nickname.addEventListener('compositionend', editMemo);
for (const field of fields) {
  field.addEventListener('input', editMemo);
  field.addEventListener('blur', () => checkMemoField(field));
}

let memos = [];
let snapshot;
let editing = null;
let draft = null;
let pendingDelete = null;
const recentlyDeleted = new Map();
const undoWindow = 10000;

function sameMemo(a, b) {
  return a.nickname.trim().normalize() === b.nickname.trim().normalize() &&
    a.drink === b.drink && a.quantity === b.quantity && a.pickup === b.pickup;
}

function validMemo(item) {
  return Number.isSafeInteger(item?.createdAt) && item.createdAt >= 0 &&
    typeof item.nickname === 'string' && item.nickname.trim() && item.nickname.length <= 20 &&
    coffees.has(item.drink) && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 10 &&
    typeof item.pickup === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.pickup);
}

function newestFirst(a, b) {
  return b.createdAt - a.createdAt;
}

function loadMemos() {
  try {
    const raw = localStorage.getItem(memoKey);
    const data = raw === null ? [] : JSON.parse(raw);
    // 옛 메모의 등록 시각은 알 수 없으므로 가장 앞선 시점으로 둡니다.
    const items = Array.isArray(data) ? data : [{ ...data, createdAt: 0 }];
    if (!items.every(validMemo) || new Set(items.map(item => item.createdAt)).size !== items.length) {
      throw new Error('저장 데이터 형식 오류');
    }
    snapshot = raw;
    memos = items.sort(newestFirst);
    renderMemos();
    return true;
  } catch {
    snapshot = undefined;
    document.querySelector('#empty-memos').hidden = true;
    listStatus.textContent = '저장 목록을 읽지 못했어요. 기존 데이터를 보호하기 위해 변경을 멈췄어요.';
    return false;
  }
}

// 쓰기 전 다른 탭의 변경을 확인하고, 실제 저장에 성공한 뒤에만 화면에 반영합니다.
function commitMemos(items, status) {
  try {
    if (snapshot === undefined || localStorage.getItem(memoKey) !== snapshot) {
      const loaded = loadMemos();
      status.textContent = loaded
        ? '목록이 바뀌어 다시 불러왔어요. 내용을 확인한 뒤 다시 시도해 주세요.'
        : '저장 목록을 읽을 수 없어 변경하지 못했어요. 브라우저의 저장 설정을 확인해 주세요.';
      return false;
    }
    const sorted = items.sort(newestFirst);
    const next = JSON.stringify(sorted);
    localStorage.setItem(memoKey, next);
    if (localStorage.getItem(memoKey) !== next) {
      loadMemos();
      status.textContent = '변경 결과가 달라졌어요. 최신 목록을 확인해 주세요.';
      return false;
    }
    snapshot = next;
    memos = sorted;
    return true;
  } catch {
    status.textContent = '변경 사항을 저장하지 못했어요. 브라우저의 저장 공간과 권한을 확인한 뒤 다시 시도해 주세요.';
    return false;
  }
}

function fillForm(values) {
  memoForm.reset();
  for (const field of fields) {
    if (values) field.value = values[field.id];
    field.removeAttribute('aria-invalid');
    document.getElementById(field.id + '-error').textContent = '';
  }
  updatePreview();
}

function startEdit(item) {
  if (!editing) draft = Object.fromEntries(fields.map(field => [field.id, field.value]));
  if (editing && editing !== item && !window.confirm('지금 수정 중인 내용을 취소하고 다른 메모를 불러올까요?')) return;
  editing = item;
  fillForm(item);
  cancelEdit.hidden = false;
  saveLabel.textContent = '수정 저장';
  memoStatus.textContent = '저장한 메모를 수정하고 있어요.';
  listStatus.textContent = '';
  renderMemos();
  nickname.focus({ preventScroll: true });
  memoForm.scrollIntoView({ block: 'start' });
}

function finishEdit() {
  editing = null;
  fillForm(draft);
  draft = null;
  cancelEdit.hidden = true;
  saveLabel.textContent = '메모 저장';
}

cancelEdit.addEventListener('click', () => {
  finishEdit();
  memoStatus.textContent = '수정을 취소했어요. 저장한 메모는 그대로예요.';
  renderMemos();
  nickname.focus();
});

memoForm.addEventListener('submit', event => {
  event.preventDefault();
  hideBackTop();
  const invalid = fields.filter(field => !checkMemoField(field));
  if (invalid.length) {
    memoStatus.textContent = '안내가 표시된 항목을 확인해 주세요.';
    invalid[0].focus();
    return;
  }
  const newestTime = Math.max(memos[0]?.createdAt ?? 0, ...recentlyDeleted.keys());
  const item = {
    nickname: nickname.value.trim(),
    drink: drink.value,
    quantity: quantity.valueAsNumber,
    pickup: pickup.value,
    createdAt: editing?.createdAt ?? Math.max(Date.now(), newestTime + 1)
  };
  const original = memos.find(entry => entry.createdAt === item.createdAt);
  if (editing && (!original || !sameMemo(original, editing))) {
    memoStatus.textContent = '수정하던 메모가 변경되었어요. 수정을 취소하고 목록에서 다시 선택해 주세요.';
  } else if (memos.some(entry => entry !== original && sameMemo(entry, item))) {
    memoStatus.textContent = '별명, 메뉴, 수량, 찾을 시간이 같은 메모가 이미 있어요.';
  } else {
    const next = editing ? memos.map(entry => entry === original ? item : entry) : [item, ...memos];
    if (commitMemos(next, memoStatus)) {
      memoStatus.textContent = editing ? '수정 내용을 저장했어요.' : '메모를 저장했어요. 실제 예약이나 결제는 진행되지 않았어요.';
      finishEdit();
      listStatus.textContent = '';
      renderMemos();
      const submit = memoForm.querySelector('[type="submit"]');
      submit.disabled = true;
      setTimeout(() => { submit.disabled = false; }, 500);
    }
  }
  memoStatus.scrollIntoView({ block: 'nearest' });
});

function makeCard(item) {
  const card = document.querySelector('#memo-card-template').content.firstElementChild.cloneNode(true);
  const coffee = coffees.get(item.drink);
  card.querySelector('img').src = coffee.photo.src;
  card.querySelector('h4').textContent = item.drink;
  card.querySelector('.saved-price').textContent = won(coffee.price) + ' × ' + item.quantity + '개';
  card.querySelector('.saved-nickname').textContent = item.nickname;
  card.querySelector('.saved-pickup').textContent = item.pickup;
  card.querySelector('.saved-total').textContent = won(coffee.price * item.quantity);
  return card;
}

function actionButton(label, className, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

function renderMemos() {
  hideBackTop();
  document.querySelector('#memo-count').textContent = memos.length + '건';
  document.querySelector('#empty-memos').hidden = memos.length > 0 || snapshot === undefined;
  const content = document.createDocumentFragment();
  const removed = [...recentlyDeleted.values()].map(entry => entry.item);
  for (const item of [...memos, ...removed].sort(newestFirst)) {
    const undo = recentlyDeleted.get(item.createdAt);
    if (undo && undo.item === item) {
      content.append(undo.node);
      continue;
    }
    const card = makeCard(item);
    card.dataset.created = item.createdAt;
    const active = editing?.createdAt === item.createdAt;
    card.classList.toggle('editing', active);
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const edit = actionButton(active ? '수정 중' : '수정', 'edit-memo', () => {
      if (active) nickname.focus();
      else startEdit(item);
    });
    const remove = actionButton('삭제', 'delete-memo', () => {
      pendingDelete = item;
      document.querySelector('#delete-details').replaceChildren(makeCard(item));
      hideBackTop();
      deleteDialog.showModal();
    });
    for (const button of [edit, remove]) {
      button.setAttribute('aria-label', item.nickname + ' ' + item.pickup + ' ' + item.drink + ' ' + button.textContent);
    }
    actions.append(edit, remove);
    card.append(actions);
    content.append(card);
  }
  memoList.replaceChildren(content);
  markSection();
}

function undoDelete(id) {
  const entry = recentlyDeleted.get(id);
  if (!entry || Date.now() >= entry.deadline) return;
  if (memos.some(current => current.createdAt === id || sameMemo(current, entry.item))) {
    entry.note.textContent = '같은 메모가 이미 있어요.';
    return;
  }
  if (!commitMemos([...memos, entry.item], entry.note)) return;
  clearTimeout(entry.timer);
  recentlyDeleted.delete(id);
  renderMemos();
  listStatus.textContent = '삭제를 취소하고 원래 등록 순서로 되돌렸어요.';
  memoList.querySelector('[data-created="' + id + '"] .edit-memo')?.focus();
}

// 삭제는 즉시 저장하고, 복구용 사본은 이 화면의 메모리에만 10초간 둡니다.
function offerUndo(item) {
  const node = document.createElement('div');
  node.className = 'undo-card';
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.textContent = item.nickname + ' · ' + item.drink + ' ' + item.quantity + '개 메모를 삭제했어요.';
  const undo = actionButton('실행 취소 ', 'undo-delete', () => undoDelete(item.createdAt));
  const countdown = document.createElement('span');
  countdown.setAttribute('aria-hidden', 'true');
  undo.setAttribute('aria-label', item.nickname + ' ' + item.drink + ' 삭제 실행 취소');
  undo.append(countdown);
  node.append(note, undo);
  const entry = { item, node, note, deadline: Date.now() + undoWindow };
  recentlyDeleted.set(item.createdAt, entry);
  function tick() {
    const left = entry.deadline - Date.now();
    if (left <= 0) {
      recentlyDeleted.delete(item.createdAt);
      if (document.activeElement === undo) document.querySelector('#saved-title').focus({ preventScroll: true });
      node.remove();
      return;
    }
    countdown.textContent = '(' + Math.ceil(left / 1000) + '초)';
    entry.timer = setTimeout(tick, Math.min(left, 1000));
  }
  tick();
  return undo;
}

document.querySelector('#keep-memo').addEventListener('click', () => deleteDialog.close());
deleteDialog.addEventListener('close', () => { pendingDelete = null; });
document.querySelector('#confirm-delete').addEventListener('click', () => {
  const item = pendingDelete;
  if (!item) return;
  deleteDialog.close();
  if (!memos.includes(item)) {
    listStatus.textContent = '목록이 변경되었어요. 삭제할 메모를 다시 확인해 주세요.';
  } else if (commitMemos(memos.filter(entry => entry !== item), listStatus)) {
    if (editing?.createdAt === item.createdAt) finishEdit();
    memoStatus.textContent = '';
    listStatus.textContent = '';
    const undo = offerUndo(item);
    renderMemos();
    undo.focus();
    return;
  }
  listStatus.scrollIntoView({ block: 'nearest' });
});

window.addEventListener('storage', event => {
  if (event.key !== memoKey && event.key !== null) return;
  if (loadMemos()) listStatus.textContent = '다른 탭에서 변경한 메모 목록을 불러왔어요.';
});

loadMemos();
updatePreview();
memoForm.querySelector('[type="submit"]').disabled = false;
