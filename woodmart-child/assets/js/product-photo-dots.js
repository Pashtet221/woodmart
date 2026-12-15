(function () {
    if (window.mitkinProductPhotoDots) return;
    window.mitkinProductPhotoDots = true;
    function init() {
        var dialog = document.querySelector('.mitkin-single-product .mitkin-product-lightbox');
        if (!dialog || dialog.querySelector('.mitkin-photo-dots')) return;
        var counter = dialog.querySelector('.mitkin-photo-counter');
        if (!counter) return;
        var dots = document.createElement('div');
        dots.className = 'mitkin-photo-dots';
        dots.setAttribute('role', 'group');
        dots.setAttribute('aria-label', 'Фотографии товара');
        dialog.appendChild(dots);
        function sync() {
            var photos = document.querySelectorAll('.mitkin-product-gallery > .mitkin-product-photo');
            var active = Math.max(0, parseInt(counter.textContent, 10) - 1 || 0);
            dots.hidden = photos.length < 2;
            if (dots.children.length !== photos.length) {
                dots.replaceChildren();
                photos.forEach(function (photo, index) {
                    var button = document.createElement('button');
                    button.type = 'button';
                    button.setAttribute('aria-label', 'Фото ' + (index + 1) + ' из ' + photos.length);
                    button.addEventListener('click', function () {
                        var current = Math.max(0, parseInt(counter.textContent, 10) - 1 || 0);
                        var arrow = dialog.querySelector(index < current ? '.mitkin-photo-prev' : '.mitkin-photo-next');
                        if (arrow) for (var step = 0; step < Math.abs(index - current); step++) arrow.click();
                    });
                    dots.appendChild(button);
                });
            }
            Array.from(dots.children).forEach(function (button, index) {
                button.setAttribute('aria-current', index === active ? 'true' : 'false');
            });
        }
        new MutationObserver(sync).observe(counter, {childList: true, characterData: true, subtree: true});
        new MutationObserver(sync).observe(dialog, {attributes: true, attributeFilter: ['open']});
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
