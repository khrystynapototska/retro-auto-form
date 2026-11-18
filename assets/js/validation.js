/* Лаб. 9. Валідація форми зворотного зв'язку (Vanilla JS, без бібліотек) */
(function () {
  'use strict';

  /* ---------- Регулярні вирази ---------- */
  // ^ початок, локальна частина, @, домен, \. крапка, зона >=2 літер, $ кінець
  const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  // строго +380 і рівно 9 цифр
  const REGEX_PHONE = /^\+380\d{9}$/;

  /* ---------- Чисті функції перевірки (повертають текст помилки або '') ---------- */
  function checkName(v) {
    return v.trim().length >= 2 ? '' : "Ім'я повинно містити не менше 2 символів.";
  }
  function checkEmail(v) {
    return REGEX_EMAIL.test(v.trim()) ? '' : 'Введіть коректну адресу, наприклад user@mail.com.';
  }
  function checkPhone(v) {
    return REGEX_PHONE.test(v) ? '' : 'Формат має бути строго +380XXXXXXXXX (9 цифр після +380).';
  }
  function checkMessage(v) {
    return v.trim().length >= 10 ? '' : 'Повідомлення повинно містити не менше 10 символів.';
  }
  function checkAgreement(checked) {
    return checked ? '' : 'Потрібна згода з політикою конфіденційності.';
  }

  /* ---------- Маска телефону ---------- */
  // Лишає тільки цифри, підставляє +380, обрізає зайве (>9 цифр після коду)
  function normalizePhone(raw) {
    let digits = String(raw).replace(/\D/g, '');
    if (digits.startsWith('380')) digits = digits.slice(3);
    else if (digits.startsWith('80')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    digits = digits.slice(0, 9);
    return '+380' + digits;
  }

  /* ---------- Налаштування полів ---------- */
  const fields = {
    username:  { el: null, err: 'nameError',      check: (f) => checkName(f.el.value) },
    email:     { el: null, err: 'emailError',     check: (f) => checkEmail(f.el.value) },
    phone:     { el: null, err: 'phoneError',     check: (f) => checkPhone(f.el.value) },
    message:   { el: null, err: 'messageError',   check: (f) => checkMessage(f.el.value) },
    agreement: { el: null, err: 'agreementError', check: (f) => checkAgreement(f.el.checked) },
  };
  const touched = new Set(); // поле перевіряється тільки після взаємодії

  /* ---------- UI-стани ---------- */
  function showError(f, message) {
    const err = document.getElementById(f.err);
    f.el.classList.remove('border-stone-300', 'border-green-600');
    f.el.classList.add('border-red-600');
    f.el.setAttribute('aria-invalid', 'true');
    err.textContent = message;
    err.classList.remove('hidden');
  }
  function showSuccess(f) {
    const err = document.getElementById(f.err);
    f.el.classList.remove('border-stone-300', 'border-red-600');
    f.el.classList.add('border-green-600');
    f.el.setAttribute('aria-invalid', 'false');
    err.textContent = '';
    err.classList.add('hidden');
  }
  function clearState(f) {
    const err = document.getElementById(f.err);
    f.el.classList.remove('border-red-600', 'border-green-600');
    f.el.classList.add('border-stone-300');
    f.el.setAttribute('aria-invalid', 'false');
    err.textContent = '';
    err.classList.add('hidden');
  }
  function validateField(name) {
    const f = fields[name];
    const message = f.check(f);
    if (message) showError(f, message); else showSuccess(f);
    return !message;
  }

  /* ---------- Модальне вікно ---------- */
  let lastFocus = null;
  function openModal() {
    const m = document.getElementById('successModal');
    lastFocus = document.activeElement;
    m.classList.remove('hidden');
    m.classList.add('flex');
    document.getElementById('closeModalBtn').focus();
  }
  function closeModal() {
    const m = document.getElementById('successModal');
    if (m.classList.contains('hidden')) return;
    m.classList.add('hidden');
    m.classList.remove('flex');
    if (lastFocus) lastFocus.focus();
  }

  /* ---------- Ініціалізація ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    Object.keys(fields).forEach((name) => (fields[name].el = document.getElementById(name)));
    const form = document.getElementById('feedbackForm');
    const submitBtn = document.getElementById('submitBtn');
    const phone = fields.phone.el;

    Object.keys(fields).forEach((name) => {
      const el = fields[name].el;
      const evt = name === 'agreement' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        if (name === 'phone') phone.value = normalizePhone(phone.value);
        touched.add(name);
        validateField(name); // після початку введення оновлюємо стан
      });
      el.addEventListener('blur', () => {
        if (!touched.has(name)) return; // не лаємо поле, до якого ще не торкались
        validateField(name);
      });
    });

    // Вставку не блокуємо: подія input нормалізує номер (прибирає пробіли, дужки, дефіси)
    // Фокус на порожньому полі: підставляємо префікс (без показу помилки)
    phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+380'; });
    // Якщо користувач залишив лише префікс — очищаємо поле
    phone.addEventListener('blur', () => {
      if (phone.value === '+380' && !touched.has('phone')) phone.value = '';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (submitBtn.disabled) return; // захист від швидкого повторного натискання
      let firstInvalid = null;
      Object.keys(fields).forEach((name) => {
        touched.add(name);
        if (!validateField(name) && !firstInvalid) firstInvalid = fields[name].el;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      submitBtn.disabled = true;
      openModal();
      form.reset();
      touched.clear();
      Object.keys(fields).forEach((name) => clearState(fields[name]));
      setTimeout(() => { submitBtn.disabled = false; }, 800);
    });

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    // Клік по затемненню закриває; клік всередині картки — ні
    document.getElementById('successModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeModal();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  });

  // Експорт для тестування в консолі
  window.FormValidation = { REGEX_EMAIL, REGEX_PHONE, checkName, checkEmail, checkPhone, checkMessage, checkAgreement, normalizePhone };
})();
