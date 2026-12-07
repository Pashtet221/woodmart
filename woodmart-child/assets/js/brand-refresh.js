(function () {
    'use strict';
    if (window.mitkinBrandRefresh) return;
    window.mitkinBrandRefresh = true;
    function boot() {
        var queued=false;
        function top() {
            var bar=document.getElementById('wpadminbar'), offset=bar ? Math.max(0,bar.getBoundingClientRect().bottom) : 0;
            document.querySelectorAll('.whb-header,.whb-main-header,.whb-sticky-header,.whb-clone.whb-sticked').forEach(function(h){var r=h.getBoundingClientRect();if(r.height&&r.top<=offset+4&&r.bottom>offset)offset=r.bottom;});
            document.documentElement.style.setProperty('--mitkin-sticky-top',Math.round(offset)+'px');
            var toolbar=document.querySelector('.elementor-1396 .elementor-element-dd8911d');
            if(toolbar)toolbar.classList.toggle('mk-toolbar-stuck',scrollY>100&&toolbar.getBoundingClientRect().top<=offset+2);
        }
        function sync() {
            queued=false;
            document.querySelectorAll('.mk-state-card').forEach(function(card){
                var row=card.querySelector('.mk-card-price-row'), colours=card.querySelector('.mk-card-colors');
                if(row&&colours&&colours.parentElement!==row)row.insertBefore(colours,row.querySelector('.mk-card-open'));
            });
            top();
        }
        function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
        new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
        window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
        document.querySelectorAll('.whb-header,.whb-clone').forEach(function(h){new MutationObserver(schedule).observe(h,{attributes:true,subtree:true,attributeFilter:['class','style']});});
        document.addEventListener('transitionend',schedule,true);sync();
        function wake(card){
            document.querySelectorAll('.mk-gallery-awake').forEach(function(other){if(other!==card)other.classList.remove('mk-gallery-awake');});
            card.classList.add('mk-gallery-awake');clearTimeout(card.mkGallerySleep);
            card.mkGallerySleep=setTimeout(function(){card.classList.remove('mk-gallery-awake');},3000);
        }
        document.addEventListener('pointerdown',function(e){
            if(!matchMedia('(hover:none),(pointer:coarse)').matches)return;
            var card=e.target.closest('.mk-state-card');
            if(!card){document.querySelectorAll('.mk-gallery-awake').forEach(function(c){c.classList.remove('mk-gallery-awake');});return;}
            var sleeping=!card.classList.contains('mk-gallery-awake');wake(card);
            // A first tap on the photograph reveals controls; a second tap follows its native product link.
            if(sleeping&&e.target.closest('.product-image-link,.mitkin-card-image a')&&!e.target.closest('button'))card.mkRevealClick=true;
        },{passive:true});
        document.addEventListener('click',function(e){var c=e.target.closest('.mk-state-card');if(c&&c.mkRevealClick&&e.target.closest('.product-image-link,.mitkin-card-image a')){c.mkRevealClick=false;e.preventDefault();}},true);
        window.addEventListener('scroll',function(){document.querySelectorAll('.mk-gallery-awake').forEach(function(c){c.classList.remove('mk-gallery-awake');});},{passive:true});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
