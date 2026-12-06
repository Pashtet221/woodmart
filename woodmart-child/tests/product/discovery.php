<?php
/** Read/render integration checks on disposable local WooCommerce. */
if ( wp_get_environment_type() !== 'local' ) { throw new Exception( 'Local only.' ); }
$p = get_option( 'mitkin_cart_edit_products' );
$product = wc_get_product( $p['variable'] );$GLOBALS['product'] = $product;
$eligible = mitkin_discovery_visible_ids( array( $p['variable'], $p['simple'], $p['simple'], $p['variations']['54-black'], 99999999 ), $p['variable'] );
if ( array( $p['simple'] ) !== $eligible ) { throw new Exception( 'Wrong visibility, duplicate or current-item filtering.' ); }
$html = mitkin_discovery_cards( $eligible );
if ( ! is_string( $html ) || ! str_contains( $html, 'wd-product' ) || $GLOBALS['product']->get_id() !== $p['variable'] ) { throw new Exception( 'Card render damaged the current product.' ); }
echo "PASS: bounded public parent-product filtering, current-item/duplicate exclusion, native cards and global product restoration.\n";
