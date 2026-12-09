<?php
/** Native Unisender presentation and independent marketing consent. */
defined( 'ABSPATH' ) || exit;
add_action( 'wp_enqueue_scripts', function () {
	if ( ! shortcode_exists( 'unisender-form' ) ) { return; }
	$root = get_stylesheet_directory();
	$uri = get_stylesheet_directory_uri();
	wp_enqueue_style( 'mitkin-newsletter', $uri . '/assets/css/newsletter.css', array( 'child-style' ), filemtime( $root . '/assets/css/newsletter.css' ) );
	wp_enqueue_script( 'mitkin-newsletter', $uri . '/assets/js/newsletter.js', array(), filemtime( $root . '/assets/js/newsletter.js' ), true );
} );
