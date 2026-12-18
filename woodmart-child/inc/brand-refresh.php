<?php
/** Shared visual settings for native PHP pages and admin-configured Elementor documents. */
defined( 'ABSPATH' ) || exit;
add_action( 'wp_enqueue_scripts', function () {
	$root = get_stylesheet_directory(); $uri = get_stylesheet_directory_uri();
	wp_enqueue_style( 'mitkin-brand-refresh', $uri . '/assets/css/brand-refresh.css', array( 'child-style' ), filemtime( $root . '/assets/css/brand-refresh.css' ) );
	wp_enqueue_script( 'mitkin-brand-refresh', $uri . '/assets/js/brand-refresh.js', array(), filemtime( $root . '/assets/js/brand-refresh.js' ), true );
	wp_enqueue_script( 'mitkin-card-color-preview', $uri . '/assets/js/card-color-preview.js', array( 'mitkin-brand-refresh' ), filemtime( $root . '/assets/js/card-color-preview.js' ), true );
	wp_enqueue_script( 'mitkin-product-photo-dots', $uri . '/assets/js/product-photo-dots.js', array( 'mitkin-brand-refresh' ), filemtime( $root . '/assets/js/product-photo-dots.js' ), true );
	wp_enqueue_script( 'mitkin-product-bundle', $uri . '/assets/js/product-bundle.js', array( 'jquery', 'mitkin-brand-refresh' ), filemtime( $root . '/assets/js/product-bundle.js' ), true );
	wp_enqueue_script( 'mitkin-mini-cart-quantity', $uri . '/assets/js/mini-cart-quantity.js', array( 'jquery', 'mitkin-brand-refresh' ), filemtime( $root . '/assets/js/mini-cart-quantity.js' ), true );
	wp_enqueue_script( 'mitkin-product-photo-zoom', $uri . '/assets/js/product-photo-zoom.js', array( 'mitkin-brand-refresh' ), filemtime( $root . '/assets/js/product-photo-zoom.js' ), true );
}, 10100 );

// Use WoodMart's own quantity fields and cart update handler in the side cart.
add_filter( 'woodmart_option', function ( $value, $name ) {
    return 'mini_cart_quantity' === $name ? true : $value;
}, 10, 2 );
