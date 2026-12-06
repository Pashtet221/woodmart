(function ($) {
    'use strict';
    $(function () {
        var page = document.querySelector('.mitkin-single-product');
        if (!page) return;
        function slider(section) {
            var track = section.querySelector('.mitkin-slider-track');
            var buttons = section.querySelectorAll('[data-direction]');
            function sync() {
                var overflow = track.scrollWidth > track.clientWidth + 2;
                section.querySelector('.mitkin-slider-controls').hidden = !overflow;
                buttons.forEach(function (b) {b.disabled = !overflow || (Number(b.dataset.direction) < 0 ? track.scrollLeft < 2 : track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);});
            }
            buttons.forEach(function (b) {b.addEventListener('click',function () {track.scrollBy({left:Number(b.dataset.direction)*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});});
            track.addEventListener('scroll',sync,{passive:true});
            track.addEventListener('keydown',function (e) {if(e.target!==track || !['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();track.scrollBy({left:(e.key==='ArrowRight'?1:-1)*track.clientWidth,behavior:'auto'});});
            if (window.ResizeObserver) new ResizeObserver(sync).observe(track);
            else window.addEventListener('resize',sync);
            track.querySelectorAll('img').forEach(function (img) {img.addEventListener('load',sync,{once:true});});
            sync();
        }
        page.querySelectorAll('.mitkin-product-slider:not([hidden])').forEach(slider);
        var current = Number(page.id.replace('product-',''));
        var recent;
        try {
            var saved = JSON.parse(localStorage.getItem('mitkin_recent_products') || '[]');
            var history = Array.isArray(saved) ? Array.from(new Set(saved.filter(function (id) {return Number.isSafeInteger(id) && id > 0;}))).slice(0,20) : [];
            recent = history.filter(function (id) {return id !== current;}).slice(0,12);
            localStorage.setItem('mitkin_recent_products',JSON.stringify([current].concat(recent).slice(0,20)));
        } catch (e) {return;}
        var section = page.querySelector('[data-kind="recent"]');
        if (!recent.length || !section || !window.mitkinDiscovery) return;
        $.post(mitkinDiscovery.url,{ids:recent.join(','),current:current}).done(function (response) {
            if (!response.success || !response.data.ids.length || !response.data.html) return;
            $(section).find('.mitkin-slider-track').html(response.data.html);
            section.hidden = false;
            slider(section);
            // Re-initialise native card behaviours for newly inserted public product markup.
            $(document).trigger('wdRecentlyViewedProductLoaded');
        });
    });
})(jQuery);
