'use strict';

(() => {
  const form = document.querySelector('#booking-form');
  const steps = [...form.querySelectorAll('.booking-step')];
  const progress = [...form.querySelectorAll('.booking-progress span')];
  const back = document.querySelector('#booking-back');
  const next = document.querySelector('#booking-next');
  const result = document.querySelector('#booking-result');
  const status = document.querySelector('#booking-status');
  const {date, time, phone, guestName, guests} = form.elements;
  const buttonLabels = ['Выбрать дату и время', 'Перейти к контактам', 'Показать демо-заявку'];
  const minskFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Minsk', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const dateFormat = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long', timeZone: 'UTC'});
  const guestFormat = new Intl.PluralRules('ru');
  let currentStep = 0;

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
    time.replaceChildren(...options);
    time.value = options.some(option => option.value === previous) ? previous : '';
    time.setCustomValidity(options.length === 1 && date.value ? 'Выберите другую дату' : '');
  }

  function focusHeading(heading) {
    heading.focus({preventScroll: true});
    const bounds = heading.getBoundingClientRect();
    if (bounds.top < 84 || bounds.bottom > innerHeight - 12) {
      heading.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  }

  function selectStep(index, focus = true) {
    currentStep = index;
    steps.forEach((step, stepIndex) => {
      const active = stepIndex === index;
      step.hidden = !active;
      step.disabled = !active;
      if (active) progress[stepIndex].setAttribute('aria-current', 'step');
      else progress[stepIndex].removeAttribute('aria-current');
    });
    back.hidden = index === 0;
    next.textContent = buttonLabels[index];
    if (focus) focusHeading(steps[index].querySelector('legend'));
  }

  function resetBooking() {
    form.reset();
    phone.setCustomValidity('');
    guestName.setCustomValidity('');
    date.value = minskNow().day;
    updateTimeOptions();
    if (time.options.length === 1) {
      const tomorrow = new Date(`${date.value}T12:00:00Z`);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      date.value = tomorrow.toISOString().slice(0, 10);
      updateTimeOptions();
    }
  }

  date.addEventListener('change', updateTimeOptions);
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  guestName.addEventListener('input', () => guestName.setCustomValidity(''));
  back.addEventListener('click', () => selectStep(currentStep - 1));
  document.querySelector('#booking-example').addEventListener('click', () => {
    guestName.value = 'Анна';
    phone.value = '+375 29 000-00-00';
    guestName.setCustomValidity('');
    phone.setCustomValidity('');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (currentStep === 1) updateTimeOptions();
    if (currentStep === 2) {
      updateTimeOptions();
      if (!time.value || date.value < date.min) {
        selectStep(1);
        form.reportValidity();
        return;
      }
      const digits = phone.value.replace(/\D/g, '');
      const phoneValid = /^\+?[\d ()-]+$/.test(phone.value.trim()) && /^\d{9,15}$/.test(digits);
      phone.setCustomValidity(phoneValid ? '' : 'Введите телефон из 9-15 цифр');
      guestName.setCustomValidity(guestName.value.trim() ? '' : 'Введите имя');
    }
    if (!form.reportValidity()) return;
    if (currentStep < steps.length - 1) {
      selectStep(currentStep + 1);
      return;
    }

    const day = dateFormat.format(new Date(`${date.value}T12:00:00Z`));
    const count = Number(guests.value);
    const guestWord = {one: 'гость', few: 'гостя', many: 'гостей'}[guestFormat.select(count)] ?? 'гостей';
    form.hidden = true;
    result.hidden = false;
    status.textContent = `${day}, ${time.value}, ${count} ${guestWord}. Бронь в реальном ресторане не создаётся`;
    guestName.value = '';
    phone.value = '';
    focusHeading(result.querySelector('h3'));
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
