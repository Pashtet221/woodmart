/* One purchase form owns variation matching, stock, price, quantity and submission. */
(function ($) {
    'use strict';
    $(function () {
        var page = document.querySelector('.mitkin-single-product');
        if (!page || window.mitkinStickyPurchase) return;
        var purchase = page.querySelector('.mitkin-product-purchase');
        var form = purchase && purchase.querySelector('form.cart');
        var originalButton = form && form.querySelector('.single_add_to_cart_button');
        if (!originalButton) return;
        window.mitkinStickyPurchase = true;
        var bar = document.createElement('section');
        bar.className = 'mitkin-sticky-cart';
        bar.setAttribute('aria-label', 'Быстрая покупка товара');
        bar.setAttribute('aria-hidden', 'true');bar.inert = true;
        var product = document.createElement('div');product.className = 'mitkin-sticky-cart-product';
        var name = document.createElement('div');name.className = 'mitkin-sticky-cart-name';
        name.textContent = purchase.querySelector('.product_title')?.textContent.trim() || '';
        var price = document.createElement('div');price.className = 'mitkin-sticky-cart-price';product.append(name, price);
        var fields = document.createElement('div');fields.className = 'mitkin-sticky-cart-fields';
        var mirrors = [];
        form.querySelectorAll('select[name^="attribute_"]').forEach(function (original, index) {
            var label = document.createElement('label');label.className = 'mitkin-sticky-cart-field';
            var caption = document.createElement('span');
            var originalLabel = original.closest('tr')?.querySelector('label')?.textContent.replace(/[:：]/g, '').trim() || 'Параметр';
            caption.textContent = /color|colour|цвет/i.test(original.name + originalLabel) ? 'Цвет' : /size|размер/i.test(original.name + originalLabel) ? 'Размер' : originalLabel;
            var select = document.createElement('select');
            select.id = 'mitkin-sticky-choice-' + index;select.setAttribute('aria-label', caption.textContent);
            // Mirror selects deliberately have no name and belong to no form.
            label.append(caption, select);fields.append(label);
            mirrors.push({original:original,select:select,caption:caption.textContent,signature:''});
            select.addEventListener('change', function () { $(original).val(select.value).trigger('change');schedule(); });
        });
        if (!mirrors.length) fields.hidden = true;
        var button = document.createElement('button');button.type = 'button';button.className = 'mitkin-sticky-cart-submit';button.textContent = 'В корзину';
        button.addEventListener('click', function () { if (!button.disabled) originalButton.click(); });
        bar.append(product, fields, button);document.body.append(bar);document.body.classList.add('mitkin-sticky-cart-ready');
        var queued = false, shown = false;
        function sync() {
            queued = false;
            var originalPrice = purchase.querySelector(':scope > .price');
            var html = originalPrice ? originalPrice.innerHTML : '';
            if (price.innerHTML !== html) price.innerHTML = html;
            mirrors.forEach(function (pair) {
                var options = Array.from(pair.original.options).map(function (option) {
                    var custom = Array.from(pair.original.parentElement.querySelectorAll('.mitkin-variant-options button')).find(function (b) { return b.dataset.value === option.value; });
                    return {value:option.value,text:option.value ? option.textContent : pair.caption,disabled:option.disabled || !!custom?.disabled};
                });
                var signature = JSON.stringify(options);
                if (pair.signature !== signature) {
                    pair.select.replaceChildren();
                    options.forEach(function (item) { var option = new Option(item.text, item.value);option.disabled = item.disabled;pair.select.add(option); });
                    pair.signature = signature;
                }
                pair.select.value = pair.original.value;pair.select.disabled = pair.original.disabled;
            });
            var complete = mirrors.every(function (pair) { return !!pair.original.value; });
            var busy = originalButton.classList.contains('loading') || form.classList.contains('processing');
            button.disabled = !complete || originalButton.disabled || originalButton.classList.contains('disabled') || originalButton.classList.contains('wc-variation-is-unavailable') || busy;
            button.textContent = !complete ? (mirrors.some(function (pair) { return pair.caption === 'Размер' && !pair.original.value; }) ? 'Выберите размер' : 'Выберите параметры') : 'В корзину';
            button.setAttribute('aria-busy', String(busy));
            var top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mitkin-sticky-top')) || 0;
            var rect = originalButton.getBoundingClientRect();
            var visible = rect.height > 0 && rect.bottom <= top;
            var toolbar = document.querySelector('.wd-toolbar');
            var toolbarRect = toolbar?.getBoundingClientRect();
            var bottom = toolbarRect && toolbarRect.top < innerHeight && toolbarRect.bottom >= innerHeight - 1 ? toolbarRect.height : 0;
            bar.style.setProperty('--mitkin-buy-toolbar', bottom + 'px');
            if (shown !== visible) {
                shown = visible;bar.classList.toggle('mitkin-sticky-cart-visible', visible);document.body.classList.toggle('mitkin-sticky-cart-shown', visible);
                bar.setAttribute('aria-hidden', String(!visible));bar.inert = !visible;
                if (!visible && bar.contains(document.activeElement)) originalButton.focus({preventScroll:true});
            }
            document.body.style.setProperty('--mitkin-sticky-cart-space', visible ? (bar.offsetHeight + bottom + 40) + 'px' : '0px');
        }
        function schedule() { if (!queued) { queued = true;requestAnimationFrame(sync); } }
        $(form).on('change.mitkinSticky found_variation.mitkinSticky reset_data.mitkinSticky woocommerce_update_variation_values.mitkinSticky show_variation.mitkinSticky hide_variation.mitkinSticky', schedule);
        $(document.body).on('added_to_cart.mitkinSticky not_added_to_cart.mitkinSticky', schedule);
        new MutationObserver(schedule).observe(purchase, {childList:true,subtree:true,attributes:true,attributeFilter:['disabled','class']});
        new IntersectionObserver(schedule, {threshold:[0,1]}).observe(originalButton);
        new ResizeObserver(schedule).observe(bar);
        window.addEventListener('scroll', schedule, {passive:true});window.addEventListener('resize', schedule);
        sync();
    });
})(jQuery);
