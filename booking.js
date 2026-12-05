'use strict';

(() => {
  const form = document.querySelector('#booking-form');
  const result = document.querySelector('#booking-result');
  const status = document.querySelector('#booking-status');
  const {date, time, phone, guestName, guests} = form.elements;
  const stages = Array.from(form.querySelectorAll('.booking-stage'));
  const indicators = Array.from(form.querySelectorAll('.booking-progress li'));
  const previousButton = form.querySelector('#booking-back');
  const nextButton = form.querySelector('#booking-next');
  const nextLabels = ['Выбрать дату и время', 'Перейти к контактам', 'Показать демо-заявку'];
  let currentStep = 0;
  const minskFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Minsk', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const dateFormat = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long', timeZone: 'UTC'});

  function minskNow() {
    const parts = Object.fromEntries(minskFormat.formatToParts(new Date()).map(part => [part.type, part.value]));
    return {day: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute)};
  }

  function updateTimeOptions() {
    const now = minskNow();
    date.min = now.day;
    const previous = time.value;
    const weekday = new Date(`${date.value}T12:00:00Z`).getUTCDay();
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date.value) && Number.isFinite(weekday);
    date.setCustomValidity(date.value && !validDate ? 'Укажите дату с четырёхзначным годом' : '');
    const lastSlot = weekday === 5 || weekday === 6 ? 23 * 60 : 22 * 60;
    const options = [new Option('Выбрать время', '')];
    if (validDate && date.value >= now.day) {
      for (let slot = 12 * 60; slot <= lastSlot; slot += 30) {
        if (date.value === now.day && slot <= now.minutes) continue;
        const label = `${String(Math.floor(slot / 60)).padStart(2, '0')}:${String(slot % 60).padStart(2, '0')}`;
        options.push(new Option(label, label));
      }
    }
    if (options.map(option => option.value).join() !== Array.from(time.options, option => option.value).join()) {
      time.replaceChildren(...options);
      time.value = options.some(option => option.value === previous) ? previous : '';
    }
    time.setCustomValidity(options.length === 1 && date.value ? 'На эту дату нет времени. Выберите другой день' : '');
  }

  function resetBooking() {
    form.reset();
    phone.setCustomValidity('');
    guestName.setCustomValidity('');
    date.value = minskNow().day;
    updateTimeOptions();
    if (time.options.length > 1) return;
    const tomorrow = new Date(`${date.value}T12:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    date.value = tomorrow.toISOString().slice(0, 10);
    updateTimeOptions();
  }

  function selectStep(index, focus = true) {
    currentStep = index;
    stages.forEach((stage, i) => {
      const current = i === index;
      stage.hidden = !current;
      stage.disabled = !current;
      if (current) indicators[i].setAttribute('aria-current', 'step');
      else indicators[i].removeAttribute('aria-current');
    });
    nextButton.textContent = nextLabels[index];
    previousButton.hidden = index === 0;
    const stage = stages[index];
    if (!focus) return;
    const title = stage.querySelector('legend');
    const bounds = title.getBoundingClientRect();
    title.focus({preventScroll: true});
    if (bounds.top < 82 || bounds.bottom > innerHeight - 20) title.scrollIntoView({block: 'center'});
    if (!reducedMotion.matches) stage.animate([{opacity: .45, translate: '0 5px'}, {opacity: 1, translate: 'none'}],
      {duration: 330, easing: 'ease-out'});
  }

  date.addEventListener('input', updateTimeOptions);
  date.addEventListener('change', updateTimeOptions);
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  guestName.addEventListener('input', () => guestName.setCustomValidity(''));
  previousButton.addEventListener('click', () => selectStep(currentStep - 1));
  document.querySelector('#booking-example').addEventListener('click', () => {
    guestName.value = 'Анна';
    phone.value = '+375 29 000-00-00';
    guestName.setCustomValidity('');
    phone.setCustomValidity('');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (currentStep > 0) updateTimeOptions();
    if (currentStep === 2 && (!time.value || date.value < date.min)) {
      selectStep(1);
      form.reportValidity();
      return;
    }
    if (currentStep < 2) {
      if (form.reportValidity()) selectStep(currentStep + 1);
      return;
    }
    const digits = phone.value.replace(/\D/g, '');
    const phoneValid = /^\+?[\d ()-]+$/.test(phone.value.trim()) && /^\d{9,15}$/.test(digits);
    phone.setCustomValidity(phoneValid ? '' : 'Введите телефон из 9–15 цифр');
    guestName.setCustomValidity(guestName.value.trim() ? '' : 'Введите имя');
    if (!form.reportValidity()) return;

    const day = dateFormat.format(new Date(`${date.value}T12:00:00Z`));
    status.textContent = `${day}, ${time.value}, ${guests.selectedOptions[0].textContent}. Бронь в реальном ресторане не создаётся`;
    guestName.value = '';
    phone.value = '';
    form.hidden = true;
    result.hidden = false;
    result.querySelector('h3').focus({preventScroll: true});
  });

  document.querySelector('#booking-restart').addEventListener('click', () => {
    resetBooking();
    result.hidden = true;
    form.hidden = false;
    selectStep(0);
  });

  resetBooking();
  selectStep(0, false);
  form.hidden = false;
})();
