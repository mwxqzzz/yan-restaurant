'use strict';

const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = window.YAN_MENU;
const cycle = (value, size) => ((value % size) + size) % size;

const header = one('.site-header');
const themeToggle = one('#theme-toggle');
const navDrawer = one('#nav-drawer');
const drawerTheme = one('.drawer-theme', navDrawer);
function updateThemeToggle() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeToggle.setAttribute('aria-pressed', dark);
  one('use', themeToggle).setAttribute('href', dark ? '#sun' : '#moon');
  one('use', drawerTheme).setAttribute('href', dark ? '#sun' : '#moon');
  one('span', drawerTheme).textContent = dark ? 'Светлая тема' : 'Тёмная тема';
  one('meta[name="theme-color"]').content = dark ? '#151310' : '#eee2d2';
}
themeToggle.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('yan-theme', theme); } catch {}
  updateThemeToggle();
  updateScroll();
});
updateThemeToggle();
const nav = one('.main-nav');
const navToggle = one('.nav-toggle');
const drawerNav = one('nav', navDrawer);
const drawerIcons = ['#flame', '#file', '#clock', '#pin'];
all('a', nav).forEach((link, index) => {
  const item = link.cloneNode(true);
  item.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true"><use href="${drawerIcons[index]}"/></svg>`);
  drawerNav.append(item);
});
navToggle.addEventListener('click', () => {
  all('a', drawerNav).forEach((link, index) => {
    if (all('a', nav)[index].classList.contains('is-active')) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  navDrawer.showModal();
  navToggle.setAttribute('aria-expanded', 'true');
});
navDrawer.addEventListener('close', () => navToggle.setAttribute('aria-expanded', 'false'));
one('.nav-drawer-close', navDrawer).addEventListener('click', () => navDrawer.close());
drawerTheme.addEventListener('click', () => themeToggle.click());
navDrawer.addEventListener('click', event => {
  if (event.target === navDrawer && event.clientX < navDrawer.getBoundingClientRect().left) {
    navDrawer.close();
  }
});
drawerNav.addEventListener('click', event => {
  if (event.target.closest('a')) navDrawer.close();
});
matchMedia('(max-width: 760px)').addEventListener('change', event => {
  if (!event.matches && navDrawer.open) navDrawer.close();
});

const hero = one('.hero');
const heroImage = one('.hero-art img');
const heroSteam = one('.hero-steam');
const parallaxMedia = all('.gallery-item, .last-call');
const quickAccess = one('.quick-access');
const headerSections = all('main > section');
const bookingSection = one('#booking');
const turnControls = one('.dish-turn-controls');
let scrubAssembly = () => {};
function updateScroll() {
  const headerLine = header.offsetHeight * .56;
  const currentSection = headerSections.find(section => section.getBoundingClientRect().bottom > headerLine);
  header.classList.toggle('over-light', document.documentElement.dataset.theme !== 'dark' &&
    (currentSection?.classList.contains('light') || currentSection === bookingSection));
  const bookingBounds = bookingSection.getBoundingClientRect();
  const overMobileForm = innerWidth <= 760 && bookingBounds.top < innerHeight * .7 && bookingBounds.bottom > innerHeight * .5;
  const controlsBounds = turnControls.getBoundingClientRect();
  const overDishControls = controlsBounds.top < innerHeight && controlsBounds.bottom > innerHeight - 77;
  const showQuickAccess = (scrollY > hero.offsetHeight * .63 && !overMobileForm &&
    !overDishControls && !(innerWidth <= 760 && currentSection?.id === 'featured')) || quickAccess.open;
  quickAccess.classList.toggle('arrived', showQuickAccess);
  quickAccess.inert = !showQuickAccess && !quickAccess.contains(document.activeElement);
  if (!reducedMotion.matches) {
    heroImage.style.translate = `0 ${Math.min(scrollY * .12, 75)}px`;
    heroSteam.style.translate = heroImage.style.translate;
    parallaxMedia.forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const progress = (rect.top + rect.height / 2) / innerHeight - .5;
      element.style.setProperty('--parallax-y', `${Math.max(-14, Math.min(14, progress * -24))}px`);
    });
  } else {
    heroImage.style.translate = '';
    heroSteam.style.translate = '';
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
  all('.menu-tools > *, .featured-actions, .dish-stage, .dish-details, .faq details, .map-wrap')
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
all('.dish-turn', stage).forEach(button => {
  button.addEventListener('click', () => chooseDish(activeDish + Number(button.dataset.turn)));
});

function paintDishes() {
  const {clientWidth: width, clientHeight: height} = stage;
  const betweenDishes = Math.abs(Math.sin(Math.PI * dishPosition)) ** 3;
  plates.forEach((plate, index) => {
    const angle = (index - dishPosition) * 2 * Math.PI / plates.length;
    const depth = (1 + Math.cos(angle)) / 2;
    const x = width * (.5 + .40 * Math.sin(angle));
    const y = height * (.19 + .43 * depth);
    // At equal depth, adjacent rims must clear each other before the layers swap.
    const scale = .28 + (.72 - .078 * betweenDishes) * depth ** 3;
    plate.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale}) rotate(${Math.sin(angle) * 15}deg)`;
    plate.style.setProperty('--plate-blur', depth > .996 ? 'none' : `blur(${(1 - depth) * 6}px) brightness(${.69 + depth * .31})`);
    plate.style.zIndex = Math.round(depth * 100);
    plate.classList.add('positioned');
  });
}

function chooseDish(index, immediate = false, releaseSpeed = 0) {
  const size = plates.length;
  const next = cycle(index, size);
  const previous = activeDish;
  dishTarget = next + Math.round((dishPosition - next) / size) * size;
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
  if (animate && activeDish !== previous) {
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
  const distance = dishTarget - origin;
  if (Math.abs(distance) < .001) {
    dishPosition = dishTarget;
    paintDishes();
    return;
  }
  const duration = releaseSpeed ? 350 + Math.abs(distance) * 115 : 570 + Math.abs(distance) * 110;
  const momentum = Math.min(2.8, Math.max(0, releaseSpeed * duration / distance));
  const turn = time => {
    const progress = Math.min(1, (time - started) / duration);
    const easing = progress * progress * (3 - 2 * progress) + momentum * progress * (1 - progress) ** 2;
    dishPosition = origin + distance * easing;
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
  if (!event.target.closest('.dish-turn')) plates[activeDish].focus({preventScroll: true});
});
stage.addEventListener('dragstart', event => event.preventDefault());
stage.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary || event.target.closest('.dish-turn')) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, position: dishPosition, target: dishTarget,
    moved: false, lastX: event.clientX, lastAt: event.timeStamp, velocity: 0};
});
stage.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const distance = event.clientX - drag.x;
  if (!drag.moved) {
    if (Math.abs(distance) < 9 || Math.abs(distance) < Math.abs(event.clientY - drag.y)) return;
    drag.moved = true;
    drag.position = dishPosition;
    drag.x += Math.sign(distance) * 9;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    cancelAnimationFrame(dishFrame);
  }
  const stride = stage.clientWidth * .44;
  const elapsed = Math.max(8, event.timeStamp - drag.lastAt);
  drag.velocity = drag.velocity * .35 - (event.clientX - drag.lastX) / (stride * elapsed) * .65;
  drag.lastX = event.clientX;
  drag.lastAt = event.timeStamp;
  if (reducedMotion.matches) return;
  dishPosition = drag.position - (event.clientX - drag.x) / stride;
  paintDishes();
});
function settleDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  if (drag.moved) {
    const distance = event.clientX - drag.x;
    const speed = event.type === 'pointerup' && event.timeStamp - drag.lastAt < 85 ? drag.velocity : 0;
    const direction = Math.sign(-distance);
    const step = Math.max(1, Math.round(Math.abs(distance) / (stage.clientWidth * .44)));
    const base = Math.round(drag.position);
    const projected = Math.round(dishPosition + Math.max(-.65, Math.min(.65, speed * 105)));
    const destination = event.type === 'pointerup' && Math.abs(distance) > 18
      ? base + direction * Math.max(step, (projected - base) * direction) : drag.target;
    chooseDish(destination, false, speed);
    stage.classList.remove('dragging');
  }
  drag = null;
}
stage.addEventListener('pointerup', settleDrag);
stage.addEventListener('pointercancel', settleDrag);
stage.addEventListener('lostpointercapture', event => {
  if (event.target === stage) settleDrag(event);
});
new ResizeObserver(paintDishes).observe(stage);
chooseDish(0, true);


const assembly = one('#assembly');
const signature = one('.signature');
const signatureScene = one('.signature-grid', signature);

const completeDish = one('.assembled', assembly);
const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const ingredientGroups = [
  {center: [-.29, -.26], size: 17, count: 24, row: 0},
  {center: [.19, -.33], size: 5.2, count: 10, row: 2},
  {center: [.32, -.01], size: 12.6, count: 7, row: 1},
  {center: [.25, .31], size: 5.6, count: 12, row: 3},
  {center: [-.12, .26], size: 18, count: 23, row: 0},
  {center: [-.34, .18], size: 1.1, count: 20, row: null}
];
const ingredients = ingredientGroups.flatMap(({center, size, count, row}, group) =>
  Array.from({length: count}, (_, index) => {
    const piece = document.createElement('span');
    const spread = row === 1 ? .105 : row === 0 ? .080 : row === null ? .088 : .090;
    const bearing = index * 2.39996 + group * .73;
    const distance = spread * Math.sqrt((index + .7) / count);
    const x = center[0] + (row === 1 ? (index - 3) * .022 : Math.cos(bearing) * distance);
    const y = center[1] + (row === 1 ? (index - 3) * -.024 : Math.sin(bearing) * distance * .82);
    const rotation = row === 1 ? -9 + index * 5 : (bearing * 57.3) % 360;
    const platedRadius = row === 1 ? 0 : (row === 0 ? .21 : .195) * Math.sqrt((index + .8) / count);
    const platedX = row === 1 ? (index - 3) * .035 : Math.cos(bearing) * platedRadius;
    const platedY = row === 1 ? (index - 3) * .03 : Math.sin(bearing) * platedRadius;
    piece.className = row === null ? 'ingredient-piece seasoning-piece' : 'ingredient-piece';
    piece.style.width = (size * (.78 + (index % 4) * .09)) + '%';
    if (row !== null) piece.style.backgroundPosition = ((index % 4) / 3 * 100) + '% ' + (row / 3 * 100) + '%';
    else piece.style.backgroundColor = index % 4 === 0 ? '#b25428' : '#debe7e';
    assembly.append(piece);
    return {piece, x, y, rotation, platedX, platedY, lag: (index % 7) * .018 + group * .009};
  })
);

function paintAssembly(progress) {
  const travel = Math.max(0, (progress - .17) / .83);
  const {clientWidth, clientHeight} = assembly;
  const blend = smooth(.69, .98, travel);
  completeDish.style.opacity = blend;
  assembly.style.setProperty('--label-opacity', 1 - smooth(.13, .24, progress));
  ingredients.forEach(({piece, x, y, rotation, platedX, platedY, lag}) => {
    const flight = Math.max(0, Math.min(1, (travel - lag) / (.80 - lag)));
    const landing = smooth(.29, 1, flight);
    const angle = Math.PI * 1.95 * smooth(0, 1, flight);
    const horizontal = (x * Math.cos(angle) - y * Math.sin(angle)) * (1 - landing) + platedX * landing;
    const vertical = (x * Math.sin(angle) + y * Math.cos(angle)) * (1 - landing) + platedY * landing;
    piece.style.transform = `translate3d(${horizontal * clientWidth}px,${vertical * clientHeight}px,0) translate(-50%,-50%) rotate(${rotation + flight * 125}deg) scale(${1 - landing * .23})`;
    piece.style.opacity = 1 - smooth(.73, 1, travel);
  });
}

let assemblyTarget = 0;
let assemblyProgress = 0;
let assemblyFrame = 0;
let assemblyTime = 0;
function animateAssembly(time) {
  const delta = Math.min(34, time - (assemblyTime || time - 16));
  assemblyTime = time;
  const difference = assemblyTarget - assemblyProgress;
  const movement = Math.min(Math.abs(difference), Math.min(delta * .00112, Math.max(.0015, Math.abs(difference) * delta / 105)));
  assemblyProgress += Math.sign(difference) * movement;
  paintAssembly(assemblyProgress);
  assemblyFrame = movement < Math.abs(difference) ? requestAnimationFrame(animateAssembly) : 0;
  if (!assemblyFrame) assemblyTime = 0;
}

scrubAssembly = () => {
  if (reducedMotion.matches) return;
  const rect = signature.getBoundingClientRect();
  const headerHeight = header.offsetHeight;
  const leadIn = Math.min(285, innerHeight * .33);
  const travel = Math.max(1, rect.height - signatureScene.offsetHeight);
  const offset = headerHeight - rect.top;
  const approach = Math.max(0, Math.min(1, (offset + leadIn) / leadIn));
  assemblyTarget = offset < 0 ? approach * .42 : .42 + .58 * Math.min(1, offset / travel);
  if (rect.bottom <= header.offsetHeight || rect.top >= innerHeight) {
    cancelAnimationFrame(assemblyFrame);
    assemblyFrame = 0;
    assemblyTime = 0;
    if (assemblyProgress !== assemblyTarget) paintAssembly(assemblyProgress = assemblyTarget);
    return;
  }
  if (!assemblyFrame && assemblyTarget !== assemblyProgress) assemblyFrame = requestAnimationFrame(animateAssembly);
};
function updateAnimationPreference() {
  cancelAnimationFrame(assemblyFrame);
  assemblyFrame = 0;
  assemblyTime = 0;
  signature.classList.toggle('scrubbed', !reducedMotion.matches);
  if (reducedMotion.matches) paintAssembly(1);
  else {
    paintAssembly(assemblyProgress);
    scrubAssembly();
  }
}
new ResizeObserver(() => {
  if (!reducedMotion.matches) paintAssembly(assemblyProgress);
  scrubAssembly();
}).observe(assembly);
reducedMotion.addEventListener('change', updateAnimationPreference);
updateAnimationPreference();

const menuTabs = one('#menu-categories');
const search = one('#menu-search');
const menuResults = one('#menu-results');
const menuDialog = one('#menu-dialog');
let menuOpener;
let selectedCategory = 'all';
let menuHeightAnimation;
const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();

function showMenuDish(dish, opener) {
  menuOpener = opener;
  one('img', menuDialog).src = 'assets/' + dish.photo;
  one('#menu-dish-name').textContent = dish.name;
  one('.menu-dish-description', menuDialog).textContent = dish.description;
  one('.menu-dish-portion', menuDialog).textContent = dish.portion + ' · ' + dish.price + ' BYN';
  all('dd', menuDialog).forEach((item, index) => {
    item.textContent = dish.nutrition[index] + (index === 0 ? ' ккал' : ' г');
  });
  one('.menu-allergens', menuDialog).textContent = dish.allergens ? 'Аллергены · ' + dish.allergens : '';
  menuDialog.showModal();
  menuDialog.scrollTop = 0;
}
menuDialog.addEventListener('close', () => menuOpener?.focus({preventScroll: true}));
menuDialog.addEventListener('click', event => {
  if (event.target !== menuDialog) return;
  const box = menuDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) menuDialog.close();
});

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
  const limited = selectedCategory === 'all' && !query.length;
  const results = document.createDocumentFragment();
  let matchCount = 0;
  const groupsToShow = limited ? [{title: '', dishes: featured}] : categories;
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
    matching.forEach(dish => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'menu-entry';
      row.setAttribute('aria-haspopup', 'dialog');
      const visual = document.createElement('span');
      visual.className = 'menu-thumb';
      const photo = document.createElement('img');
      photo.src = 'assets/' + dish.photo;
      photo.alt = '';
      photo.loading = 'lazy';
      visual.append(photo);
      const copy = document.createElement('span');
      copy.className = 'menu-entry-copy';
      const name = document.createElement('strong');
      name.textContent = dish.name;
      const price = document.createElement('span');
      price.className = 'price';
      price.textContent = `${dish.price} BYN`;
      const description = document.createElement('span');
      description.className = 'menu-entry-description';
      description.textContent = dish.description;
      const meta = document.createElement('span');
      meta.className = 'menu-entry-meta';
      meta.textContent = dish.portion + ' · ' + dish.nutrition[0] + ' ккал';
      copy.append(name, description, meta);
      row.append(visual, copy, price);
      row.addEventListener('click', () => showMenuDish(dish, row));
      list.append(row);
    });
    if (group.title) section.append(title);
    section.append(list);
    results.append(section);
  });
  if (!matchCount) {
    const empty = document.createElement('p');
    empty.className = 'empty-results';
    empty.textContent = 'Ничего не нашлось. Попробуйте другое слово или выберите «Популярные блюда»';
    results.append(empty);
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
[{id: 'all', title: 'Популярные блюда'}, ...menu].forEach(group => {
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
  {name: 'Анна К.', rating: 5, occasion: 'Ужин вдвоём', quote: 'Вок с уткой взяли на двоих и заказали ещё один', extra: 'Сели у окна. Димсамы принесли первыми, и хорошо, что взяли две порции. В следующий раз придём на террасу'},
  {name: 'Дмитрий С.', rating: 5, occasion: 'Встреча с друзьями', quote: 'За димсамами с креветкой я бы вернулся', extra: 'Пришли после прогулки по набережной. Заказали димсамы на всех и улун. К чаю охотно доливали горячую воду'},
  {name: 'Мария Л.', rating: 5, occasion: 'Семейный ужин', quote: 'Редкое место, где за столом удобно говорить', extra: 'Зашли с семьёй в воскресенье. Ребёнку сразу принесли стульчик, а нам подсказали, какие блюда можно заказать без острого соуса'},
  {name: 'Илья М.', rating: 4, occasion: 'Вечер на террасе', quote: 'На террасе хорошо даже после заката', extra: 'Заказали сибаса с имбирём и чай. Сибас понравился, а снаружи под вечер стало прохладно'},
  {name: 'Вера Н.', rating: 5, occasion: 'Чай и десерт', quote: 'К кунжутным шарикам отлично подошёл жасминовый чай', extra: 'Заглянули за десертом. Шарики принесли тёплыми, внутри был чёрный кунжут, а тесто осталось хрустящим'},
  {name: 'Ольга Р.', rating: 5, occasion: 'Семейный ужин', quote: 'Дети сами поделили последнюю булочку', extra: 'Взяли баоцзы и овощной вок на общий стол. На четверых было удобно попробовать понемногу'},
  {name: 'Павел Н.', rating: 4, occasion: 'Встреча с друзьями', quote: 'Креветки острые, как я и хотел', extra: 'Взяли сычуаньские креветки с рисом. Друзьям больше подошли роллы с лососем'},
  {name: 'Елена В.', rating: 5, occasion: 'Ужин вдвоём', quote: 'У окна тихо даже в пятницу', extra: 'Столик на двоих и тёплый свет сделали вечер уютным. Заказали сибаса и жасминовый чай'},
  {name: 'Артём Б.', rating: 5, occasion: 'Обед', quote: 'Взял овощной вок, особенно понравились грибы', extra: 'В лапше остался хрустящий пак-чой. Порции хватило на обед'},
  {name: 'Наталья П.', rating: 4, occasion: 'Чай после ужина', quote: 'Груша с жасмином оказалась лёгким десертом', extra: 'Заказала её после сибаса. Жасмин ощущается мягко, а мороженое даёт сливочный вкус'}
];
const reviewWindow = one('#review-track');
const reviewTracks = all('.review-track', reviewWindow);
const reviewDialog = one('#review-dialog');

let reviewOpener;




function setRating(element, rating) {
  element.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  element.setAttribute('aria-label', rating + ' из 5 звёзд');
}
function displayReview(review, opener) {
  reviewOpener = opener;
  one('.review-initial', reviewDialog).textContent = review.name[0];
  one('#review-dialog-name').textContent = review.name;
  setRating(one('.stars', reviewDialog), review.rating);
  one('blockquote', reviewDialog).textContent = '«' + review.quote + '»';
  one('p', reviewDialog).textContent = review.extra;
  reviewDialog.showModal();
}
const reviewCards = reviews.map((review, index) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'review-card';
  card.dataset.review = index;
  card.setAttribute('aria-haspopup', 'dialog');
  card.innerHTML = `<span class="review-person"><span class="review-initial" aria-hidden="true">${review.name[0]}</span><strong>${review.name}</strong><span class="stars"></span></span><span class="review-occasion">${review.occasion}</span><span class="review-quote">«${review.quote}»</span><span class="review-read">Читать отзыв <svg aria-hidden="true"><use href="#right"/></svg></span>`;
  setRating(one('.stars', card), review.rating);
  return card;
});
reviewWindow.addEventListener('click', event => {
  const card = event.target.closest('.review-card');
  if (card) displayReview(reviews[Number(card.dataset.review)], card);
});


const reviewLayout = matchMedia('(max-width: 760px)');
const reviewHover = matchMedia('(hover: hover)');
let reviewsVisible = false;
const reviewMotion = reviewTracks.map((track, index) => {
  let frame = 0;
  let restart = 0;
  let drag;
  const direction = index === 0 ? 1 : -1;
  let loop = 0;

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(restart);
    frame = 0;
    restart = 0;
  }
  function start() {
    if (frame || restart || !reviewsVisible || track.hidden || reducedMotion.matches ||
        document.hidden || (reviewHover.matches && track.matches(':hover')) ||
        track.querySelector(':focus-visible') || !loop || drag?.moved) return;
    let position = track.scrollLeft;
    let previousTime = performance.now();
    function drift(time) {
      const elapsed = Math.min(40, time - previousTime);
      previousTime = time;
      position = loop + cycle(position - loop + elapsed * .028 * direction, loop);
      track.scrollLeft = position;
      frame = requestAnimationFrame(drift);
    }
    frame = requestAnimationFrame(drift);
  }
  function interrupt() {
    stop();
    restart = setTimeout(() => {
      restart = 0;
      start();
    }, 5000);
  }

  track.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') stop(); });
  track.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    stop();
    start();
  });
  track.addEventListener('focusin', event => { if (event.target.matches(':focus-visible')) stop(); });
  track.addEventListener('focusout', event => {
    if (!track.contains(event.relatedTarget)) queueMicrotask(start);
  });
  track.addEventListener('wheel', event => {
    if (event.deltaX || event.shiftKey) interrupt();
  }, {passive: true});
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    interrupt();
    track.scrollBy({left: event.key === 'ArrowRight' ? 200 : -200, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  });
  track.addEventListener('pointerdown', event => {
    interrupt();
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, left: track.scrollLeft, moved: false};
  });
  track.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id || event.buttons !== 1) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < 7) return;
    if (!drag.moved) {
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }
    track.scrollLeft = drag.left - distance;
  });
  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    track.classList.remove('is-dragging');
    drag = null;
  }
  track.addEventListener('pointerup', finishDrag);
  track.addEventListener('pointercancel', finishDrag);
  track.addEventListener('lostpointercapture', event => {
    if (event.target === track) finishDrag(event);
  });
  function measure() {
    const first = track.firstElementChild;
    const middle = track.querySelector('.review-card:not([aria-hidden])');
    if (track.hidden || !first || !middle) return;
    const period = middle.offsetLeft - first.offsetLeft;
    if (!period || period === loop) return;
    const offset = loop ? cycle(track.scrollLeft - loop, loop) / loop : index * .38;
    stop();
    loop = period;
    track.scrollLeft = loop * (1 + offset);
    start();
  }
  new ResizeObserver(measure).observe(track);
  return {start, stop, measure};
});

function refreshReviewMotion() {
  reviewMotion.forEach(({start, stop}) => {
    stop();
    start();
  });
}
function arrangeReviewTracks() {
  const mobile = reviewLayout.matches;
  reviewTracks[1].hidden = mobile;
  reviewTracks.forEach((track, index) => {
    const cards = mobile ? (index === 0 ? reviewCards : []) : reviewCards.slice(index * 5, index * 5 + 5);
    const copies = () => cards.map(card => {
      const clone = card.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.tabIndex = -1;
      return clone;
    });
    track.replaceChildren(...copies(), ...cards, ...copies());
    reviewMotion[index].measure();
  });
  refreshReviewMotion();
}
reviewLayout.addEventListener('change', arrangeReviewTracks);
reducedMotion.addEventListener('change', refreshReviewMotion);
document.addEventListener('visibilitychange', refreshReviewMotion);
arrangeReviewTracks();

new IntersectionObserver(([entry]) => {
  reviewsVisible = entry.isIntersecting;
  refreshReviewMotion();
}, {threshold: .16}).observe(reviewWindow);

one('.review-close', reviewDialog).addEventListener('click', () => reviewDialog.close());
reviewDialog.addEventListener('click', event => {
  if (event.target === reviewDialog) {
    const rect = reviewDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) reviewDialog.close();
  }
});
reviewDialog.addEventListener('close', () => {
  const original = reviewCards[Number(reviewOpener?.dataset.review)];
  if (!original) return;
  const track = original.closest('.review-track');
  if (reviewOpener.isConnected && reviewOpener !== original) {
    track.scrollLeft += original.offsetLeft - reviewOpener.offsetLeft;
  }
  original.focus({preventScroll: true});
});

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
let litSurface;
document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !finePointer.matches) return;
  const surface = event.target.closest('.menu-entry, .review-card, .gallery-item, .occasion-grid article, .booking-form, .site-header .button');
  if (surface !== litSurface) {
    litSurface?.classList.remove('is-lit');
    litSurface = surface;
    litSurface?.classList.add('hover-light', 'is-lit');
  }
  if (!surface) return;
  const bounds = surface.getBoundingClientRect();
  surface.style.setProperty('--light-x', event.clientX - bounds.left + 'px');
  surface.style.setProperty('--light-y', event.clientY - bounds.top + 'px');
}, {passive: true});
document.documentElement.addEventListener('pointerleave', () => {
  litSurface?.classList.remove('is-lit');
  litSurface = null;
});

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
