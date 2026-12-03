/* WooCommerce owns submission, payment selection, shipping calculation and AJAX replacement. */
(function ($) {
    'use strict';

    function formatRussianPhone(value) {
        var digits = value.replace(/\D/g, '');
        if (!digits) return '';
        if (digits[0] === '8' && (digits.length === 1 || digits.length === 11)) digits = '7' + digits.slice(1);
        else if (digits[0] !== '7') digits = '7' + digits;
        var national = digits.slice(1, 11);
        var result = '+7';
        if (national.length) result += ' (' + national.slice(0, 3);
        if (national.length >= 3) result += ')';
        if (national.length > 3) result += ' ' + national.slice(3, 6);
        if (national.length > 6) result += '-' + national.slice(6, 8);
        if (national.length > 8) result += '-' + national.slice(8, 10);
        return result;
    }

    function initializePhone() {
        var phone = document.getElementById('billing_phone');
        if (phone && phone.value) phone.value = formatRussianPhone(phone.value);
    }

    function decorateMethods() {
        var $form = $('.mitkin-checkout-form');
        // Known gateway IDs only; WooCommerce still owns availability and submission.
        var labels = {cod: 'Оформить заказ', yookassa_epl: 'Перейти к оплате'};
        var method = $form.find('input[name="payment_method"]:checked').val();
        if (labels[method]) {
            $form.find('#place_order').text(labels[method]).val(labels[method]).attr('data-value', labels[method]);
        }

        $form.find('#shipping_method li').each(function () {
            var $row = $(this);
            var $input = $row.find('input.shipping_method').first();
            $row.toggleClass('mitkin-method-selected', $input.is(':checked') || $input.attr('type') === 'hidden');
        });
        var $selected = $form.find('input.shipping_method:checked,input.shipping_method[type="hidden"]');
        var pickup = $selected.length > 0 && $selected.toArray().every(function (input) {
            var $row = $(input).closest('li');
            return input.value.indexOf('official_cdek') === 0 &&
                ($row.find('.open-pvz-btn').length > 0 || /пункт|пвз|pick.?up/i.test($row.find('label').first().text()));
        });
        $form.find('.mitkin-address-fields').toggleClass('mitkin-pickup-address', pickup);
        $form.find('#billing_address_1_field,#shipping_address_1_field').each(function () {
            $(this).toggleClass('validate-required', !pickup).toggleClass('woocommerce-invalid', false);
            $(this).find('input').prop('required', !pickup).attr('aria-required', String(!pickup));
        });
        $form.find('.wc_payment_methods > li').each(function () {
            $(this).toggleClass('mitkin-method-selected', $(this).find('input[name="payment_method"]').is(':checked'));
        });
    }

    $(function () {
        initializePhone();
        decorateMethods();
        $(document).on('input', '.mitkin-checkout-form #billing_phone', function () {
            var raw = this.value;
            var digitCount = raw.slice(0, this.selectionStart).replace(/\D/g, '').length;
            var digits = raw.replace(/\D/g, '');
            if (digits && digits[0] !== '7' && !(digits[0] === '8' && (digits.length === 1 || digits.length === 11))) digitCount++;
            this.value = formatRussianPhone(raw);
            var caret = 0, seen = 0;
            while (caret < this.value.length && seen < digitCount) {
                if (/\d/.test(this.value[caret])) seen++;
                caret++;
            }
            this.setSelectionRange(caret, caret);
        }).on('paste', '.mitkin-checkout-form #billing_phone', function (event) {
            var clipboard = event.originalEvent.clipboardData;
            var value = clipboard && clipboard.getData('text');
            if (value && value.replace(/\D/g, '').length >= 10) {
                event.preventDefault();
                this.value = formatRussianPhone(value);
                this.dispatchEvent(new Event('input', {bubbles: true}));
                this.setSelectionRange(this.value.length, this.value.length);
            }
        }).on('blur', '.mitkin-checkout-form #billing_phone', function () {
            if (this.value === '+7') this.value = '';
        });
        $(document.body).on('updated_checkout payment_method_selected', decorateMethods);
        $(document).on('change', '.mitkin-checkout-form input.shipping_method, .mitkin-checkout-form input[name="payment_method"]', decorateMethods);
        $(document.body).on('checkout_error', function () {
            $('.mitkin-checkout .woocommerce-invalid').closest('details').prop('open', true);
            $('.woocommerce-error li[data-id]').each(function () {
                var key = $(this).attr('data-id');
                var field = document.getElementById(key) || document.getElementById(key + '_field');
                if (field) $(field).closest('details').prop('open', true);
            });
        });
    });
})(jQuery);
