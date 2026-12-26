/* Server-rendered cards reuse the existing WooCommerce form and gallery modules. */
(function () {
    'use strict';
    if (window.mitkinServerCardControls) return;
    window.mitkinServerCardControls = true;
    function close(card, focus) {
        card.classList.remove('mk-card-expanded');
        card.classList.add('mk-card-complete');
        var button = card.querySelector('.mk-card-open');
        if (button) { button.setAttribute('aria-expanded', 'false'); if (focus) button.focus(); }
    }
    document.addEventListener('click', function (event) {
        if (!(event.target instanceof Element)) return;
        var card = event.target.closest('[data-mitkin-server-card]');
        if (!card) return;
        if (event.target.closest('.mk-overlay-close')) { close(card, true); return; }
        var button = event.target.closest('.mk-card-open');
        if (!button) return;
        var expanded = card.classList.toggle('mk-card-expanded');
        card.classList.remove('mk-card-complete');
        button.setAttribute('aria-expanded', String(expanded));
        if (expanded) {
            var status = card.querySelector('.mk-card-added');
            if (status) status.classList.remove('mk-visible');
            clearTimeout(card.mkToast);
            var field = card.querySelector('.mk-card-overlay .wd-swatch[tabindex="0"],.mk-card-overlay select,.mk-card-overlay .single_add_to_cart_button,.mk-card-overlay a.button');
            if (field) field.focus();
        }
    });
    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !(event.target instanceof Element)) return;
        var card = event.target.closest('[data-mitkin-server-card]');
        if (card) close(card, true);
    });
    function update(card) {
        var form = card.querySelector('form.variations_form');
        if (!form) return;
        var id = form.querySelector('[name=variation_id]');
        var valid = id && Number(id.value) > 0 && !form.querySelector('.single_add_to_cart_button.disabled');
        card.querySelectorAll('.mk-card-overlay .wd-add-btn>a,.mk-card-overlay .single_add_to_cart_button').forEach(function (button) {
            button.setAttribute('aria-disabled', valid ? 'false' : 'true');
            var label = button.querySelector('.wd-action-text');
            if (label && label.textContent !== 'В корзину') label.textContent = 'В корзину';
        });
    }
    var observed = new WeakSet();
    var wooBound = false;
    function bindWoo() {
        if (wooBound || !window.jQuery) return;
        wooBound = true;
        var $ = window.jQuery;
        $(document).on('found_variation.mkServerCards show_variation.mkServerCards reset_data.mkServerCards woocommerce_variation_has_changed.mkServerCards reload_product_variations.mkServerCards', '[data-mitkin-server-card] form.variations_form', function () {
            var form = this;
            setTimeout(function () {
                if (form.mkRequested && Array.isArray($(form).data('product_variations'))) {
                    Object.keys(form.mkRequested).forEach(function (name) {
                        var select = Array.from(form.querySelectorAll('select')).find(function (field) { return field.name === name; });
                        var value = form.mkRequested[name];
                        if (!select || select.value === value) return;
                        if (Array.from(select.options).some(function (option) { return option.value === value && !option.disabled; })) $(select).val(value).trigger('change');
                    });
                }
                var card = form.closest('[data-mitkin-server-card]');
                if (card) update(card);
            }, 120);
        });
    }
    function init() {
        bindWoo();
        document.querySelectorAll('[data-mitkin-server-card]').forEach(function (card) {
            if (observed.has(card)) return;
            observed.add(card);
            update(card);
            new MutationObserver(function () { update(card); }).observe(card, { subtree: true, attributes: true, attributeFilter: ['class', 'value'] });
            ['mouseenter', 'mouseleave'].forEach(function (name) { card.addEventListener(name, function () {
                var status = card.querySelector('.mk-card-added');
                if (!status || !status.classList.contains('mk-visible')) card.classList.remove('mk-card-complete');
            }); });
        });
    }
    new MutationObserver(init).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', bindWoo);
    init();
})();
