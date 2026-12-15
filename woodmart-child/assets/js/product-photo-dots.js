(function () {
    if (window.mitkinProductPhotoDots) return;
    window.mitkinProductPhotoDots = true;
    function init() {
        var gallery = document.querySelector('.mitkin-single-product .mitkin-product-gallery');
        if (!gallery || gallery.classList.contains('mitkin-product-gallery--empty')) return;
        var wrap = document.createElement('div');
        wrap.className = 'mitkin-product-gallery-wrap';
        gallery.before(wrap); wrap.appendChild(gallery);
        var dots = document.createElement('div');
        dots.className = 'mitkin-gallery-dots';
        dots.setAttribute('role', 'group'); dots.setAttribute('aria-label', 'Фотографии товара');
        wrap.appendChild(dots);
        function photos() { return Array.from(gallery.querySelectorAll(':scope > .mitkin-product-photo')); }
        function sync() {
            var items = photos(), left = gallery.getBoundingClientRect().left, active = 0, distance = Infinity;
            items.forEach(function (photo, index) {
                var delta = Math.abs(photo.getBoundingClientRect().left - left);
                if (delta < distance) {distance = delta; active = index;}
            });
            dots.hidden = items.length < 2;
            if (dots.children.length !== items.length) {
                dots.replaceChildren();
                items.forEach(function (photo, index) {
                    var button = document.createElement('button'); button.type = 'button';
                    button.setAttribute('aria-label', 'Фото ' + (index + 1) + ' из ' + items.length);
                    button.addEventListener('click', function () {
                        var current = photos()[index];
                        if (current) gallery.scrollTo({left: gallery.scrollLeft + current.getBoundingClientRect().left - gallery.getBoundingClientRect().left, behavior: 'smooth'});
                    });
                    dots.appendChild(button);
                });
            }
            Array.from(dots.children).forEach(function (button, index) {button.setAttribute('aria-current', index === active ? 'true' : 'false');});
        }
        var frame;
        function schedule() {cancelAnimationFrame(frame); frame = requestAnimationFrame(sync);}
        gallery.addEventListener('scroll', schedule, {passive: true});
        new MutationObserver(schedule).observe(gallery, {childList: true});
        new ResizeObserver(schedule).observe(gallery);
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
