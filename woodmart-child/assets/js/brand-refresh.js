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
/* Text-only click menus. Page links always use full document navigation. */
(function(){
    'use strict';
    if(window.mitkinClickMenus)return;window.mitkinClickMenus=true;window.mitkinMenuNavigation=3;
    var headers='.whb-header,.whb-clone,.whb-sticky-header';
    function closeMenus(except){document.querySelectorAll('.mitkin-mega-parent.mitkin-menu-open').forEach(function(item){if(item!==except){item.classList.remove('mitkin-menu-open');var a=item.querySelector(':scope>a');if(a)a.setAttribute('aria-expanded','false');}});}
    function init(){
        document.querySelectorAll('.mitkin-mega-parent').forEach(function(item){
            if(!item.closest(headers))return;
            item.classList.remove('wd-event-hover','wd-event-click','wd-opened');item.classList.add('mitkin-click-menu');
            item.querySelectorAll('.wd-dropdown-menu img').forEach(function(img){img.remove();});
            var a=item.querySelector(':scope>a'),menu=item.querySelector(':scope>.wd-dropdown-menu');if(!a||!menu)return;
            if(!a.dataset.mitkinCatalogHref){a.dataset.mitkinCatalogHref=a.href;a.href='#';a.setAttribute('role','button');a.setAttribute('aria-haspopup','true');a.setAttribute('aria-expanded','false');}
            if(!item.dataset.mitkinHoverBound){
                item.dataset.mitkinHoverBound='1';
                function open(){clearTimeout(item.mitkinCloseTimer);closeMenus(item);item.classList.add('mitkin-menu-open');a.setAttribute('aria-expanded','true');}
                function close(){item.classList.remove('mitkin-menu-open');a.setAttribute('aria-expanded','false');}
                item.addEventListener('mouseenter',function(){if(matchMedia('(min-width:1025px) and (hover:hover)').matches)open();});
                item.addEventListener('mouseleave',function(){if(matchMedia('(min-width:1025px) and (hover:hover)').matches)item.mitkinCloseTimer=setTimeout(close,180);});
                item.addEventListener('focusin',open);
                item.addEventListener('focusout',function(e){if(!item.contains(e.relatedTarget))close();});
            }
            var list=menu.querySelector('.wd-sub-menu');
            if(list&&!list.querySelector('.mitkin-menu-all')){var li=document.createElement('li'),all=document.createElement('a');li.className='mitkin-menu-all';all.href=a.dataset.mitkinCatalogHref;all.textContent=/новинки/i.test(a.textContent)?'Все новинки':'Вся одежда';li.append(all);list.prepend(li);}
        });
        document.querySelectorAll('.mobile-nav .mobile-pages-menu>li').forEach(function(item){
            var menu=item.querySelector(':scope>.wd-sub-menu'),link=item.querySelector(':scope>a');if(!menu||!link)return;
            item.classList.add('mitkin-mobile-parent');
            if(!item.querySelector(':scope>.mitkin-mobile-toggle')){
                var button=document.createElement('button');button.type='button';button.className='mitkin-mobile-toggle';button.textContent='⌄';
                button.setAttribute('aria-label','Разделы: '+link.textContent.trim());button.setAttribute('aria-expanded','false');
                menu.id=menu.id||'mitkin-submenu-'+item.id;button.setAttribute('aria-controls',menu.id);link.after(button);
            }
        });
    }
    function boot(){init();var queued=false;new MutationObserver(function(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;init();});}}).observe(document.body,{childList:true,subtree:true});}
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
    window.addEventListener('click',function(event){
        if(!(event.target instanceof Element))return;
        var mobileToggle=event.target.closest('.mitkin-mobile-toggle');
        if(mobileToggle){event.preventDefault();event.stopImmediatePropagation();var parent=mobileToggle.parentElement,expanded=!parent.classList.contains('mitkin-mobile-open');parent.classList.toggle('mitkin-mobile-open',expanded);mobileToggle.setAttribute('aria-expanded',String(expanded));return;}
        var link=event.target.closest('a'),toggle=link&&link.matches('.mitkin-mega-parent>a')&&link.closest(headers);
        if(toggle&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();event.stopImmediatePropagation();var item=link.parentElement,open=!item.classList.contains('mitkin-menu-open');closeMenus(item);item.classList.toggle('mitkin-menu-open',open);link.setAttribute('aria-expanded',String(open));return;}
        if(!event.target.closest('.mitkin-mega-parent'))closeMenus();
        if(!link||!link.matches('.wd-nav a,.site-logo a,.mobile-nav .mobile-pages-menu a')||(!link.closest(headers)&&!link.closest('.mobile-nav'))||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
        var href=link.getAttribute('href');if(!href||href==='#')return;
        var target=new URL(href,location.href);if(!/^https?:$/.test(target.protocol))return;
        event.preventDefault();event.stopImmediatePropagation();
        if(target.origin===location.origin&&target.pathname===location.pathname&&target.search===location.search&&target.hash){location.hash=target.hash;return;}
        location.assign(target.href);
    },true);
    window.addEventListener('keydown',function(event){if(event.key==='Escape'){var a=document.querySelector('.mitkin-menu-open>a');closeMenus();if(a)a.focus();}if(event.key===' '&&event.target.matches('.mitkin-mega-parent>a')){event.preventDefault();event.target.click();}},true);
})();
