<?php
/** Standard WordPress posts use Gutenberg; Elementor remains available for site pages. */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
    remove_post_type_support( 'post', 'elementor' );
}, 100 );
add_filter( 'use_block_editor_for_post_type', function ( $enabled, $type ) {
    return 'post' === $type ? true : $enabled;
}, 100, 2 );
add_action( 'woodmart_main_loop', function () {
    if ( is_home() ) {
        echo '<h1 class="mitkin-journal-title">' . esc_html( get_the_title( get_option( 'page_for_posts' ) ) ?: 'Журнал' ) . '</h1>';
    }
}, 1 );
add_filter( 'woodmart_option', function ( $value, $name ) {
    if ( ( is_home() || is_singular( 'post' ) || is_category() || is_tag() ) && in_array( $name, array( 'blog_archive_layout', 'blog_layout' ), true ) ) {
        return 'full-width';
    }
    return $value;
}, 30, 2 );
add_action( 'wp_enqueue_scripts', function () {
    if ( ! is_home() && ! is_singular( 'post' ) && ! is_category() && ! is_tag() ) { return; }
    wp_enqueue_style( 'mitkin-journal', get_stylesheet_directory_uri() . '/assets/css/blog-native.css', array( 'child-style' ), filemtime( get_stylesheet_directory() . '/assets/css/blog-native.css' ) );
}, 10050 );
add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    if ( ! $screen || 'post' !== $screen->post_type ) { return; }
    wp_enqueue_style( 'mitkin-journal-editor', get_stylesheet_directory_uri() . '/assets/css/blog-editor.css', array(), filemtime( get_stylesheet_directory() . '/assets/css/blog-editor.css' ) );
} );
