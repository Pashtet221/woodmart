/* Native WooCommerce selects own variation matching, stock, price and the cart payload. */
(function ($) {
    'use strict';
    $(function () {
        var $page = $('.mitkin-single-product');
        if (!$page.length) return;
        var palette = {beige:'#c8b58c',navy:'#1f3042',black:'#222420',blue:'#345173',brown:'#795237',gray:'#92918a',green:'#596244',pink:'#d8a6af',red:'#a33730',white:'#f4f1e8',yellow:'#d3bd65'};
        function refreshOptions() {
            $page.find('.mitkin-variant-options').each(function () {
                var select = $(this).siblings('select')[0];
                if (!select) return;
                $(this).find('button').each(function () {
                    var option = Array.from(select.options).find(function (o) { return o.value === this.dataset.value; }, this);
                    this.disabled = !option || option.disabled;
                    var variants = $(select).closest('form').data('product_variations');
                    if (!this.disabled && Array.isArray(variants)) {
                        var candidate = this.dataset.value;
                        var matching = variants.filter(function (variation) {
                            return Array.from($(select).closest('form')[0].querySelectorAll('select')).every(function (other) {
                                var chosen = other === select ? candidate : other.value;
                                var actual = variation.attributes[other.name];
                                return !chosen || !actual || chosen === actual;
                            });
                        });
                        this.disabled = !matching.some(function (v) {return v.is_in_stock && v.is_purchasable && v.variation_is_active !== false;});
                    }
                    this.setAttribute('aria-pressed', select.value === this.dataset.value ? 'true' : 'false');
                });
            });
        }
        $page.find('.mitkin-product-purchase form.variations_form select').each(function () {
            var select = this;
            var label = $(select).closest('tr').find('label').first().text().replace(/[:：]/g,'').trim();
            var colour = /color|colour|цвет/i.test(select.name + ' ' + label);
            var $row = $('<div>', {'class':'mitkin-variant-options'+(colour?' mitkin-colour-options':''),role:'group','aria-label':label || (colour?'Цвет':'Размер')});
            Array.from(select.options).forEach(function (option) {
                if (!option.value) return;
                var $button = $('<button>', {type:'button',text:option.textContent,'aria-pressed':'false','aria-label':option.textContent}).attr('data-value',option.value);
                if (colour && palette[option.value]) $button.addClass('mitkin-colour-swatch').css('--mitkin-swatch',palette[option.value]).attr('title',option.textContent);
                $button.on('click',function () { $(select).val(option.value).trigger('change'); });
                $row.append($button);
            });
            $(select).before($row).addClass('mitkin-native-variation-select');
        });
        $page.find('.mitkin-product-purchase form.variations_form').on('woocommerce_update_variation_values found_variation reset_data change',refreshOptions);
        refreshOptions();
        var sizeDialog = document.getElementById('mitkin-size-chart');
        if (sizeDialog) {
            var $sizeSelect = $page.find('.mitkin-product-purchase form.variations_form select').filter(function () {
                return /size|размер/i.test(this.name+' '+$(this).closest('tr').find('label').text());
            }).first();
            var $link = $('<button>', {type:'button','class':'mitkin-size-chart-link',text:'Таблица размеров','aria-haspopup':'dialog','aria-controls':'mitkin-size-chart'});
            if ($sizeSelect.length) $sizeSelect.closest('tr').find('th').first().append($link);
            else $page.find('.mitkin-product-purchase form.cart').before($link);
            $link.on('click',function () {sizeDialog.showModal();});
            $(sizeDialog).on('click','.mitkin-close-size',function () {sizeDialog.close();});
            $(sizeDialog).on('click',function (event) {if(event.target===sizeDialog)sizeDialog.close();});
        }
        var $cartRow = $page.find('.mitkin-product-purchase .woocommerce-variation-add-to-cart').first();
        if (!$cartRow.length) $cartRow = $page.find('.mitkin-product-purchase form.cart:not(.variations_form)').first();
        if ($cartRow.length) $page.find('.mitkin-product-wishlist').appendTo($cartRow);
        var $price = $page.find('.mitkin-product-purchase > .price');
        var originalPrice = $price.html();
        var $photo = $page.find('.mitkin-product-photo').first();
        var $image = $photo.find('img');
        var original = {src:$image.attr('src'),srcset:$image.attr('srcset')||'',full:$photo.attr('href'),alt:$image.attr('alt')||''};
        function resetVariantPhoto() {
            var $gallery = $page.find('.mitkin-product-gallery');
            $gallery.find('.mitkin-product-variation-photo').remove();
            $gallery.find('.mitkin-product-photo').removeClass('mitkin-variant-photo');
            $gallery.toggleClass('mitkin-product-gallery--single', $gallery.find('.mitkin-product-photo').length === 1);
        }
        function image(data) {
            resetVariantPhoto();
            if (!data.src || !$photo.length) return;
            var full = data.full || data.src;
            var $matching = $page.find('.mitkin-product-photo').filter(function () {return this.href === full;}).first();
            // Preserve every original grid photo; do not duplicate a variation image already in the gallery.
            if (!$matching.length) {
                $matching = $photo.clone().addClass('mitkin-product-variation-photo').attr({href:full,'aria-label':'Увеличить фото выбранного варианта'});
                $matching.find('img').removeClass('mitkin-product-main-image').addClass('mitkin-product-grid-image').attr({src:data.src,srcset:data.srcset||'',alt:data.alt||original.alt,loading:'lazy',fetchpriority:'auto'});
                $page.find('.mitkin-product-lightbox').before($matching);
                $page.find('.mitkin-product-gallery').removeClass('mitkin-product-gallery--single');
            }
            $matching.addClass('mitkin-variant-photo');
            if (matchMedia('(max-width:767px)').matches) {
                var gallery = $page.find('.mitkin-product-gallery')[0];
                gallery.scrollTo({left:gallery.scrollLeft + $matching[0].getBoundingClientRect().left - gallery.getBoundingClientRect().left,behavior:'smooth'});
            }
        }
        $page.find('.mitkin-product-purchase form.variations_form').on('found_variation',function (event,variation) {
            if (variation.price_html) {
                var $html = $('<div>').html(variation.price_html);
                $price.html($html.find('.price').html() || variation.price_html);
            }
            if (variation.image && variation.image.src) image({src:variation.image.src,srcset:variation.image.srcset,full:variation.image.full_src,alt:variation.image.alt});
        }).on('reset_data',function () {$price.html(originalPrice);resetVariantPhoto();});
        var dialog = $page.find('.mitkin-product-lightbox')[0];
        var activePhoto = 0, returnFocus = null, touchX = null;
        function photos() { return $page.find('.mitkin-product-gallery > .mitkin-product-photo').toArray(); }
        function showPhoto(index) {
            var items = photos();
            if (!items.length || !dialog) return;
            activePhoto = (index + items.length) % items.length;
            var item = items[activePhoto];
            $(dialog).find('img').attr({src:item.href,alt:$(item).find('img').attr('alt') || ''});
            $(dialog).find('.mitkin-photo-counter').text((activePhoto + 1) + ' / ' + items.length);
            $(dialog).find('.mitkin-photo-prev,.mitkin-photo-next').prop('hidden',items.length < 2);
        }
        $page.on('click','.mitkin-product-photo',function (event) {
            if (!dialog || !dialog.showModal) return;
            event.preventDefault();returnFocus = this;
            showPhoto(photos().indexOf(this));
            if (!dialog.open) dialog.showModal();
        });
        $page.on('click','.mitkin-close-photo',function () {dialog.close();});
        $(dialog).on('click',function (event) {if(event.target===dialog)dialog.close();})
            .on('click','.mitkin-photo-prev',function(){showPhoto(activePhoto-1);})
            .on('click','.mitkin-photo-next',function(){showPhoto(activePhoto+1);})
            .on('keydown',function(event){
                if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();showPhoto(activePhoto+(event.key==='ArrowRight'?1:-1));}
            }).on('close',function(){if(returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});});
        if(dialog){
            dialog.addEventListener('touchstart',function(event){touchX=event.touches[0].clientX;},{passive:true});
            dialog.addEventListener('touchend',function(event){if(touchX===null)return;var delta=event.changedTouches[0].clientX-touchX;touchX=null;if(Math.abs(delta)>45)showPhoto(activePhoto+(delta<0?1:-1));},{passive:true});
        }
        function cartState(){
            $page.find('.mitkin-product-purchase form.variations_form').each(function(){
                var ready=Array.from(this.querySelectorAll('select')).every(function(select){return !!select.value;});
                $(this).find('.single_add_to_cart_button').toggleClass('mitkin-awaiting-size',!ready);
            });
        }
        $page.find('.mitkin-product-purchase form.variations_form').on('change found_variation reset_data',cartState);
        cartState();
    });
})(jQuery);
