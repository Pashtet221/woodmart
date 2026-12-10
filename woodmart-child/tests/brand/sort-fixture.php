<?php
/** Load as a MU fixture only in a disposable local WordPress. */
if ( wp_get_environment_type() !== 'local' ) { return; }
add_action( 'template_redirect', function () {
	if ( empty( $_GET['mitkin_sort_test'] ) ) { return; }
	wp_enqueue_script( 'woocommerce' );
	wc_set_loop_prop( 'total', 10 );
	?><!doctype html><html><head><?php wp_head(); ?></head><body><?php woocommerce_catalog_ordering(); wp_footer(); ?></body></html><?php
	exit;
} );
