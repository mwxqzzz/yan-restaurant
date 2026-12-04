'use strict';

const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = window.YAN_MENU;
const cycle = (value, size) => ((value % size) + size) % size;

const header = one('.site-header');
const nav = one('.main-nav');
const navToggle = one('.nav-toggle');
function setNavigation(open) {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open);
  navToggle.setAttribute('aria-label', open ? 'Закрыть навигацию' : 'Открыть навигацию');
  one('use', navToggle).setAttribute('href', open ? '#close' : '#open-nav');
}
navToggle.addEventListener('click', () => setNavigation(!nav.classList.contains('open')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setNavigation(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setNavigation(false);
    navToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setNavigation(false);
});

const hero = one('.hero');
const heroImage = one('.hero-art img');
const parallaxMedia = all('.gallery-item, .occasion-grid article, .last-call');
const quickAccess = one('.quick-access');
const headerSections = all('main > section');
const bookingSection = one('#booking');
let scrubAssembly = () => {};
function updateScroll() {
  const headerLine = header.offsetHeight * .56;
  const currentSection = headerSections.find(section => section.getBoundingClientRect().bottom > headerLine);
  header.classList.toggle('over-light', !!currentSection?.classList.contains('light'));
  const bookingBounds = bookingSection.getBoundingClientRect();
  const overMobileForm = innerWidth <= 760 && bookingBounds.top < innerHeight * .7 && bookingBounds.bottom > innerHeight * .5;
  const showQuickAccess = (scrollY > hero.offsetHeight * .63 && !overMobileForm) || quickAccess.open;
  quickAccess.classList.toggle('arrived', showQuickAccess);
  quickAccess.inert = !showQuickAccess && !quickAccess.contains(document.activeElement);
  if (!reducedMotion.matches) {
    heroImage.style.translate = `0 ${Math.min(scrollY * .12, 75)}px`;
    parallaxMedia.forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const progress = (rect.top + rect.height / 2) / innerHeight - .5;
      element.style.setProperty('--parallax-y', `${Math.max(-14, Math.min(14, progress * -24))}px`);
    });
  } else {
    heroImage.style.translate = '';
  }
  scrubAssembly();
}
let scrollScheduled = false;
addEventListener('scroll', () => {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(() => {
    scrollScheduled = false;
    updateScroll();
  });
}, {passive: true});
addEventListener('resize', updateScroll, {passive: true});
updateScroll();

if ('IntersectionObserver' in window) {
  document.body.classList.add('motion-ready');
  all('.section-head, .booking-copy, .signature-copy, .location-copy, .about-grid, .last-call .wrap, .hero-meta, .footer-main, .footer-bottom')
    .forEach(container => {
      container.classList.remove('reveal');
      Array.from(container.children).forEach((element, index) => {
        element.classList.add('reveal');
        element.style.setProperty('--reveal-delay', Math.min(index * 65, 215) + 'ms');
      });
    });
  all('.menu-tools > *, .featured-actions, .dish-stage, .dish-details, .faq details, .map-wrap, .booking-timeline li')
    .forEach(element => element.classList.add('reveal'));
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    });
  }, {rootMargin: '0px 0px 10px'});
  all('.reveal').forEach(element => revealObserver.observe(element));
  const navigationObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const link = one(`.main-nav a[href="#${entry.target.id}"]`);
      link.classList.toggle('is-active', entry.isIntersecting);
    });
  }, {rootMargin: '-22% 0px -55%'});
  all('.main-nav a').forEach(link => navigationObserver.observe(one(link.getAttribute('href'))));
}


const stage = one('#dish-stage');
const plates = all('.plate', stage);
const featured = ['wok', 'dimsum', 'rolls', 'fish', 'dessert'].map(id => menu.find(group => group.id === id).dishes[0]);
const dishDetails = one('.dish-details');
const pagination = one('.dish-pagination');
let dishPosition = 0;
let dishTarget = 0;
let dishFrame;
let dishCopyAnimation;
let activeDish = 0;
let drag;

const dishSelectors = featured.map((dish, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', dish.name);
  button.addEventListener('click', () => chooseDish(index));
  pagination.append(button);
  plates[index].addEventListener('click', () => chooseDish(index));
  return button;
});

function paintDishes() {
  const {clientWidth: width, clientHeight: height} = stage;
  plates.forEach((plate, index) => {
    const angle = (index - dishPosition) * 2 * Math.PI / plates.length;
    const depth = (1 + Math.cos(angle)) / 2;
    const x = width * (.5 + .37 * Math.sin(angle));
    const y = height * (.17 + .45 * depth);
    plate.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${.37 + .63 * depth}) rotate(${Math.sin(angle) * 15}deg)`;
    plate.style.setProperty('--plate-depth', depth);
    plate.style.zIndex = Math.round(depth * 100);
    plate.classList.add('positioned');
  });
}

function chooseDish(index, immediate = false) {
  const size = plates.length;
  const step = cycle(index - dishTarget + Math.floor(size / 2), size) - Math.floor(size / 2);
  dishTarget += step;
  activeDish = cycle(dishTarget, size);
  const dish = featured[activeDish];
  plates.forEach((plate, i) => {
    if (i === activeDish) plate.setAttribute('aria-current', 'true');
    else plate.removeAttribute('aria-current');
    dishSelectors[i].setAttribute('aria-pressed', i === activeDish);
  });
  const updateCopy = () => {
    one('#dish-name').textContent = dish.name;
    one('#dish-description').textContent = dish.description;
    one('#dish-price').textContent = dish.price + ' BYN';
  };
  const animate = !immediate && !reducedMotion.matches;
  dishCopyAnimation?.cancel();
  if (animate && step) {
    dishCopyAnimation = dishDetails.animate([{opacity: getComputedStyle(dishDetails).opacity}, {opacity: 0, translate: '0 6px'}], {duration: 150, fill: 'forwards'});
    dishCopyAnimation.onfinish = () => {
      dishCopyAnimation.cancel();
      updateCopy();
      dishCopyAnimation = dishDetails.animate([{opacity: 0, translate: '0 7px'}, {opacity: 1, translate: 'none'}], {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'});
    };
  } else {
    updateCopy();
  }

  cancelAnimationFrame(dishFrame);
  if (!animate) {
    dishPosition = dishTarget;
    paintDishes();
    return;
  }
  const origin = dishPosition;
  const started = performance.now();
  const turn = time => {
    const progress = Math.min(1, (time - started) / 830);
    dishPosition = origin + (dishTarget - origin) * (1 - (1 - progress) ** 4);
    paintDishes();
    if (progress < 1) dishFrame = requestAnimationFrame(turn);
  };
  dishFrame = requestAnimationFrame(turn);
}

stage.addEventListener('keydown', event => {
  const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
  if (!step) return;
  event.preventDefault();
  chooseDish(activeDish + step);
  plates[activeDish].focus({preventScroll: true});
});
stage.addEventListener('dragstart', event => event.preventDefault());
stage.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, position: dishPosition, target: dishTarget, moved: false};
});
stage.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const distance = event.clientX - drag.x;
  if (!drag.moved) {
    if (Math.abs(distance) < 9 || Math.abs(distance) < Math.abs(event.clientY - drag.y)) return;
    drag.moved = true;
    drag.position = dishPosition;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    cancelAnimationFrame(dishFrame);
  }
  if (reducedMotion.matches) return;
  dishPosition = drag.position - distance / (stage.clientWidth * .34);
  paintDishes();
});
function settleDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  if (drag.moved) {
    const distance = event.clientX - drag.x;
    const step = Math.min(2, Math.round(Math.abs(distance) / (stage.clientWidth * .34)));
    const destination = event.type === 'pointerup' && Math.abs(distance) > 26
      ? drag.target - Math.sign(distance) * Math.max(1, step) : drag.target;
    chooseDish(destination);
    stage.classList.remove('dragging');
  }
  drag = null;
}
stage.addEventListener('pointerup', settleDrag);
stage.addEventListener('pointercancel', settleDrag);
new ResizeObserver(paintDishes).observe(stage);
chooseDish(0, true);

const assembly = one('#assembly');
const signature = one('.signature');
const signatureScene = one('.signature-grid', signature);
const replay = one('#replay');
const ingredients = all('.ingredient', assembly);
const ingredientLabels = all('.ingredient-label', assembly);
const completeDish = one('.assembled', assembly);
const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
let assemblyTarget = 0;
let assemblyProgress = 0;
let assemblyFrame;
let assemblySize = 0;
let replaying = false;
let replayedAt;
let lastAssemblyFrame = 0;

function paintAssembly(progress) {
  const plateFill = smooth(.71, .98, progress);
  completeDish.style.opacity = plateFill;
  ingredientLabels.forEach(label => {
    label.style.opacity = smooth(.05, .19, progress) * (1 - smooth(.26, .43, progress));
  });
  ingredients.forEach((ingredient, index) => {
    const start = index * .022;
    const travel = Math.min(1, Math.max(0, (progress - start) / (.92 - start)));
    const landing = smooth(.49, 1, travel);
    const radius = assemblySize * ((.50 - .1 * smooth(0, .34, travel)) * (1 - landing) + .075 * landing);
    const angle = -2.75 + index * Math.PI / 3 + (Math.PI * 2.15) * smooth(.08, 1, travel);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * .62 - assemblySize * .06 * (1 - landing);
    const angleOffset = (index - 2.5) * 19 + travel * 150;
    const scale = .68 + smooth(0, .30, travel) * .44 - landing * .50;
    ingredient.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angleOffset}deg) scale(${scale})`;
    ingredient.style.opacity = smooth(0, .25, travel) * (1 - smooth(.71, 1, progress));
  });
}
function easeAssembly(time) {
  const delta = lastAssemblyFrame ? Math.min(48, time - lastAssemblyFrame) : 16;
  lastAssemblyFrame = time;
  const distance = assemblyTarget - assemblyProgress;
  assemblyProgress = Math.abs(distance) < .0015 ? assemblyTarget : assemblyProgress + distance * (1 - Math.exp(-delta / 100));
  paintAssembly(assemblyProgress);
  assemblyFrame = assemblyProgress === assemblyTarget ? 0 : requestAnimationFrame(easeAssembly);
}
scrubAssembly = () => {
  if (reducedMotion.matches || replaying || (replayedAt !== undefined && Math.abs(replayedAt - scrollY) < 30)) return;
  replayedAt = undefined;
  const rect = signature.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  const travel = Math.max(1, rect.height - signatureScene.offsetHeight);
  assemblyTarget = Math.max(0, Math.min(1, (header.offsetHeight - rect.top) / travel));
  if (!assemblyFrame) {
    lastAssemblyFrame = 0;
    assemblyFrame = requestAnimationFrame(easeAssembly);
  }
};

replay.addEventListener('click', () => {
  cancelAnimationFrame(assemblyFrame);
  replaying = true;
  replay.disabled = true;
  const previous = assemblyProgress;
  const start = performance.now();
  const frame = time => {
    const elapsed = time - start;
    assemblyProgress = elapsed < 420 ? previous * (1 - smooth(0, 420, elapsed)) : Math.min(1, (elapsed - 420) / 3500);
    paintAssembly(assemblyProgress);
    if (assemblyProgress < 1 || elapsed < 420) {
      assemblyFrame = requestAnimationFrame(frame);
      return;
    }
    assemblyFrame = 0;
    replayedAt = scrollY;
    replaying = false;
    replay.disabled = false;
  };
  assemblyFrame = requestAnimationFrame(frame);
});
function updateAnimationPreference() {
  cancelAnimationFrame(assemblyFrame);
  assemblyFrame = 0;
  replaying = false;
  replay.disabled = false;
  replay.hidden = reducedMotion.matches;
  signature.classList.toggle('scrubbed', !reducedMotion.matches);
  if (reducedMotion.matches) paintAssembly(1);
  else {
    paintAssembly(assemblyProgress);
    scrubAssembly();
  }
}
new ResizeObserver(() => {
  assemblySize = assembly.clientWidth;
  if (!reducedMotion.matches) paintAssembly(assemblyProgress);
  scrubAssembly();
}).observe(assembly);
reducedMotion.addEventListener('change', updateAnimationPreference);
updateAnimationPreference();

const menuTabs = one('#menu-categories');
const search = one('#menu-search');
const menuResults = one('#menu-results');
let selectedCategory = 'all';
let fullMenu = false;
let menuHeightAnimation;
const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();

function makeSlidingChoice(group, selected) {
  const indicator = document.createElement('span');
  indicator.className = 'choice-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  group.prepend(indicator);
  const move = () => {
    const item = selected();
    indicator.classList.toggle('placed', !!item?.offsetWidth);
    if (!item?.offsetWidth) return;
    indicator.style.width = item.offsetWidth + 'px';
    indicator.style.height = item.offsetHeight + 'px';
    indicator.style.transform = `translate(${item.offsetLeft}px, ${item.offsetTop}px)`;
  };
  new ResizeObserver(move).observe(group);
  return move;
}

function renderMenu(animate = false) {
  const query = normalize(search.value).split(/\s+/).filter(Boolean);
  const categories = menu.filter(group => selectedCategory === 'all' || selectedCategory === group.id);
  const limited = !fullMenu && selectedCategory === 'all' && !query.length;
  const results = document.createDocumentFragment();
  let matchCount = 0;
  const groupsToShow = limited ? categories.slice(0, 3) : categories;
  groupsToShow.forEach(group => {
    const matching = group.dishes.filter(dish => {
      const searchable = normalize(`${group.title} ${group.keywords ?? ''} ${dish.name} ${dish.description}`);
      return query.every(term => searchable.includes(term));
    });
    if (!matching.length) return;
    matchCount += matching.length;
    const section = document.createElement('section');
    section.className = 'menu-group';
    const title = document.createElement('h3');
    title.textContent = group.title;
    const list = document.createElement('div');
    list.className = 'menu-items';
    (limited ? matching.slice(0, 2) : matching).forEach(dish => {
      const row = document.createElement('article');
      row.className = 'menu-entry';
      const name = document.createElement('strong');
      name.textContent = dish.name;
      const price = document.createElement('span');
      price.className = 'price';
      price.textContent = `${dish.price} BYN`;
      const description = document.createElement('p');
      description.textContent = dish.description;
      row.append(name, price, description);
      list.append(row);
    });
    section.append(title, list);
    results.append(section);
  });
  if (!matchCount) {
    const empty = document.createElement('p');
    empty.className = 'empty-results';
    empty.textContent = 'Ничего не нашлось. Попробуйте другое слово или выберите «Все блюда»';
    results.append(empty);
  }
  if (selectedCategory === 'all' && !query.length) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'button light-outline menu-more';
    more.textContent = limited ? 'Показать все блюда' : 'Свернуть список';
    more.addEventListener('click', () => {
      fullMenu = limited;
      const content = renderMenu(true);
      one('.menu-more', content).focus({preventScroll: true});
      if (fullMenu) all('.menu-group', content)[3]?.scrollIntoView({block: 'nearest'});
      else one('#menu').scrollIntoView();
    });
    results.append(more);
  }
  const incoming = document.createElement('div');
  incoming.className = 'menu-content';
  incoming.append(results);
  const outgoing = one('.menu-content:not(.menu-outgoing)', menuResults);
  animate = animate && outgoing && !reducedMotion.matches;
  const oldHeight = menuResults.getBoundingClientRect().height;
  menuHeightAnimation?.cancel();
  if (!animate) {
    menuResults.replaceChildren(incoming);
    return incoming;
  }
  all('.menu-outgoing', menuResults).forEach(element => element.remove());
  outgoing.classList.add('menu-outgoing');
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.inert = true;
  menuResults.append(incoming);
  outgoing.animate([{opacity: getComputedStyle(outgoing).opacity}, {opacity: 0, translate: '0 -5px'}], {duration: 215, easing: 'ease-in', fill: 'forwards'}).onfinish = () => outgoing.remove();
  [...incoming.children].forEach((element, index) => {
    element.animate([{opacity: 0, translate: '0 11px'}, {opacity: 1, translate: 'none'}],
      {duration: 410, delay: 75 + Math.min(45 * index, 175), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'});
  });
  menuHeightAnimation = menuResults.animate([{height: oldHeight + 'px'}, {height: menuResults.offsetHeight + 'px'}],
    {duration: 470, easing: 'cubic-bezier(.22,1,.36,1)'});
  return incoming;
}

const moveMenuIndicator = makeSlidingChoice(menuTabs, () => one('button[aria-pressed="true"]', menuTabs));
[{id: 'all', title: 'Все блюда'}, ...menu].forEach(group => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = group.title;
  button.setAttribute('aria-pressed', group.id === selectedCategory);
  button.addEventListener('click', () => {
    if (selectedCategory === group.id) return;
    selectedCategory = group.id;
    all('button', menuTabs).forEach(tab => tab.setAttribute('aria-pressed', tab === button));
    moveMenuIndicator();
    renderMenu(true);
  });
  menuTabs.append(button);
});
search.addEventListener('input', () => renderMenu(true));
moveMenuIndicator();
renderMenu();

const photos = all('.gallery-item');
const photoDialog = one('#photo-dialog');
let currentPhoto = 0;
let photoOpener;
function displayPhoto(index) {
  currentPhoto = cycle(index, photos.length);
  const source = one('img', photos[currentPhoto]);
  const image = one('.dialog-inner>img', photoDialog);
  image.src = source.src;
  image.alt = source.alt;
  if (!reducedMotion.matches) image.animate([{opacity: .55}, {opacity: 1}], {duration: 470, easing: 'ease-out'});
  one('.dialog-bar p', photoDialog).textContent = one('span', photos[currentPhoto]).firstChild.textContent.trim();
}
photos.forEach((button, index) => button.addEventListener('click', () => {
  photoOpener = button;
  displayPhoto(index);
  photoDialog.showModal();
}));
all('[data-photo-step]').forEach(button => button.addEventListener('click', () => displayPhoto(currentPhoto + Number(button.dataset.photoStep))));
one('.dialog-close').addEventListener('click', () => photoDialog.close());
photoDialog.addEventListener('click', event => {
  if (event.target === photoDialog) photoDialog.close();
});
photoDialog.addEventListener('close', () => photoOpener?.focus());
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') displayPhoto(currentPhoto - 1);
  if (event.key === 'ArrowRight') displayPhoto(currentPhoto + 1);
});


const reviews = [
  {name: 'Анна К.', avatar: 'avatar-1.webp', rating: 5, occasion: 'Ужин вдвоём', quote: 'Вок с уткой взяли на двоих и заказали ещё один', extra: 'Сели у окна. Димсамы принесли первыми, и хорошо, что взяли две порции. В следующий раз придём на террасу'},
  {name: 'Дмитрий С.', avatar: 'avatar-2.webp', rating: 5, occasion: 'Встреча с друзьями', quote: 'За димсамами с креветкой я бы вернулся', extra: 'Пришли после прогулки по набережной. Заказали димсамы на всех и улун. К чаю охотно доливали горячую воду'},
  {name: 'Мария Л.', avatar: 'avatar-3.webp', rating: 5, occasion: 'Семейный ужин', quote: 'Редкое место, где за столом удобно говорить', extra: 'Зашли с семьёй в воскресенье. Ребёнку сразу принесли стульчик, а нам подсказали, какие блюда можно заказать без острого соуса'},
  {name: 'Илья М.', rating: 4, occasion: 'Вечер на террасе', quote: 'На террасе хорошо даже после заката', extra: 'Заказали сибаса с имбирём и чай. Сибас понравился, а снаружи под вечер стало прохладно'},
  {name: 'Вера Н.', rating: 5, occasion: 'Чай и десерт', quote: 'К кунжутным шарикам отлично подошёл жасминовый чай', extra: 'Заглянули за десертом. Шарики принесли тёплыми, внутри был чёрный кунжут, а тесто осталось хрустящим'}
];
const reviewTrack = one('#review-track');
const reviewDialog = one('#review-dialog');
const reviewsToggle = one('#reviews-toggle');
const reviewsSection = reviewTrack.closest('section');
let reviewOpener;
let reviewsPaused = false;
let reviewDirection = 1;
let lastReviewInput = 0;
let reviewsVisible = false;

function setRating(element, rating) {
  element.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  element.setAttribute('aria-label', rating + ' из 5 звёзд');
}
function displayReview(review, opener) {
  reviewOpener = opener;
  const avatar = one('img', reviewDialog);
  avatar.hidden = !review.avatar;
  if (review.avatar) avatar.src = 'assets/' + review.avatar;
  one('#review-dialog-name').textContent = review.name;
  setRating(one('.stars', reviewDialog), review.rating);
  one('blockquote', reviewDialog).textContent = '«' + review.quote + '»';
  one('p', reviewDialog).textContent = review.extra;
  reviewDialog.showModal();
}
reviews.forEach(review => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'review-card';
  card.setAttribute('aria-haspopup', 'dialog');
  card.innerHTML = `<span class="review-person">${review.avatar
    ? `<img src="assets/${review.avatar}" alt="" width="48" height="48" loading="lazy">`
    : `<span class="review-initial" aria-hidden="true">${review.name[0]}</span>`
  }<strong>${review.name}</strong><span class="stars"></span></span><span class="review-occasion">${review.occasion}</span><span class="review-quote">«${review.quote}»</span><span class="review-read">Читать отзыв <svg aria-hidden="true"><use href="#right"/></svg></span>`;
  setRating(one('.stars', card), review.rating);
  card.addEventListener('click', () => displayReview(review, card));
  reviewTrack.append(card);
});
const reviewCards = all('.review-card', reviewTrack);
function slideReviews(direction) {
  const step = reviewCards[1].offsetLeft - reviewCards[0].offsetLeft;
  const maximum = reviewTrack.scrollWidth - reviewTrack.clientWidth;
  const left = reviewTrack.scrollLeft;
  const target = direction > 0
    ? (left >= maximum - 4 ? 0 : Math.min(maximum, left + step))
    : (left <= 4 ? maximum : Math.max(0, left - step));
  reviewTrack.scrollTo({left: target, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
}
all('[data-review-step]').forEach(button => button.addEventListener('click', () => {
  lastReviewInput = Date.now();
  slideReviews(Number(button.dataset.reviewStep));
}));
['pointerdown', 'wheel', 'keydown'].forEach(type => reviewTrack.addEventListener(type, () => {
  lastReviewInput = Date.now();
}, {passive: true}));
function updateReviewsToggle() {
  reviewsToggle.hidden = reducedMotion.matches;
  reviewsToggle.setAttribute('aria-label', reviewsPaused ? 'Запустить прокрутку отзывов' : 'Приостановить прокрутку отзывов');
  one('use', reviewsToggle).setAttribute('href', reviewsPaused ? '#play' : '#pause');
}
reviewsToggle.addEventListener('click', () => {
  reviewsPaused = !reviewsPaused;
  updateReviewsToggle();
});
reducedMotion.addEventListener('change', updateReviewsToggle);
updateReviewsToggle();
new IntersectionObserver(([entry]) => { reviewsVisible = entry.isIntersecting; }).observe(reviewTrack);
setInterval(() => {
  if (!reviewsVisible || reviewsPaused || reducedMotion.matches || document.hidden || reviewDialog.open ||
      reviewsSection.matches(':hover') || reviewsSection.contains(document.activeElement) || Date.now() - lastReviewInput < 7500) return;
  if (reviewTrack.scrollLeft >= reviewTrack.scrollWidth - reviewTrack.clientWidth - 4) reviewDirection = -1;
  if (reviewTrack.scrollLeft <= 4) reviewDirection = 1;
  slideReviews(reviewDirection);
}, 5150);

one('.review-close', reviewDialog).addEventListener('click', () => reviewDialog.close());
reviewDialog.addEventListener('click', event => {
  if (event.target === reviewDialog) {
    const rect = reviewDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) reviewDialog.close();
  }
});
reviewDialog.addEventListener('close', () => reviewOpener?.focus({preventScroll: true}));

all('.faq details').forEach(disclosure => {
  const answer = one('p', disclosure);
  const panel = document.createElement('div');
  panel.className = 'faq-answer';
  answer.before(panel);
  panel.append(answer);
  let animation;
  let expanded = disclosure.open;
  one('summary', disclosure).addEventListener('click', event => {
    if (reducedMotion.matches) return;
    event.preventDefault();
    expanded = animation ? !expanded : !disclosure.open;
    const height = disclosure.open ? panel.getBoundingClientRect().height : 0;
    const opacity = disclosure.open ? getComputedStyle(panel).opacity : 0;
    animation?.cancel();
    disclosure.open = true;
    animation = panel.animate([{height: height + 'px', opacity}, {height: (expanded ? answer.offsetHeight : 0) + 'px', opacity: expanded ? 1 : 0}],
      {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'});
    animation.onfinish = () => {
      disclosure.open = expanded;
      animation = null;
    };
  });
  reducedMotion.addEventListener('change', event => {
    if (!event.matches || !animation) return;
    animation.cancel();
    animation = null;
    disclosure.open = expanded;
  });
});

reducedMotion.addEventListener('change', event => {
  updateScroll();
  if (!event.matches) return;
  chooseDish(activeDish, true);
  all('.menu-outgoing', menuResults).forEach(element => element.remove());
  menuResults.getAnimations({subtree: true}).forEach(animation => animation.finish());
});
all('a', quickAccess).forEach(link => link.addEventListener('click', () => { quickAccess.open = false; }));
quickAccess.addEventListener('toggle', updateScroll);
quickAccess.addEventListener('keydown', event => {
  if (event.key === 'Escape' && quickAccess.open) {
    quickAccess.open = false;
    one('summary', quickAccess).focus();
  }
});
