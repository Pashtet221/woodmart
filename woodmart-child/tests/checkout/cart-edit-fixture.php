<?php
/** Copy to mu-plugins only in the isolated local WordPress integration fixture. */
if ( ! defined( 'ABSPATH' ) || 'local' !== wp_get_environment_type() ) { return; }
add_action( 'wp_loaded', function () {
	if ( ! isset( $_GET['mitkin_edit_cart'] ) ) { return; }
	wc_load_cart(); WC()->cart->empty_cart(); $p = get_option( 'mitkin_cart_edit_products' );
	if ( 'shared' === $_GET['mitkin_edit_cart'] ) {
		WC()->cart->add_to_cart( $p['shared'], 3, $p['shared_variations']['54'], array( 'attribute_size' => '54' ) );
	} else {
		foreach ( array( '54', '56' ) as $size ) { WC()->cart->add_to_cart( $p['variable'], 1, $p['variations'][ $size . '-black' ], array( 'attribute_size' => $size, 'attribute_color' => 'black' ), array( 'test_addon' => 'Сохранить параметр' ) ); }
		$group = array( '_mitkin_group' => 'cart-edit-test-group', '_mitkin_look_id' => $p['look'], '_mitkin_look_name' => 'Тестовый образ', '_mitkin_members' => array( $p['variable'], $p['simple'] ) );
		WC()->cart->add_to_cart( $p['variable'], 1, $p['variations']['54-black'], array( 'attribute_size' => '54', 'attribute_color' => 'black' ), $group );
		WC()->cart->add_to_cart( $p['simple'], 1, 0, array(), $group );
		WC()->cart->add_to_cart( $p['single'] );
	}
	WC()->cart->calculate_totals(); wp_safe_redirect( wc_get_checkout_url() ); exit;
}, 40 );
function mitkin_cart_edit_test_state() {
	$items = array();
	foreach ( WC()->cart->get_cart() as $key => $item ) { $items[ $key ] = array( 'product' => $item['product_id'], 'variation' => $item['variation'], 'variation_id' => $item['variation_id'], 'qty' => $item['quantity'], 'price' => $item['data']->get_price(), 'group' => $item['_mitkin_group'] ?? '', 'base' => $item['_mitkin_base_price'] ?? null, 'addon' => $item['test_addon'] ?? '' ); }
	return '<script type="application/json" id="mitkin-edit-test-state">' . wp_json_encode( $items ) . '</script>';
}
add_action( 'wp_footer', function () { if ( is_checkout() ) { echo mitkin_cart_edit_test_state(); } } );
add_filter( 'woocommerce_update_order_review_fragments', function ( $f ) { $f['#mitkin-edit-test-state'] = mitkin_cart_edit_test_state(); return $f; }, 99 );
