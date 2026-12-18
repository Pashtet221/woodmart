/* Enhance the native Unisender form without replacing its subscription request. */
(function () {
    'use strict';
    if (window.mitkinNewsletter) return;
    window.mitkinNewsletter = true;
    function setup() {
        document.querySelectorAll('.b-unisender-form').forEach(function (form, index) {
            var title = form.querySelector('.b-unisender-form__title');
            if (title) {title.textContent = 'Узнавайте первыми'; title.setAttribute('role', 'heading'); title.setAttribute('aria-level', '2');}
            [['Name', 'Ваше имя', 'given-name'], ['phone', 'Номер телефона', 'tel'], ['email', 'E-mail', 'email']].forEach(function (field) {
                var input = form.querySelector('input[name="' + field[0] + '"]');
                if (input) {input.placeholder = field[1]; input.autocomplete = field[2]; var label = input.parentElement.querySelector('label'); if (label) label.textContent = field[1];}
            });
            var main = form.querySelector('.b-unisender-form__main');
            var nameField = main && main.querySelector('[data-unisender-field-name="Name"]');
            if (nameField && main.firstElementChild !== nameField) main.prepend(nameField);
            var policyLabel = form.querySelector('.b-unisender-form__policy label');
            if (policyLabel && !policyLabel.querySelector('.mitkin-privacy-text')) {
                var text = document.createElement('span');
                text.className = 'mitkin-privacy-text';
                Array.from(policyLabel.childNodes).forEach(function (node) {
                    if (node.nodeType !== 1 || (!node.matches('input') && !node.classList.contains('checkmark'))) text.appendChild(node);
                });
                policyLabel.appendChild(text);
            }
            var privacyText = form.querySelector('.mitkin-privacy-text');
            if (privacyText) privacyText.innerHTML = 'Даю \x3ca href="https://wpdevstudio.store/?page_id=2332" target="_blank" rel="noopener">согласие на обработку персональных данных\x3c/a>.';
            var footer = form.querySelector('.b-unisender-form__footer');
            if (!footer) return;
            if (!form.querySelector('[name="newsletter-consent"]')) {
                var box = document.createElement('div');
                box.className = 'mitkin-newsletter-consent';
                box.innerHTML = '\x3clabel>\x3cinput type="checkbox" name="newsletter-consent" value="1" required aria-required="true" aria-invalid="false">\x3cspan>Даю \x3ca href="https://wpdevstudio.store/?page_id=2333" target="_blank" rel="noopener">согласие на получение новостей и рекламных писем MITKIN\x3c/a>.\x3c/span>\x3c/label>\x3cp class="mitkin-newsletter-error" role="alert" hidden>Подтвердите согласие на получение рассылки.\x3c/p>';
                footer.insertBefore(box, footer.querySelector('.b-unisender-form__button-box'));
            }
            var input = form.querySelector('[name="newsletter-consent"]');
            var error = form.querySelector('.mitkin-newsletter-error');
            error.id = 'mitkin-newsletter-error-' + index;
            input.setAttribute('aria-describedby', error.id);
            if (!input.dataset.mitkinBound) {
                input.dataset.mitkinBound = '1';
                input.addEventListener('change', function () {
                    error.hidden = input.checked;
                    input.setAttribute('aria-invalid', String(!input.checked));
                });
            }
            if (!form.querySelector('.mitkin-newsletter-note')) {
                var note = document.createElement('p'); note.className = 'mitkin-newsletter-note';
                note.innerHTML = 'Нажимая кнопку «Получить приглашение», я подтверждаю \x3ca href="https://wpdevstudio.store/?page_id=2333" target="_blank" rel="noopener">согласие на получение новостей и рекламных писем MITKIN\x3c/a>.';
                footer.appendChild(note);
                var privacy = document.createElement('p'); privacy.className = 'mitkin-newsletter-privacy';
                privacy.innerHTML = '\x3ca href="https://wpdevstudio.store/privacy-policy/" target="_blank" rel="noopener">Политика конфиденциальности\x3c/a>';
                footer.appendChild(privacy);
            }
            var submit = form.querySelector('.b-unisender-form__submit-button');
            if (submit) submit.textContent = 'Получить приглашение';
            if (submit && submit.tagName !== 'BUTTON') {
                submit.setAttribute('role', 'button');
                submit.tabIndex = 0;
                if (!submit.dataset.mitkinKeyboard) {
                    submit.dataset.mitkinKeyboard = '1';
                    submit.addEventListener('keydown', function (e) {
                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); submit.click(); }
                    });
                }
            }
        });
    }
    document.addEventListener('click', function (e) {
        var submit = e.target.closest('.b-unisender-form__submit-button');
        if (!submit) return;
        var form = submit.closest('.b-unisender-form');
        var consent = form.querySelector('[name="newsletter-consent"]');
        if (!consent || consent.checked) return;
        e.preventDefault(); e.stopImmediatePropagation();
        form.querySelector('.mitkin-newsletter-error').hidden = false;
        consent.setAttribute('aria-invalid', 'true');
        consent.focus();
    }, true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
    new MutationObserver(function (changes) {
        if (changes.some(function (c) { return Array.from(c.addedNodes).some(function (n) { return n.nodeType === 1 && (n.matches('.b-unisender-form') || n.querySelector('.b-unisender-form')); }); })) setup();
    }).observe(document.documentElement, {childList:true, subtree:true});
})();
