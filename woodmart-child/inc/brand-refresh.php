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

/** Scope category choices to the products in the current archive, like native attribute counts. */
add_action( 'elementor/frontend/widget/before_render', function ( $widget ) {
	if ( 'wd_product_filters' !== $widget->get_name() || ! is_product_category() ) { return; }
	$term = get_queried_object();
	if ( ! $term instanceof WP_Term ) { return; }
	$products = wc_get_products( array( 'status' => 'publish', 'category' => array( $term->slug ), 'visibility' => 'catalog', 'limit' => -1, 'return' => 'ids' ) );
	$GLOBALS['mitkin_filter_category_terms'] = $products ? wp_get_object_terms( $products, 'product_cat', array( 'fields' => 'ids' ) ) : array();
	add_filter( 'wp_list_categories', 'mitkin_filter_category_terms', 20, 2 );
} );
function mitkin_filter_category_terms( $output, $args ) {
	if ( 'product_cat' !== ( $args['taxonomy'] ?? '' ) || ! empty( $args['hierarchical'] ) || ! isset( $GLOBALS['mitkin_filter_category_terms'] ) || is_wp_error( $GLOBALS['mitkin_filter_category_terms'] ) ) { return $output; }
	$allowed = array_map( 'intval', $GLOBALS['mitkin_filter_category_terms'] );
	// The configured flat list contains sibling <li> nodes. Do not alter native taxonomy queries/caches.
	return preg_replace_callback( '/<li\b(?=[^>]*\bcat-item-(\d+)\b)[^>]*>.*?<\/li>/s', function ( $match ) use ( $allowed ) {
		return in_array( (int) $match[1], $allowed, true ) ? $match[0] : '';
	}, $output );
}
add_action( 'elementor/frontend/widget/after_render', function ( $widget ) {
	if ( 'wd_product_filters' === $widget->get_name() ) {
		remove_filter( 'wp_list_categories', 'mitkin_filter_category_terms', 20 );
		unset( $GLOBALS['mitkin_filter_category_terms'] );
	}
} );

/** Server-render submenu photography so its layout is ready on the first hover. */
add_filter( 'nav_menu_item_title', function ( $title, $item ) {
	if ( 'product_cat' !== $item->object || ! in_array( 'mitkin-mega-category', (array) $item->classes, true ) ) { return $title; }
	$image = absint( get_term_meta( $item->object_id, 'thumbnail_id', true ) );
	return $image ? wp_get_attachment_image( $image, 'medium', false, array( 'class' => 'mitkin-menu-photo', 'alt' => '', 'loading' => 'lazy' ) ) . $title : $title;
}, 20, 2 );
