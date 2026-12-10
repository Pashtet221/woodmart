<?php
/** Run via wp eval-file on a disposable local WooCommerce instance. */
if ( ! defined( 'ABSPATH' ) || 'local' !== wp_get_environment_type() ) { throw new Exception( 'Local fixture required.' ); }
function mitkin_details_assert( $ok, $message ) { if ( ! $ok ) { throw new Exception( $message ); } }
$product = new WC_Product_Simple();
$product->set_sku( 'UNIT-MIT-042' );
$attributes = array();
foreach ( array( 'composition' => '98% cotton, 2% elastane', 'fit' => 'Regular fit', 'season' => 'Spring / Autumn', 'care' => 'Hand wash, do not bleach' ) as $name => $value ) {
	$a = new WC_Product_Attribute(); $a->set_name( $name ); $a->set_options( array( $value ) ); $attributes[] = $a;
}
$product->set_attributes( $attributes );
$GLOBALS['product'] = $product;
ob_start(); mitkin_product_details_table(); $html = ob_get_clean();
foreach ( array( 'Состав', 'Артикул', 'Крой', 'Сезон', 'Уход', 'UNIT-MIT-042', '98% хлопок, 2% эластан', 'Классический крой', 'Весна / Осень', 'Ручная стирка, Не отбеливать' ) as $text ) { mitkin_details_assert( false !== strpos( $html, $text ), 'Missing: ' . $text ); }
$product->update_meta_data( '_mitkin_declaration_url', 'https://example.invalid/declaration.pdf' );
ob_start(); mitkin_product_details_table(); $document_html = ob_get_clean();
mitkin_details_assert( false !== strpos( $document_html, 'https://example.invalid/declaration.pdf' ) && false !== strpos( $document_html, 'Декларация соответствия' ), 'Product declaration link missing.' );
$product->set_attributes( array() );
mitkin_details_assert( 'Информация уточняется' === mitkin_product_detail_value( $product, array( 'care' ) ), 'Invented care instruction.' );
$tabs = mitkin_product_information_tabs( array( 'brand' => array( 'title' => 'Фирменные детали' ), 'reviews' => array( 'title' => 'Отзывы' ) ) );
mitkin_details_assert( ! isset( $tabs['brand'] ) && isset( $tabs['reviews'], $tabs['additional_information'], $tabs['mitkin_delivery'] ), 'Wrong sections.' );
$tabs = mitkin_product_information_tabs( array( 'delivery' => array( 'title' => 'Доставка и возврат', 'callback' => 'existing_delivery_callback' ) ) );
mitkin_details_assert( 'existing_delivery_callback' === $tabs['delivery']['callback'] && ! isset( $tabs['mitkin_delivery'] ), 'Existing delivery content replaced.' );
echo "PASS: five dynamic rows, actual SKU, Russian values, honest missing-data fallback, removed brand details and preserved delivery section.\n";
