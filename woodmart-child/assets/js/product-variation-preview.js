/* Preview a chosen colour without changing native variation matching or cart data. */
(function ($) {
    'use strict';
    $(function () {
        var page = document.querySelector('.mitkin-single-product');
        var form = page?.querySelector('.mitkin-product-purchase form.variations_form');
        var gallery = page?.querySelector('.mitkin-product-gallery');
        if (!form || !gallery || window.mitkinVariationPreview) return;
        window.mitkinVariationPreview = true;
        var originals = Array.from(gallery.querySelectorAll(':scope>.mitkin-product-photo:not(.mitkin-product-variation-photo)'));
        if (!originals.length) return;
        var queued = false, found = null;
        function restore() {
            gallery.querySelectorAll('.mitkin-product-variation-photo').forEach(function (item) { item.remove(); });
            var dialog = gallery.querySelector('dialog');
            originals.forEach(function (item) { gallery.insertBefore(item, dialog);item.classList.remove('mitkin-variant-photo'); });
            gallery.classList.toggle('mitkin-product-gallery--single', originals.length === 1);
        }
        function render() {
            queued = false;
            var selects = Array.from(form.querySelectorAll('select[name^="attribute_"]'));
            if (!selects.some(function (select) { return !!select.value; })) { restore();return; }
            var variations = $(form).data('product_variations');
            var chosen = Array.isArray(variations) ? variations.find(function (variation) {
                return variation.is_purchasable && variation.is_in_stock && variation.variation_is_active !== false && selects.every(function (select) {
                    var value = variation.attributes[select.name];return !select.value || !value || value === select.value;
                });
            }) : found;
            var image = chosen?.image;
            var full = image?.full_src || image?.src;
            var photo = full ? Array.from(gallery.querySelectorAll(':scope>.mitkin-product-photo')).find(function (item) { return item.href === full; }) : gallery.querySelector('.mitkin-variant-photo');
            if (!photo && full) {
                gallery.querySelectorAll('.mitkin-product-variation-photo').forEach(function (item) { item.remove(); });
                photo = originals[0].cloneNode(true);photo.classList.add('mitkin-product-variation-photo');photo.href = full;
                var img = photo.querySelector('img');
                img.classList.remove('mitkin-product-main-image');img.classList.add('mitkin-product-grid-image');
                img.src = image.src || full;img.srcset = image.srcset || '';img.alt = image.alt || img.alt;img.loading = 'eager';
                gallery.insertBefore(photo, gallery.firstChild);
            }
            if (!photo) return;
            gallery.querySelectorAll('.mitkin-variant-photo').forEach(function (item) { item.classList.remove('mitkin-variant-photo'); });
            photo.classList.add('mitkin-variant-photo');
            if (gallery.firstElementChild !== photo) gallery.insertBefore(photo, gallery.firstChild);
            gallery.classList.toggle('mitkin-product-gallery--single', gallery.querySelectorAll(':scope>.mitkin-product-photo').length === 1);
            if (matchMedia('(max-width:767px)').matches) gallery.scrollLeft = 0;
        }
        function schedule() { if (!queued) { queued = true;requestAnimationFrame(render); } }
        $(form).on('found_variation.mitkinPreview', function (event, variation) { found = variation;schedule(); })
            .on('change.mitkinPreview reset_data.mitkinPreview', function () { found = null;schedule(); });
        schedule();
    });
})(jQuery);
