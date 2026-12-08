<?php
/** Shared visual settings for native PHP pages and admin-configured Elementor documents. */
defined( 'ABSPATH' ) || exit;
add_action( 'wp_enqueue_scripts', function () {
	$root = get_stylesheet_directory(); $uri = get_stylesheet_directory_uri();
	wp_enqueue_style( 'mitkin-brand-refresh', $uri . '/assets/css/brand-refresh.css', array( 'child-style' ), filemtime( $root . '/assets/css/brand-refresh.css' ) );
	wp_enqueue_script( 'mitkin-brand-refresh', $uri . '/assets/js/brand-refresh.js', array(), filemtime( $root . '/assets/js/brand-refresh.js' ), true );
}, 10100 );

/** Clear native sorting/wishlist labels, including AJAX-rendered fragments. */
add_filter( 'woocommerce_catalog_orderby', function ( $options ) {
	if ( isset( $options['menu_order'] ) ) { $options['menu_order'] = 'Сортировать'; }
	return $options;
} );
add_filter( 'gettext_woodmart', function ( $translated, $text ) {
	if ( 'Your wishlist' === $text || 'Your wishlist products' === $text || 'Your products wishlist' === $text ) { return 'Ваш список желаний'; }
	return $translated;
}, 30, 2 );
add_filter( 'gettext_woocommerce', function ( $translated, $text ) {
	return 'Checkout' === $text ? 'Оформить заказ' : $translated;
}, 30, 2 );

/* Archive filters deliberately use WoodMart/WooCommerce's native contextual queries.
 * Do not query products or install global taxonomy filters from Elementor render hooks.
 */

/** Server-render submenu photography so its layout is ready on the first hover. */
add_filter( 'nav_menu_item_title', function ( $title, $item ) {
	if ( 'product_cat' !== $item->object || ! in_array( 'mitkin-mega-category', (array) $item->classes, true ) ) { return $title; }
	$image = absint( get_term_meta( $item->object_id, 'thumbnail_id', true ) );
	return $image ? wp_get_attachment_image( $image, 'medium', false, array( 'class' => 'mitkin-menu-photo', 'alt' => '', 'loading' => 'lazy' ) ) . $title : $title;
}, 20, 2 );
