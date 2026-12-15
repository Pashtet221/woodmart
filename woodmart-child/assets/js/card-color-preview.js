(function () {
    if (window.mitkinCardColorPreview) return;
    window.mitkinCardColorPreview = true;
    var cache = new Map(), pending = new WeakMap();
    function load(id) {
        if (!cache.has(id)) {
            var read = function (page) {
                return fetch('/wp-json/wc/store/v1/products?type=variation&parent=' + encodeURIComponent(id) + '&per_page=100&page=' + page, {credentials: 'same-origin'})
                    .then(function (r) {if (!r.ok) throw Error('Variation preview unavailable'); return r.json();})
                    .then(function (items) {return items.length === 100 ? read(page + 1).then(function (next) {return items.concat(next);}) : items;});
            };
            cache.set(id, read(1).catch(function () {cache.delete(id); return [];}));
        }
        return cache.get(id);
    }
    function swatch(target) {return target.closest('.mk-state-card .mk-card-colors .mk-color[data-value]');}
    function warm(e) {var s = swatch(e.target), c = s && s.closest('.mk-state-card'); if (c && c.dataset.mkProduct) load(c.dataset.mkProduct);}
    document.addEventListener('pointerover', warm, {passive: true});
    document.addEventListener('focusin', warm);
    document.addEventListener('click', function (e) {
        var s = swatch(e.target), card = s && s.closest('.mk-state-card');
        if (!card || !card.dataset.mkProduct) return;
        e.preventDefault();
        var token = {}; pending.set(card, token);
        var form = card.querySelector('form.variations_form'), color = s.dataset.value;
        load(card.dataset.mkProduct).then(function (items) {
            if (pending.get(card) !== token || !card.isConnected) return;
            var candidates = items.filter(function (v) {
                return String(v.parent) === card.dataset.mkProduct && new URL(v.permalink, location.href).searchParams.get('attribute_pa_color') === color;
            });
            var chosen = candidates.find(function (v) {
                var params = new URL(v.permalink, location.href).searchParams;
                return !form || Array.from(form.querySelectorAll('select[name^="attribute_"]')).every(function (select) {
                    return !select.value || select.name === 'attribute_pa_color' || params.get(select.name) === select.value;
                });
            }) || candidates.find(function (v) {return v.is_in_stock;}) || candidates[0];
            var image = chosen && chosen.images && chosen.images[0], media = card.querySelector('.mk-state-media');
            if (!image || !media) return;
            var preview = media.querySelector('.mk-gallery-image');
            if (!preview) {preview = document.createElement('img'); preview.className = 'mk-gallery-image'; media.appendChild(preview);}
            preview.src = image.src;
            preview.srcset = image.srcset || '';
            preview.sizes = image.sizes || '';
            preview.alt = image.alt || chosen.name;
            preview.hidden = false;
            card.querySelectorAll('.mk-card-colors .mk-color').forEach(function (b) {b.setAttribute('aria-pressed', b === s ? 'true' : 'false');});
        });
    }, true);
})();
