/* WooCommerce owns submission, payment selection, shipping calculation and AJAX replacement. */
(function ($) {
    'use strict';

    var removing = null;
    var restoring = false;
    var editing = null;
    var quantityTimer = null;
    var quantityControl = null;
    function lockEditControls(locked) {
        $('.mitkin-item-qty,.mitkin-item-size,.mitkin-qty-button,#place_order').each(function () {
            var $control = $(this);
            if (locked) {
                if (typeof $control.data('mitkin-edit-disabled') === 'undefined') $control.data('mitkin-edit-disabled', this.disabled);
                $control.prop('disabled', true);
            }
            else if (typeof $control.data('mitkin-edit-disabled') !== 'undefined') $control.prop('disabled', $control.data('mitkin-edit-disabled')).removeData('mitkin-edit-disabled');
        });
    }
    function finishEdit(failed, message) {
        clearTimeout(quantityTimer); quantityTimer = null; quantityControl = null;
        if (failed) $('.mitkin-edit-pending .mitkin-item-qty,.mitkin-edit-pending .mitkin-item-size').each(function () { this.value = this.dataset.current; });
        $('.mitkin-edit-request').remove();
        $('.mitkin-edit-pending').removeClass('mitkin-edit-pending').removeAttr('aria-busy');
        lockEditControls(false);
        editing = null;
        if (failed && message) {
            var $notices = $('.mitkin-checkout > .woocommerce-notices-wrapper').first();
            $notices.empty().append($('<ul>', {'class':'woocommerce-error', role:'alert'}).append($('<li>').text(message)));
        }
    }
    function editItem(control, action, value) {
        if (removing || (editing && control !== quantityControl) || !window.mitkinCheckout || !window.wc_checkout_params) return;
        var $form = $(control).closest('form.checkout');
        var key = control.dataset.cartKey;
        if (!$form.length || !key) return;
        if (String(value) === control.dataset.current) {
            if (quantityControl === control) finishEdit(false);
            return;
        }
        if (action === 'quantity' && (!control.checkValidity() || Number(value) < 1)) {
            control.reportValidity(); control.value = control.dataset.current;
            if (quantityControl === control) finishEdit(false);
            return;
        }
        clearTimeout(quantityTimer);
        $('.mitkin-edit-request').remove();
        var request = {id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),key:key,action:action};
        request[action === 'quantity' ? 'quantity' : 'value'] = value;
        editing = request.id;
        $('<input>', {type:'hidden',name:'mitkin_cart_edit',value:JSON.stringify(request),'class':'mitkin-edit-request'}).appendTo($form);
        $('<input>', {type:'hidden',name:'mitkin_edit_nonce',value:mitkinCheckout.editNonce,'class':'mitkin-edit-request'}).appendTo($form);
        $(control).closest('.cart_item').addClass('mitkin-edit-pending');
        lockEditControls(true);
        if (action === 'quantity') {
            // Collect quick taps into one native totals/shipping request.
            quantityControl = control;
            $(control).add($(control).siblings('.mitkin-qty-button')).each(function () {
                this.disabled = $(this).data('mitkin-edit-disabled');
            });
            $(control).siblings('[data-step="-1"]').prop('disabled', Number(value) <= Number(control.min || 1));
            $(control).siblings('[data-step="1"]').prop('disabled', !!control.max && Number(value) >= Number(control.max));
            quantityTimer = setTimeout(function () {
                quantityTimer = null; quantityControl = null; lockEditControls(true);
                $(document.body).trigger('update_checkout');
            }, 650);
        } else $(document.body).trigger('update_checkout');
    }

    function finishRemoval() {
        $('.mitkin-remove-request').remove();
        $('.mitkin-review-remove').removeAttr('aria-disabled');
        $('#place_order').each(function () {
            var disabled = $(this).data('mitkin-previous-disabled');
            if (typeof disabled !== 'undefined') $(this).prop('disabled', disabled).removeData('mitkin-previous-disabled');
        });
        $('.mitkin-remove-pending').removeClass('mitkin-remove-pending').removeAttr('aria-busy');
        removing = null;
    }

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
        var shippingKey = $form.find('.mitkin-checkout-shipping-methods').attr('data-mitkin-shipping-key') || '';
        var $key = $form.find('input[name="mitkin_shipping_key"]');
        if (!$key.length) $key = $('<input>',{type:'hidden',name:'mitkin_shipping_key'}).appendTo($form);
        $key.val(shippingKey);
        // Known gateway IDs only; WooCommerce still owns availability and submission.
        var labels = {cod: 'Оформить заказ', yookassa_epl: 'Оформить заказ'};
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
        $(document).on('click', '.mitkin-review-remove,.mitkin-cart-undo', function (event) {
            event.preventDefault();
            if (!window.wc_checkout_params || removing || editing) return;
            var $form = $('form.checkout');
            var key = this.dataset.cartKey, nonce = this.dataset.nonce;
            if (!$form.length || !key || !nonce) return;
            restoring = $(this).hasClass('mitkin-cart-undo');
            removing = key;
            $('<input>', {type:'hidden', name:restoring ? 'mitkin_restore_item' : 'mitkin_remove_item', value:key, 'class':'mitkin-remove-request'}).appendTo($form);
            $('<input>', {type:'hidden', name:'mitkin_remove_nonce', value:nonce, 'class':'mitkin-remove-request'}).appendTo($form);
            if (!restoring) {
                $(this).closest('.cart_item').addClass('mitkin-remove-pending').attr('aria-busy','true');
                $('.mitkin-cart-feedback').empty().prop('hidden', false)
                    .append($('<span>').text('Товар удалён. '))
                    .append($('<button>', {type:'button', 'class':'mitkin-cart-undo', text:'Вернуть?', disabled:true}).attr({'data-cart-key':key,'data-nonce':nonce}));
            } else $('.mitkin-cart-undo').prop('disabled', true);
            $form.find('.mitkin-review-remove').attr('aria-disabled','true');
            $form.find('#place_order').each(function () { $(this).data('mitkin-previous-disabled', this.disabled).prop('disabled', true); });
            $(document.body).trigger('update_checkout');
        });
        $('form.checkout').on('checkout_place_order.mitkinRemove', function () { return !removing && !editing && $('.mitkin-review-table .cart_item').length > 0; });
        $(document.body).on('updated_checkout.mitkinRemove', function () {
            if (!removing) return;
            var state = document.querySelector('.mitkin-checkout-cart-state');
            if (!state || state.dataset.key !== removing) return;
            var success = state.dataset.success === '1';
            finishRemoval();
            if (success && restoring) $('.mitkin-cart-feedback').empty().prop('hidden', true);
            else if (success) $('.mitkin-cart-undo').prop('disabled', false);
            else if (!restoring) $('.mitkin-cart-feedback').empty().prop('hidden', true);
            else $('.mitkin-cart-undo').prop('disabled', false);
            if (success && restoring) $('#place_order').each(function () {
                var previous = $(this).data('mitkin-empty-disabled');
                if (typeof previous !== 'undefined') $(this).prop('disabled', previous).removeData('mitkin-empty-disabled');
            });
        });
        $(document.body).on('updated_checkout.mitkinEmpty', function () {
            if (!$('.mitkin-review-table .cart_item').length) $('#place_order').each(function () {
                if (typeof $(this).data('mitkin-empty-disabled') === 'undefined') $(this).data('mitkin-empty-disabled', this.disabled);
                this.disabled = true;
            });
        });
        $(document).ajaxError(function (event, xhr, settings) {
            if (!removing || xhr.statusText === 'abort' || settings.url.indexOf('wc-ajax=update_order_review') < 0) return;
            finishRemoval();
            if (!restoring) $('.mitkin-cart-feedback').empty().prop('hidden', true);
            else $('.mitkin-cart-undo').prop('disabled', false);
            $('.woocommerce-checkout-payment,.woocommerce-checkout-review-order-table').unblock();
            var $notices = $('.mitkin-checkout > .woocommerce-notices-wrapper').first();
            if ($notices.length) $notices.empty().append($('<ul>', {'class':'woocommerce-error', role:'alert'}).append($('<li>').text('Не удалось удалить товар. Повторите попытку.')));
            $(document.body).trigger('checkout_error');
        });

        $(document).on('click', '.mitkin-qty-button', function () {
            var input = $(this).siblings('.mitkin-item-qty')[0];
            if (!input || removing || (editing && input !== quantityControl)) return;
            input.value = Number(input.value) + Number(this.dataset.step);
            $(input).trigger('change');
        }).on('change', '.mitkin-item-qty', function () { editItem(this, 'quantity', this.value); })
          .on('change', '.mitkin-item-size', function () { editItem(this, 'size', this.value); });
        // An address/payment refresh can submit the queued edit before its timer.
        $(document).ajaxSend(function (event, xhr, settings) {
            if (!editing || settings.url.indexOf('wc-ajax=update_order_review') < 0) return;
            clearTimeout(quantityTimer); quantityTimer = null; quantityControl = null;
            lockEditControls(true);
            $('.mitkin-edit-pending').attr('aria-busy', 'true');
        });
        $(document.body).on('updated_checkout.mitkinEdit', function () {
            if (!editing) return;
            var state = document.querySelector('.mitkin-checkout-edit-state');
            if (state && state.dataset.id === editing) finishEdit(state.dataset.success !== '1', state.dataset.message);
        });
        $(document).ajaxError(function (event, xhr, settings) {
            if (!editing || xhr.statusText === 'abort' || settings.url.indexOf('wc-ajax=update_order_review') < 0) return;
            finishEdit(true, 'Не удалось изменить товар. Повторите попытку.');
            $('.woocommerce-checkout-payment,.woocommerce-checkout-review-order-table').unblock();
        });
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

/* One city update after typing/selection, plus CDEK coordinates from the returned offices. */
(function($){
    'use strict';
    $(function(){
        if(!document.querySelector('.mitkin-checkout-form'))return;
        // Replace only the carrier's known duplicate input listener; native WC address/payment handling stays intact.
        $(document.body).off('input','#billing_city, #billing_postcode, #shipping_city, #shipping_postcode, input[name=payment_method]');
        document.querySelectorAll('#billing_city,#shipping_city').forEach(function(input){
            var list=document.createElement('ul'),timer,refresh,controller,query='',committed=input.value;
            list.id=input.id+'-suggestions';list.className='mitkin-city-list';list.hidden=true;list.setAttribute('role','listbox');input.after(list);
            input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');input.autocomplete='off';
            function close(){list.hidden=true;input.setAttribute('aria-expanded','false');}
            function commit(){clearTimeout(refresh);if(list.contains(document.activeElement)||input.value===committed)return;committed=input.value;$('.cdek-office-code').val('');$('.cdek-office-info').remove();if(window.mitkinCheckout&&mitkinCheckout.inlineOfficeReset){$(document.body).trigger('update_checkout');}else if(window.cdek&&window.cdek.saver){var destination=committed;$.post(window.cdek.saver,{code:null}).always(function(){if(committed===destination)$(document.body).trigger('update_checkout');});}else $(document.body).trigger('update_checkout');}
            function choose(city){input.value=city.city;var region=document.getElementById(input.id.replace('_city','_state'));if(region&&city.region)region.value=city.region;close();input.focus();commit();}
            input.addEventListener('change',function(e){e.stopPropagation();commit();});
            input.addEventListener('keydown',function(e){
                // Avoid a second native typing timer; blur and choice still refresh native checkout.
                if(e.key!=='Tab')e.stopPropagation();
                if(e.key==='Escape'){close();return;}
                if(e.key==='Enter'&&!list.hidden){e.preventDefault();var first=list.querySelector('button');if(first)first.click();return;}
                if(e.key==='ArrowDown'&&!list.hidden){e.preventDefault();var b=list.querySelector('button');if(b)b.focus();}
            });
            list.addEventListener('keydown',function(e){var buttons=Array.from(list.querySelectorAll('button')),i=buttons.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();}if(e.key==='Escape'){close();input.focus();}});
            input.addEventListener('input',function(){
                clearTimeout(timer);clearTimeout(refresh);if(controller)controller.abort();query=input.value.trim();close();
                refresh=setTimeout(commit,1100);
                if(query.length<2||!window.mitkinCheckout||!mitkinCheckout.citiesUrl)return;
                timer=setTimeout(function(){
                    var requested=query;controller=new AbortController();
                    fetch(mitkinCheckout.citiesUrl+'&q='+encodeURIComponent(requested),{credentials:'same-origin',signal:controller.signal}).then(function(r){if(!r.ok)throw Error();return r.json();}).then(function(result){
                        if(input.value.trim()!==requested||!result.success||!Array.isArray(result.data))return;
                        list.replaceChildren();result.data.forEach(function(city){var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=city.label;b.setAttribute('role','option');b.addEventListener('mousedown',function(e){e.preventDefault();});b.addEventListener('click',function(){choose(city);});li.append(b);list.append(li);});list.hidden=!list.children.length;input.setAttribute('aria-expanded',String(!list.hidden));
                    }).catch(function(){/* Free city entry remains available if carrier suggestions fail. */});
                },300);
            });
            input.addEventListener('blur',function(){setTimeout(function(){if(!list.contains(document.activeElement)){commit();close();}},150);});
            list.addEventListener('focusout',function(){setTimeout(function(){if(document.activeElement!==input&&!list.contains(document.activeElement)){commit();close();}},0);});
            document.addEventListener('click',function(e){if(e.target!==input&&!list.contains(e.target))close();});
        });
        // The widget accepts [longitude, latitude]. This avoids ambiguous city-name geocoding/default Moscow.
        document.addEventListener('click',function(e){
            var button=e.target.closest('.open-pvz-btn');if(!button)return;
            var city=document.querySelector($('#ship-to-different-address-checkbox').is(':checked')?'#shipping_city':'#billing_city');
            if(city&&city.value.trim()&&button.dataset.city&&city.value.trim().toLocaleLowerCase()!==button.dataset.city.trim().toLocaleLowerCase()){e.preventDefault();e.stopImmediatePropagation();$(document.body).trigger('update_checkout');return;}
            try{
                var offices=JSON.parse(button.querySelector('script').textContent),point=offices.find(function(p){return p.location&&Number.isFinite(Number(p.location.longitude))&&Number.isFinite(Number(p.location.latitude));});
                if(point)$(button).data('city',[Number(point.location.longitude),Number(point.location.latitude)]);
            }catch(ignore){/* Keep the carrier's native city-name fallback. */}
        },true);
    });
})(jQuery);
