(function () {
    if (window.mitkinProductBundle) return;
    window.mitkinProductBundle = true;
    function boot() {
        var sections = document.querySelectorAll('.mitkin-native-bundles');
        if (!sections.length || !window.jQuery) return;
        var $ = window.jQuery, requests = new WeakMap();
        sections.forEach(function (section) {
            var title = section.querySelector(':scope > h2');
            if (title) title.textContent = 'Соберите готовый образ';
            section.setAttribute('aria-label', 'Соберите готовый образ');
            section.querySelectorAll('form.wd-fbt-form').forEach(function (form) {
                var status = document.createElement('div'); status.className = 'mitkin-bundle-status';
                status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
                form.appendChild(status);
                var button = form.querySelector('.wd-fbt-purchase-btn');
                if (!button) return;
                var label = button.textContent;
                form.mitkinBundleMessage = function (message, success) {
                    clearTimeout(form.mitkinBundleTimer); status.textContent = message;
                    button.textContent = success ? 'Образ добавлен' : label;
                    button.classList.toggle('mitkin-bundle-added', success);
                    form.mitkinBundleTimer = setTimeout(function () {button.textContent = label; button.classList.remove('mitkin-bundle-added');}, 6000);
                };
                button.addEventListener('click', function () {if (!button.classList.contains('wd-disabled')) status.textContent = 'Добавляем образ…';});
            });
        });
        function params(settings) {return new URLSearchParams(typeof settings.data === 'string' ? settings.data : settings.data || {});}
        $(document).on('ajaxSend.mitkinBundle', function (event, xhr, settings) {
            var data = params(settings);
            if (data.get('action') !== 'woodmart_purchasable_fbt_products') return;
            var form = Array.from(document.querySelectorAll('.mitkin-native-bundles form.wd-fbt-form')).find(function (f) {
                return f.querySelector('[name="wd-fbt-bundle-id"]').value === data.get('bundle_id') && f.querySelector('[name="wd-fbt-main-product"]').value === data.get('main_product');
            });
            if (form) requests.set(xhr, form);
        });
        $(document).on('ajaxSuccess.mitkinBundle', function (event, xhr, settings, response) {
            var form = requests.get(xhr); if (!form) return;
            var success = response && response.fragments && !(response.notices && /woocommerce-error|class=["'][^"']*error/.test(response.notices));
            form.mitkinBundleMessage(success ? '✓ Образ добавлен в корзину' : 'Проверьте выбранные размеры и доступность товаров.', !!success);
        });
        $(document).on('ajaxError.mitkinBundle', function (event, xhr) {
            var form = requests.get(xhr); if (form) form.mitkinBundleMessage('Не удалось добавить образ. Попробуйте ещё раз.', false);
        });
        var mobile = matchMedia('(max-width:767px)');
        function layout() {
            sections.forEach(function (section) {section.querySelectorAll('.wd-carousel').forEach(function (carousel) {
                if (carousel.swiper) {if (carousel.mitkinOriginalTouch === undefined) carousel.mitkinOriginalTouch = carousel.swiper.allowTouchMove; carousel.swiper.allowTouchMove = mobile.matches ? false : carousel.mitkinOriginalTouch;}
            });});
        }
        mobile.addEventListener('change', layout); window.addEventListener('load', layout); layout();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
