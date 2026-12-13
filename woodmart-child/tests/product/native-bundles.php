<?php
/** Native WoodMart FBT integration, disposable local WordPress only. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) { throw new RuntimeException( 'Local fixture only.' ); }
function bundle_assert( $ok, $message ) { if ( ! $ok ) { throw new RuntimeException( $message ); } }
$ids = get_option( 'mitkin_cart_edit_products' );
$main = wc_get_product( $ids['variable'] );
$child = wc_get_product( $ids['simple'] );
$before = get_post_meta( $main->get_id(), 'woodmart_fbt_bundles_id', true );
$bundle = wp_insert_post( array( 'post_type' => 'woodmart_woo_fbt', 'post_status' => 'publish', 'post_title' => 'Бизнес — локальный тест' ) );
update_post_meta( $bundle, '_woodmart_fbt_products', array( array( 'id' => $child->get_id(), 'discount' => '7' ) ) );
update_post_meta( $bundle, '_woodmart_main_products_discount', '5' );
try {
	update_post_meta( $main->get_id(), 'woodmart_fbt_bundles_id', array( (string) $bundle ) );
	$GLOBALS['post'] = get_post( $main->get_id() );
	$GLOBALS['product'] = $main;
	$price = $main->get_price();
	ob_start();mitkin_single_native_bundles( $main );$html = ob_get_clean();
	bundle_assert( str_contains( $html, 'mitkin-native-bundles' ) && str_contains( $html, 'wd-fbt-bundle-' . $bundle ), 'Assigned native bundle not rendered.' );
	bundle_assert( str_contains( $html, 'wd-fbt-form' ) && str_contains( $html, 'wd-fbt-main-product' ) && str_contains( $html, 'wd-fbt-bundle-id' ), 'Native bundle purchase form missing.' );
	bundle_assert( str_contains( $html, $child->get_name() ), 'Bundle companion missing.' );
	bundle_assert( $GLOBALS['product']->get_id() === $main->get_id() && $price === $main->get_price(), 'Native render leaked product/discount state.' );
	wp_update_post( array( 'ID' => $bundle, 'post_status' => 'draft' ) );
	ob_start();mitkin_single_native_bundles( $main );$empty = ob_get_clean();
	bundle_assert( '' === $empty, 'Unpublished bundle must not appear.' );
	delete_post_meta( $main->get_id(), 'woodmart_fbt_bundles_id' );
	ob_start();mitkin_single_native_bundles( $main );$empty = ob_get_clean();
	bundle_assert( '' === $empty, 'Unassigned product must not show an empty section.' );
	echo "PASS native assigned bundle, purchase form and companion; restored product/price state; no draft or unassigned bundles.\n";
} finally {
	if ( $before ) { update_post_meta( $main->get_id(), 'woodmart_fbt_bundles_id', $before ); }
	else { delete_post_meta( $main->get_id(), 'woodmart_fbt_bundles_id' ); }
	wp_delete_post( $bundle, true );
}
