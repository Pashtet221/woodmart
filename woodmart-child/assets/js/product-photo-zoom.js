(function () {
    if (window.mitkinProductPhotoZoom) return;
    window.mitkinProductPhotoZoom = true;
    function boot() {
        var dialog = document.querySelector('.mitkin-product-lightbox');
        var photo = dialog && dialog.querySelector('img');
        if (!photo) return;
        var zoomed = false, touchStart = null, suppressUntil = 0;
        var toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'mitkin-photo-zoom-toggle';
        var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
        var circle = document.createElementNS(ns, 'circle'); circle.setAttribute('cx', '10'); circle.setAttribute('cy', '10'); circle.setAttribute('r', '7'); svg.appendChild(circle);
        [['M15 15L21 21', ''], ['M6 10H14', ''], ['M10 6V14', 'mitkin-zoom-plus']].forEach(function (item) {
            var path = document.createElementNS(ns, 'path'); path.setAttribute('d', item[0]); if (item[1]) path.setAttribute('class', item[1]); svg.appendChild(path);
        });
        toggle.appendChild(svg); dialog.appendChild(toggle);
        photo.tabIndex = 0; photo.setAttribute('role', 'button'); photo.draggable = false;
        function state() {
            dialog.classList.toggle('mitkin-photo-zoomed', zoomed);
            [photo, toggle].forEach(function (element) {element.setAttribute('aria-pressed', String(zoomed)); element.setAttribute('aria-label', zoomed ? 'Вернуть полный кадр' : 'Увеличить фотографию');});
        }
        function reset() {zoomed = false; photo.style.transformOrigin = '50% 50%'; state();}
        function zoom(x, y) {
            if (!dialog.open) return;
            if (zoomed) {reset(); return;}
            var rect = photo.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            var left = x === undefined ? 50 : Math.max(0, Math.min(100, (x - rect.left) / rect.width * 100));
            var top = y === undefined ? 50 : Math.max(0, Math.min(100, (y - rect.top) / rect.height * 100));
            photo.style.transformOrigin = left + '% ' + top + '%'; zoomed = true; state();
        }
        photo.addEventListener('click', function (event) {event.stopPropagation(); if (Date.now() >= suppressUntil) zoom(event.clientX, event.clientY);});
        photo.addEventListener('keydown', function (event) {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); event.stopPropagation(); zoom();}});
        toggle.addEventListener('click', function (event) {event.stopPropagation(); zoom();});
        dialog.addEventListener('close', reset);
        new MutationObserver(reset).observe(photo, {attributes:true, attributeFilter:['src']});
        photo.addEventListener('touchstart', function (event) {var t = event.touches[0]; touchStart = {x:t.clientX,y:t.clientY};}, {passive:true});
        photo.addEventListener('touchend', function (event) {var t = event.changedTouches[0]; if (touchStart && Math.hypot(t.clientX-touchStart.x,t.clientY-touchStart.y)>12) suppressUntil = Date.now()+600; touchStart = null;}, {passive:true});
        state();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
