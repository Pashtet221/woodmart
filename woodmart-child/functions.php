<?php
/**
 * Enqueue script and styles for child theme
 */
function woodmart_child_enqueue_styles() {
	wp_register_style( 'child-style', get_stylesheet_directory_uri() . '/style.css', array( 'woodmart-style' ), filemtime( get_stylesheet_directory() . '/style.css' ) );
	wp_style_add_data( 'child-style', 'path', get_stylesheet_directory() . '/style.css' );

	wp_enqueue_style( 'child-style' );
}
add_action( 'wp_enqueue_scripts', 'woodmart_child_enqueue_styles', 10010 );

require_once get_stylesheet_directory() . '/inc/checkout.php';
require_once get_stylesheet_directory() . '/inc/checkout-delivery.php';
require_once get_stylesheet_directory() . '/inc/checkout-cart-edit.php';
require_once get_stylesheet_directory() . '/inc/storefront.php';

require_once get_stylesheet_directory() . '/inc/legal.php';

require_once get_stylesheet_directory() . '/inc/product-details.php';
require_once get_stylesheet_directory() . '/inc/single-product.php';
require_once get_stylesheet_directory() . '/inc/product-extras.php';
require_once get_stylesheet_directory() . '/inc/product-discovery.php';
require_once get_stylesheet_directory() . '/inc/brand-refresh.php';

require_once get_stylesheet_directory() . '/inc/newsletter.php';

require_once get_stylesheet_directory() . '/inc/blog-native.php';

require_once get_stylesheet_directory() . '/inc/card-first-paint.php';
