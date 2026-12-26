<?php
/** Preserve WoodMart's complete native card, then organise its existing nodes. */
defined( 'ABSPATH' ) || exit;
$mitkin_parent_card = get_template_directory() . '/woocommerce/content-product.php';
if ( ! is_readable( $mitkin_parent_card ) ) { return; }
if ( ! function_exists( 'is_shop' ) || ( ! is_shop() && ! is_product_taxonomy() ) || ( function_exists( 'woodmart_loop_prop' ) && woodmart_loop_prop( 'is_slider' ) ) ) {
    include $mitkin_parent_card;
    return;
}
ob_start();
try {
    include $mitkin_parent_card;
    $mitkin_card_html = ob_get_contents();
} finally { ob_end_clean(); }
global $product;
echo mitkin_card_first_paint( $mitkin_card_html, $product ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
