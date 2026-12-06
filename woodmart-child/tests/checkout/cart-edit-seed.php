<?php
/** WP-CLI only, in the disposable localhost fixture. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) { exit; }
$ids = get_option( 'mitkin_cart_edit_products' );
if ( $ids && wc_get_product( $ids['variable'] ) ) { WP_CLI::line( wp_json_encode( $ids ) ); return; }
$parent = new WC_Product_Variable();
$parent->set_name( 'Редактирование — рубашка' ); $parent->set_status( 'publish' );
$attrs = array();
foreach ( array( 'Size' => array( '54', '56', '58', '60' ), 'Color' => array( 'black', 'navy' ) ) as $name => $values ) {
	$a = new WC_Product_Attribute(); $a->set_name( $name ); $a->set_options( $values ); $a->set_variation( true ); $a->set_visible( true ); $attrs[] = $a;
}
$parent->set_attributes( $attrs ); $parent->save();
$variations = array();
foreach ( array( array( '54', 'black', 100, 5 ), array( '56', 'black', 120, 3 ), array( '58', 'black', 130, 0 ), array( '60', 'black', 150, 0 ), array( '54', 'navy', 110, 4 ), array( '56', 'navy', 125, 4 ) ) as $d ) {
	$v = new WC_Product_Variation(); $v->set_parent_id( $parent->get_id() ); $v->set_attributes( array( 'size' => $d[0], 'color' => $d[1] ) ); $v->set_regular_price( $d[2] ); $v->set_manage_stock( true ); $v->set_stock_quantity( $d[3] ); $v->set_backorders( '60' === $d[0] ? 'yes' : 'no' ); $v->set_stock_status( $d[3] ? 'instock' : ( '60' === $d[0] ? 'onbackorder' : 'outofstock' ) ); $v->save(); $variations[ $d[0] . '-' . $d[1] ] = $v->get_id();
}
WC_Product_Variable::sync( $parent->get_id() );
$simple = new WC_Product_Simple(); $simple->set_name( 'Редактирование — шарф' ); $simple->set_regular_price( 50 ); $simple->set_status( 'publish' ); $simple->save();
$single = new WC_Product_Simple(); $single->set_name( 'Единственный экземпляр' ); $single->set_regular_price( 10 ); $single->set_sold_individually( true ); $single->set_status( 'publish' ); $single->save();
$shared = new WC_Product_Variable(); $shared->set_name( 'Общий остаток' ); $shared->set_status( 'publish' ); $shared->set_manage_stock( true ); $shared->set_stock_quantity( 3 );
$a = new WC_Product_Attribute(); $a->set_name( 'Size' ); $a->set_options( array( '54', '56' ) ); $a->set_variation( true ); $shared->set_attributes( array( $a ) ); $shared->save();
$shared_vars = array();
foreach ( array( '54', '56' ) as $size ) { $v = new WC_Product_Variation(); $v->set_parent_id( $shared->get_id() ); $v->set_attributes( array( 'size' => $size ) ); $v->set_regular_price( 100 ); $v->save(); $shared_vars[ $size ] = $v->get_id(); }
WC_Product_Variable::sync( $shared->get_id() );
$look = 0;
if ( post_type_exists( 'mitkin_look' ) ) { $look = wp_insert_post( array( 'post_type' => 'mitkin_look', 'post_status' => 'publish', 'post_title' => 'Тестовый образ' ) ); update_post_meta( $look, '_mitkin_products', array( $parent->get_id(), $simple->get_id() ) ); }
$ids = array( 'variable' => $parent->get_id(), 'variations' => $variations, 'simple' => $simple->get_id(), 'single' => $single->get_id(), 'shared' => $shared->get_id(), 'shared_variations' => $shared_vars, 'look' => $look );
update_option( 'mitkin_cart_edit_products', $ids ); WP_CLI::line( wp_json_encode( $ids ) );
