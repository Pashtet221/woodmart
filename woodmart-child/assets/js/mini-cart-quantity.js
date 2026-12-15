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
        function prepare() {
            var rows = Array.from(document.querySelectorAll('.cart-widget-side .woocommerce-mini-cart-item[data-key]')).filter(function (row) {return !row.querySelector('input.qty') && !row.dataset.mitkinQtyFixed;});
            if (!rows.length) return;
            if (loading) {pending = true; return;}
            loading = true;
            Promise.all([fetch('/wp-json/wc/store/v1/cart', {credentials:'same-origin', cache:'no-store'}).then(function (r) {if (!r.ok) throw Error(); return r.json();}), nativeReady()]).then(function (results) {
                rows.forEach(function (row) {
                    if (!row.isConnected || row.querySelector('input.qty')) return;
                    var item = results[0].items.find(function (item) {return item.key === row.dataset.key;});
                    if (!item) return;
                    var limits = item.quantity_limits || {};
                    if (limits.editable === false || limits.maximum === 1) {row.dataset.mitkinQtyFixed = '1'; return;}
                    var wrap = document.createElement('div'); wrap.className = 'quantity mitkin-mini-quantity';
                    var input = document.createElement('input'); input.type = 'number'; input.className = 'qty'; input.value = item.quantity;
                    input.min = Math.max(1, limits.minimum || 1); input.step = limits.multiple_of || 1;
                    if (limits.maximum) input.max = limits.maximum;
                    input.setAttribute('aria-label', 'Количество: ' + item.name);
                    [-1, 1].forEach(function (direction) {
                        var button = document.createElement('button'); button.type = 'button'; button.textContent = direction < 0 ? '−' : '+';
                        button.setAttribute('aria-label', direction < 0 ? 'Уменьшить количество' : 'Увеличить количество');
                        button.addEventListener('click', function () {
                            var value = Number(input.value) + direction * Number(input.step), max = Number(input.max) || Infinity;
                            input.value = Math.max(Number(input.min), Math.min(max, value));
                            $(input).trigger('change');
                        });
                        if (direction < 0) wrap.appendChild(button); else {wrap.appendChild(input); wrap.appendChild(button);}
                    });
                    var price = row.querySelector('span.quantity'); if (price) price.before(wrap);
                });
            }).catch(function () {}).finally(function () {loading = false; if (pending) {pending = false; prepare();}});
        }
        var timer;
        function schedule() {clearTimeout(timer); timer = setTimeout(prepare, 60);}
        $(document.body).on('wc_fragments_loaded wc_fragments_refreshed added_to_cart removed_from_cart', schedule);
        new MutationObserver(function (records) {if (records.some(function (r) {return Array.from(r.addedNodes).some(function (n) {return n.nodeType === 1 && (n.matches('.woocommerce-mini-cart-item,.widget_shopping_cart_content') || n.querySelector('.woocommerce-mini-cart-item'));});})) schedule();}).observe(document.body, {childList:true, subtree:true});
        prepare();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
