<?php
/** Run via wp eval-file in a disposable local WooCommerce instance. */
if ( ! defined( 'ABSPATH' ) || 'local' !== wp_get_environment_type() ) { throw new Exception( 'Local fixture required.' ); }
function mitkin_extra_assert( $ok, $message ) { if ( ! $ok ) { throw new Exception( $message ); } }
$product = new WC_Product_Variable();
foreach ( array( array( 'XS', 'S', 'M', 'L' ), array( '48', '50', '52', '54' ), array( '2-3Y', '4-5Y' ), array( '39', '40', '41' ), array( 'One Size' ) ) as $i => $options ) {
	$a = new WC_Product_Attribute();$a->set_name( 'Size' );$a->set_options( $options );$product->set_attributes( array( $a ) );
	ob_start();mitkin_product_size_chart( $product );$html = ob_get_clean();
	mitkin_extra_assert( false !== strpos( $html, 'Ориентировочные значения' ), 'Missing approximate-size note.' );
	$expected = array( 'Обхват груди', 'Обхват груди', 'Рост, см', 'Длина стопы', 'Единый размер' );
	mitkin_extra_assert( false !== strpos( $html, $expected[ $i ] ), 'Wrong size chart type.' );
	if ( 0 === $i ) { mitkin_extra_assert( strpos( $html, '>XS<' ) < strpos( $html, '>S<' ) && strpos( $html, '>S<' ) < strpos( $html, '>M<' ), 'Letter sizes sorted incorrectly.' ); }
}
$product->update_meta_data( '_mitkin_signature_text', 'Отделка воротника и аккуратные швы.' );
ob_start();mitkin_product_signature_details( $product );$html = ob_get_clean();
mitkin_extra_assert( false !== strpos( $html, 'Отделка воротника' ), 'Product detail text missing.' );
$product->update_meta_data( '_mitkin_signature_text', '' );
ob_start();mitkin_product_signature_details( $product );$html = ob_get_clean();
mitkin_extra_assert( false !== strpos( $html, 'Информация уточняется' ), 'Missing details were invented.' );
echo "PASS: adult numeric/letter, child, shoe and one-size reference; approximate note; correct order; dynamic signature details and honest fallback.\n";
