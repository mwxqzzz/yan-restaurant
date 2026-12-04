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
let scrubAssembly = () => {};
function updateScroll() {
  header.classList.toggle('is-fixed', scrollY > hero.offsetHeight - 75);
  if (scrollY < hero.offsetHeight && !reducedMotion.matches) {
    heroImage.style.translate = `0 ${Math.min(scrollY * .12, 75)}px`;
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
updateScroll();

if ('IntersectionObserver' in window) {
  document.body.classList.add('motion-ready');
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

const featured = ['wok', 'dimsum', 'rolls'].map(id => menu.find(group => group.id === id).dishes[0]);
const stage = one('#dish-stage');
const featuredSection = one('#featured');
const plates = featured.map((_, index) => one(`[data-dish="${index}"]`));
const dishDetails = one('.dish-details');
const dishToggle = one('#dish-toggle');
let activeDish = 0;
let dishPosition = 0;
let dishTarget = 0;
let dishFrame;
let featuredVisible = false;
let paused = reducedMotion.matches;
let nextDishAt = 0;

function paintDishes(position) {
  plates.forEach((plate, index) => {
    const angle = (90 + (position - index) * 120) * Math.PI / 180;
    const depth = (1 + Math.sin(angle)) / 2;
    const x = stage.clientWidth * (.5 + .36 * Math.cos(angle));
    const y = stage.clientHeight * (.37 + .26 * Math.sin(angle));
    plate.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${.45 + .55 * depth}) rotate(${Math.cos(angle) * 17}deg)`;
    plate.style.zIndex = Math.round(depth * 10);
    plate.classList.add('positioned');
  });
}

function selectDish(step, automatic = false) {
  dishTarget += step;
  activeDish = cycle(dishTarget, featured.length);
  const dish = featured[activeDish];
  dishDetails.setAttribute('aria-live', automatic ? 'off' : 'polite');
  one('#dish-name').textContent = dish.name;
  one('#dish-description').textContent = dish.description;
  one('#dish-price').textContent = `${dish.price} BYN`;
  plates.forEach((plate, index) => {
    if (index === activeDish) plate.setAttribute('aria-current', 'true');
    else plate.removeAttribute('aria-current');
  });
  if (!reducedMotion.matches) {
    dishDetails.animate([{opacity: .25, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}], {duration: 420, easing: 'ease-out'});
  }

  cancelAnimationFrame(dishFrame);
  const origin = dishPosition;
  const started = performance.now();
  if (reducedMotion.matches) {
    dishPosition = dishTarget;
    paintDishes(dishPosition);
  } else {
    const turn = time => {
      const progress = Math.min((time - started) / 820, 1);
      const easing = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      dishPosition = origin + (dishTarget - origin) * easing;
      paintDishes(dishPosition);
      if (progress < 1) dishFrame = requestAnimationFrame(turn);
    };
    dishFrame = requestAnimationFrame(turn);
  }
  nextDishAt = performance.now() + (automatic ? 5000 : 9000);
}

function updateDishToggle() {
  dishToggle.setAttribute('aria-label', paused ? 'Запустить смену блюд' : 'Приостановить смену блюд');
  one('use', dishToggle).setAttribute('href', paused ? '#play' : '#pause');
}

all('[data-dish-step]').forEach(button => button.addEventListener('click', () => selectDish(Number(button.dataset.dishStep))));
plates.forEach((plate, index) => plate.addEventListener('click', () => {
  const distance = cycle(index - activeDish, featured.length);
  if (distance) selectDish(distance === 1 ? 1 : -1);
}));
dishToggle.addEventListener('click', () => {
  paused = !paused;
  nextDishAt = performance.now() + 1850;
  updateDishToggle();
});
reducedMotion.addEventListener('change', event => {
  paused = event.matches;
  heroImage.style.translate = '';
  updateDishToggle();
});
let touchStart;
stage.addEventListener('touchstart', event => {
  touchStart = [event.changedTouches[0].clientX, event.changedTouches[0].clientY];
}, {passive: true});
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const x = event.changedTouches[0].clientX - touchStart[0];
  const y = event.changedTouches[0].clientY - touchStart[1];
  if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y)) selectDish(x < 0 ? 1 : -1);
  touchStart = null;
}, {passive: true});
addEventListener('resize', () => paintDishes(dishPosition), {passive: true});
paintDishes(dishPosition);
updateDishToggle();

const assembly = one('#assembly');
const replay = one('#replay');
const assemblyDuration = 3800;
let assemblyAnimations = [];
let replayTimer;
let replaying = false;
let replayedAt;

function seekAssembly(time) {
  assemblyAnimations.forEach(animation => { animation.currentTime = time; });
}
function prepareAssembly() {
  if (reducedMotion.matches || assemblyAnimations.length) return;
  assembly.classList.add('playing', 'scrubbed');
  assemblyAnimations = assembly.getAnimations({subtree: true});
  scrubAssembly();
}
scrubAssembly = () => {
  if (replaying || !assemblyAnimations.length) return;
  const rect = assembly.getBoundingClientRect();
  const travel = Math.min(innerHeight * .54, rect.height + 115);
  const progress = Math.max(0, Math.min(1, (innerHeight * .89 - rect.top) / travel));
  if (replayedAt !== undefined && Math.abs(replayedAt - scrollY) < 130) return;
  replayedAt = undefined;
  seekAssembly(assemblyDuration * progress);
};
function playAssembly() {
  prepareAssembly();
  if (!assemblyAnimations.length) return;
  clearTimeout(replayTimer);
  replaying = true;
  seekAssembly(0);
  assemblyAnimations.forEach(animation => animation.play());
  replayTimer = setTimeout(() => {
    assemblyAnimations.forEach(animation => animation.pause());
    seekAssembly(assemblyDuration);
    replayedAt = scrollY;
    replaying = false;
  }, assemblyDuration + 80);
}
replay.addEventListener('click', playAssembly);
function updateAnimationPreference() {
  replay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) {
    clearTimeout(replayTimer);
    assembly.classList.remove('playing', 'scrubbed');
    assemblyAnimations = [];
    replaying = false;
  } else if (assembly.getBoundingClientRect().top < innerHeight + 180) {
    prepareAssembly();
  }
}
reducedMotion.addEventListener('change', updateAnimationPreference);
updateAnimationPreference();

if ('IntersectionObserver' in window) {
  const dishObserver = new IntersectionObserver(([entry]) => {
    featuredVisible = entry.isIntersecting;
    nextDishAt = performance.now() + 5000;
  }, {threshold: .45});
  dishObserver.observe(stage);
  const assemblyObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    assemblyObserver.disconnect();
    const imageLoads = all('img', assembly).map(image => image.decode().catch(() => {}));
    Promise.all(imageLoads).then(prepareAssembly);
  }, {rootMargin: '180px 0px'});
  assemblyObserver.observe(assembly);
}
setInterval(() => {
  const interacting = featuredSection.matches(':hover') || featuredSection.contains(document.activeElement);
  if (!paused && featuredVisible && !document.hidden && !interacting && performance.now() >= nextDishAt) selectDish(1, true);
}, 350);

const menuTabs = one('#menu-categories');
const search = one('#menu-search');
const menuResults = one('#menu-results');
let selectedCategory = 'all';
let fullMenu = false;
const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();

function renderMenu() {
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
      renderMenu();
      one('.menu-more', menuResults).focus({preventScroll: true});
      if (fullMenu) all('.menu-group', menuResults)[3]?.scrollIntoView({block: 'nearest'});
      else one('#menu').scrollIntoView();
    });
    results.append(more);
  }
  menuResults.replaceChildren(results);
}

[{id: 'all', title: 'Все блюда'}, ...menu].forEach(group => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = group.title;
  button.setAttribute('aria-pressed', group.id === selectedCategory);
  button.addEventListener('click', () => {
    selectedCategory = group.id;
    all('button', menuTabs).forEach(tab => tab.setAttribute('aria-pressed', tab === button));
    renderMenu();
  });
  menuTabs.append(button);
});
search.addEventListener('input', renderMenu);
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
  {name: 'Анна К.', avatar: 'avatar-1.webp', quote: 'Вок с уткой взяли на двоих и заказали ещё один', extra: 'Сели у окна. Димсамы принесли первыми, и хорошо, что взяли две порции. В следующий раз придём на террасу'},
  {name: 'Дмитрий С.', avatar: 'avatar-2.webp', quote: 'За димсамами с креветкой я бы вернулся', extra: 'Пришли с друзьями после прогулки по набережной. Заказали димсамы на всех и улун. К чаю охотно доливали горячую воду'},
  {name: 'Мария Л.', avatar: 'avatar-3.webp', quote: 'Редкое место, где за столом удобно говорить', extra: 'Зашли с семьёй в воскресенье. Ребёнку сразу принесли стульчик, а нам подсказали, какие блюда можно заказать без острого соуса'}
];
const reviewCard = one('#review-card');
let currentReview = 0;
function renderReview(animate = false) {
  const review = reviews[currentReview];
  reviewCard.classList.remove('is-changing');
  reviewCard.innerHTML = `<div class="review-person"><img src="assets/${review.avatar}" alt="" width="63" height="63" loading="lazy"><strong>${review.name}</strong><span class="stars" aria-label="5 из 5">★★★★★</span></div><div class="review-content"><blockquote>«${review.quote}»</blockquote><button type="button" aria-expanded="false" aria-controls="review-extra">Читать целиком</button><p id="review-extra" class="review-extra" hidden>${review.extra}</p></div>`;
  const button = one('.review-content button', reviewCard);
  const extra = one('#review-extra', reviewCard);
  button.addEventListener('click', () => {
    extra.hidden = !extra.hidden;
    button.setAttribute('aria-expanded', !extra.hidden);
    button.textContent = extra.hidden ? 'Читать целиком' : 'Свернуть отзыв';
  });
  if (animate) {
    void reviewCard.offsetWidth;
    reviewCard.classList.add('is-changing');
  }
}
all('[data-review-step]').forEach(button => button.addEventListener('click', () => {
  currentReview = cycle(currentReview + Number(button.dataset.reviewStep), reviews.length);
  renderReview(true);
}));
renderReview();

const quickAccess = one('.quick-access');
all('a', quickAccess).forEach(link => link.addEventListener('click', () => { quickAccess.open = false; }));
quickAccess.addEventListener('keydown', event => {
  if (event.key === 'Escape' && quickAccess.open) {
    quickAccess.open = false;
    one('summary', quickAccess).focus();
  }
});
