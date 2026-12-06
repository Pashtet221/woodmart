<?php
/** Run after checkout/cart-edit-seed.php on disposable local WP; outputs IDs for single.cjs. */
if ( wp_get_environment_type() !== 'local' ) { throw new Exception( 'Local only.' ); }
$p = get_option( 'mitkin_cart_edit_products' );
$ids = file_exists( '/tmp/mitkin-single-attachments.txt' ) ? array_map( 'intval', preg_split( '/\s+/', trim( file_get_contents( '/tmp/mitkin-single-attachments.txt' ) ) ) ) : array();
$term = term_exists( 'novinki', 'product_cat' );
if ( ! $term ) { $term = wp_insert_term( 'Новинки', 'product_cat', array( 'slug' => 'novinki' ) ); }
wp_set_object_terms( $p['variable'], array( (int) $term['term_id'] ), 'product_cat', true );
$product = wc_get_product( $p['variable'] );
if ( count( $ids ) >= 2 ) { $product->set_image_id( $ids[0] ); $product->set_gallery_image_ids( array( $ids[1] ) ); }
$product->set_sku( 'MIT-042' );
$attrs = $product->get_attributes();
foreach ( array( 'Состав' => '98% хлопок, 2% эластан', 'Крой' => 'Классический', 'Сезон' => 'Весна / Осень', 'Уход' => 'Ручная стирка при 30 °С' ) as $label => $value ) {
 $a = new WC_Product_Attribute();$a->set_name( $label );$a->set_options( array( $value ) );$attrs[] = $a;
}
$product->set_attributes( $attrs );$product->save();
if ( count( $ids ) >= 2 ) { $v = wc_get_product( $p['variations']['56-black'] );$v->set_image_id( $ids[1] );$v->save(); }
echo json_encode( $p );
