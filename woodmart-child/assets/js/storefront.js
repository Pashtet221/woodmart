/* WooCommerce owns requests, quantities, validation and fragment replacement. */
(function ($) {
    'use strict';
    var pending = 0;
    var cardRequest = null;
    $.ajaxPrefilter(function (options) {
        if (cardRequest && options.data === cardRequest &&
            /(?:^|&)action=woodmart_ajax_add_to_cart(?:&|$)/.test(options.data) &&
            window.mitkinStorefront) {
            options.url = mitkinStorefront.addToCartUrl;
            cardRequest = null;
        }
    });

    function showStatus(message) {
        var $cart = $('.cart-widget-side');
        var $status = $cart.find('.mitkin-cart-status');
        if (!$status.length) {
            $status = $('<p class="mitkin-cart-status" role="status" aria-live="polite"></p>');
            $cart.find('.wd-heading').after($status);
        }
        $status.text(message);
        $cart.toggleClass('mitkin-cart-pending', pending > 0).attr('aria-busy', pending > 0 ? 'true' : 'false');
        $cart.find('.checkout').attr('aria-disabled', pending > 0 ? 'true' : 'false');
    }

    function openCart() {
        // The checkout already shows the live order summary.
        if (document.body.classList.contains('woocommerce-checkout')) return;
        var $cart = $('.cart-widget-side');
        if (!$cart.length) return;
        $cart.addClass('wd-opened');
        $('.wd-close-side').addClass('wd-close-side-opened');
    }

    function updateCartLabel() {
        $('.cart-widget-side .checkout,.wd-dropdown-cart .checkout').text('Оформить заказ');
    }

    $(function () {
        updateCartLabel();
        $(document.body).on('wc_fragments_loaded.mitkinLabel wc_fragments_refreshed.mitkinLabel added_to_cart.mitkinLabel', updateCartLabel);
        $(document.body).on('adding_to_cart.mitkin', function (event, button, data) {
            cardRequest = button && $(button).closest('.mk-state-card').length ? data : null;
            pending += 1;
            openCart();
            showStatus('Добавляем товар…');
        }).on('added_to_cart.mitkin', function () {
            pending = Math.max(0, pending - 1);
            showStatus(pending ? 'Добавляем товар…' : 'Товар добавлен');
        }).on('not_added_to_cart.mitkin', function () {
            pending = Math.max(0, pending - 1);
            showStatus('Не удалось добавить товар. Проверьте выбранные параметры.');
        });
        $(document).on('click.mitkin', '.cart-widget-side .checkout', function (event) {
            if (pending) event.preventDefault();
        });
        $(document).ajaxComplete(function (event, xhr, settings) {
            if (!pending || !/wc-ajax=add_to_cart|action=woodmart_ajax_add_to_cart/.test(settings.url + '&' + settings.data)) return;
            if (xhr.status >= 400 || !xhr.responseJSON || xhr.responseJSON.error) {
                pending = Math.max(0, pending - 1);
                showStatus('Не удалось добавить товар. Попробуйте ещё раз.');
            }
        });
    });
})(jQuery);
(function () {
    function restore() {
        var fallback = document.querySelector('.mitkin-header-banner-fallback');
        if (!fallback) return;
        if (document.querySelector('.wd-hb-wrapp:not(.mitkin-header-banner-fallback)')) {fallback.remove(); return;}
        var header = document.querySelector('.whb-header');
        if (header) header.before(fallback);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restore); else restore();
})();
