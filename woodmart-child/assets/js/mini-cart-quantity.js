(function () {
    if (window.mitkinMiniCartQuantity) return;
    window.mitkinMiniCartQuantity = true;
    function boot() {
        if (!window.jQuery || !window.woodmartThemeModule) return;
        var $ = window.jQuery, loading = false, pending = false, nativePromise;
        function nativeReady() {
            if (woodmartThemeModule.miniCartQuantity) return Promise.resolve();
            if (!nativePromise) nativePromise = new Promise(function (resolve, reject) {
                var script = document.createElement('script');
                script.src = '/wp-content/themes/woodmart/js/scripts/wc/miniCartQuantity.min.js';
                script.onload = resolve; script.onerror = function () {nativePromise = null; reject(Error('Quantity unavailable'));};
                document.head.appendChild(script);
            });
            return nativePromise;
        }
        var items = new Map();
        function render(row, item) {
            var limits = item.quantity_limits || {};
            if (limits.editable === false || limits.maximum === 1) {row.dataset.mitkinQtyFixed = '1'; return;}
            var price = row.querySelector('span.quantity');
            if (!price) return;
            var quantity = /^\s*(\d+)\s*[×x]/.exec(price.textContent);
            var wrap = document.createElement('div'); wrap.className = 'quantity mitkin-mini-quantity';
            var input = document.createElement('input'); input.type = 'number'; input.className = 'qty';
            input.value = quantity ? Number(quantity[1]) : item.quantity;
            input.min = Math.max(1, limits.minimum || 1); input.step = limits.multiple_of || 1;
            if (limits.maximum) input.max = limits.maximum;
            input.setAttribute('aria-label', 'Количество: ' + item.name);
            [-1, 1].forEach(function (direction) {
                var button = document.createElement('button'); button.type = 'button'; button.textContent = direction < 0 ? '−' : '+';
                button.dataset.mitkinQtyDirection = direction;
                button.setAttribute('aria-label', direction < 0 ? 'Уменьшить количество' : 'Увеличить количество');
                if (direction < 0) wrap.appendChild(button); else {wrap.appendChild(input); wrap.appendChild(button);}
            });
            price.before(wrap);
        }
        function prepare() {
            var unknown = false;
            document.querySelectorAll('.cart-widget-side .woocommerce-mini-cart-item[data-key]').forEach(function (row) {
                if (row.querySelector('input.qty') || row.dataset.mitkinQtyFixed) return;
                if (items.has(row.dataset.key)) render(row, items.get(row.dataset.key)); else unknown = true;
            });
            if (!unknown) return;
            if (loading) {pending = true; return;}
            loading = true;
            Promise.all([fetch('/wp-json/wc/store/v1/cart', {credentials:'same-origin', cache:'no-store'}).then(function (r) {if (!r.ok) throw Error(); return r.json();}), nativeReady()]).then(function (results) {
                results[0].items.forEach(function (item) {items.set(item.key, item);});
                document.querySelectorAll('.cart-widget-side .woocommerce-mini-cart-item[data-key]').forEach(function (row) {if (!items.has(row.dataset.key)) row.dataset.mitkinQtyFixed = '1';});
                prepare();
            }).catch(function () {}).finally(function () {loading = false; if (pending) {pending = false; prepare();}});
        }
        $(document).on('click.mitkinMiniQty', '.mitkin-mini-quantity button[data-mitkin-qty-direction]', function () {
            var input = this.parentElement.querySelector('input.qty');
            var value = Number(input.value) + Number(this.dataset.mitkinQtyDirection) * Number(input.step);
            input.value = Math.max(Number(input.min), Math.min(Number(input.max) || Infinity, value));
            $(input).trigger('change');
        });
        $(document.body).on('wc_fragments_loaded wc_fragments_refreshed added_to_cart removed_from_cart', prepare);
        // Hydrate replaced rows in the same rendering frame, before the browser paints.
        new MutationObserver(function (records) {if (records.some(function (r) {return Array.from(r.addedNodes).some(function (n) {return n.nodeType === 1 && (n.matches('.woocommerce-mini-cart-item,.widget_shopping_cart_content') || n.querySelector('.woocommerce-mini-cart-item'));});})) prepare();}).observe(document.body, {childList:true, subtree:true});
        prepare();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
