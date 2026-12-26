<?php
/** wp eval-file: preserve native product markup while rendering the tray on the server. */
$product = new WC_Product_Variable();
$product->set_image_id( 10 );
$product->set_gallery_image_ids( array( 11, 12, 13 ) );
$form = '<form class="variations_form" data-product_variations="[{&quot;variation_id&quot;:42}]" data-product_id="33"><select name="attribute_pa_size"><option value="">Размер</option><option value="L">L</option></select><select name="attribute_pa_color"><option value="beige">Бежевый</option></select><input name="variation_id" value="0"><input name="quantity" value="1"><input name="nonce" value="native-token"><button class="single_add_to_cart_button disabled" type="submit">В корзину</button>%s</form>';
$cart = '<div class="wd-add-btn"><a class="product_type_variable" href="/product/test/">Выберите параметры</a></div>';
$wrap = static function ( $form, $cart ) {
    return '<div class="wd-product" data-id="33"><div class="product-element-top"><a class="product-image-link" href="/product/test/"><img alt="Рубашка" src="photo.jpg"></a><div class="wd-wishlist-btn"><a data-product-id="33" href="/wishlist/">Избранное</a></div></div><div class="product-element-bottom"><h3 class="wd-entities-title"><a href="/product/test/">Рубашка</a></h3><span class="price">₽36</span>' . $form . $cart . '</div></div>';
};
foreach ( array( 'inside', 'outside', 'simple' ) as $case ) {
    $input = $wrap( 'simple' === $case ? '' : sprintf( $form, 'inside' === $case ? $cart : '' ), 'inside' === $case ? '' : $cart );
    $output = mitkin_card_first_paint( $input, $product );
    $dom = new DOMDocument();
    @$dom->loadHTML( '<?xml encoding="UTF-8">' . $output );
    $x = new DOMXPath( $dom );
    if ( 1 !== $x->query( '//*[@data-mitkin-server-card]' )->length || 1 !== $x->query( '//*[@class="mk-card-open"]' )->length || 1 !== $x->query( '//*[@class="wd-add-btn"]' )->length ) { throw new RuntimeException( 'Duplicate or missing controls: ' . $case ); }
    if ( 4 !== $x->query( '//*[contains(@class,"mk-gallery-dot")]' )->length ) { throw new RuntimeException( 'Gallery count differs from real images.' ); }
    if ( 'simple' !== $case ) {
        $f = $x->query( '//form' )->item( 0 );
        if ( '[{"variation_id":42}]' !== $f->getAttribute( 'data-product_variations' ) || 2 !== $x->query( './/select', $f )->length || 3 !== $x->query( './/input', $f )->length || 1 !== $x->query( './/button[@type="submit"]', $f )->length ) { throw new RuntimeException( 'Native variation form was altered.' ); }
        if ( 'inside' === $case && 1 !== $x->query( './/*[@class="wd-add-btn"]', $f )->length ) { throw new RuntimeException( 'Cart control was moved out of its native form.' ); }
    }
    if ( mitkin_card_first_paint( $output, $product ) !== $output ) { throw new RuntimeException( 'Server rendering is not idempotent.' ); }
    if ( 'outside' === $case ) { file_put_contents( '/tmp/mitkin-card-first-paint.html', $output ); }
}
$unrelated = '<div class="wd-product"><p>Unchanged</p></div>';
if ( mitkin_card_first_paint( $unrelated, $product ) !== $unrelated ) { throw new RuntimeException( 'Unsupported cards must remain untouched.' ); }
echo "PASS server cards preserve variation JSON, size/colour/quantity/nonce fields, submit-button ownership, native links and actual gallery count; no duplicate controls.\n";
