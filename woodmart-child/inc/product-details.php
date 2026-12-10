<?php
/** Native, product-specific information for the MITKIN product accordion. */
defined( 'ABSPATH' ) || exit;

/** Translate common imported attribute values; never guess missing product facts. */
function mitkin_product_detail_value( $product, $names ) {
	$value = '';
	foreach ( $product->get_attributes() as $attribute ) {
		if ( ! $attribute instanceof WC_Product_Attribute ) { continue; }
		$name = $attribute->get_name();
		$label = wc_attribute_label( $name, $product );
		foreach ( $names as $alias ) {
			if ( preg_match( '/^' . preg_quote( $alias, '/' ) . '$/iu', preg_replace( '/^pa_/', '', $name ) ) || preg_match( '/^' . preg_quote( $alias, '/' ) . '$/iu', $label ) ) {
				$value = $product->get_attribute( $name );
				break 2;
			}
		}
	}
	if ( ! $value ) { return __( 'Информация уточняется', 'woodmart-child' ); }
	$translations = array(
		'cotton' => 'хлопок', 'linen' => 'лён', 'wool' => 'шерсть', 'merino' => 'мериносовая',
		'cashmere' => 'кашемир', 'polyester' => 'полиэстер', 'polyamide' => 'полиамид',
		'elastane' => 'эластан', 'viscose' => 'вискоза', 'silk' => 'шёлк', 'acrylic' => 'акрил',
		'regular fit' => 'Классический крой', 'slim fit' => 'Приталенный крой',
		'relaxed fit' => 'Свободный крой', 'oversized fit' => 'Объёмный крой',
		'straight fit' => 'Прямой крой', 'spring' => 'Весна', 'summer' => 'Лето',
		'autumn' => 'Осень', 'fall' => 'Осень', 'winter' => 'Зима',
		'all season' => 'Всесезонный', 'all-season' => 'Всесезонный',
		'hand wash' => 'Ручная стирка', 'machine wash' => 'Машинная стирка',
		'dry clean only' => 'Только химчистка', 'do not bleach' => 'Не отбеливать',
		'do not tumble dry' => 'Не сушить в барабане', 'dry flat' => 'Сушить горизонтально',
	);
	foreach ( $translations as $english => $russian ) {
		$value = preg_replace( '/\b' . preg_quote( $english, '/' ) . '\b/iu', $russian, $value );
	}
	// Unrecognised imported English needs a verified translation rather than a guessed instruction.
	return preg_match( '/[a-z]/i', $value ) ? __( 'Информация уточняется', 'woodmart-child' ) : $value;
}

function mitkin_product_details_table( $include_care = true ) {
	global $product;
	if ( ! $product instanceof WC_Product ) { return; }
	$rows = array(
		__( 'Состав', 'woodmart-child' ) => mitkin_product_detail_value( $product, array( 'composition', 'состав', 'material', 'материал', 'fabric' ) ),
		__( 'Артикул', 'woodmart-child' ) => $product->get_sku() ?: __( 'Не указан', 'woodmart-child' ),
		__( 'Крой', 'woodmart-child' ) => mitkin_product_detail_value( $product, array( 'fit', 'cut', 'крой', 'посадка' ) ),
		__( 'Сезон', 'woodmart-child' ) => mitkin_product_detail_value( $product, array( 'season', 'сезон' ) ),
		__( 'Уход за изделием', 'woodmart-child' ) => mitkin_product_detail_value( $product, array( 'care', 'уход', 'уход за изделием' ) ),
	);
	if ( false === $include_care ) { unset( $rows[ __( 'Уход за изделием', 'woodmart-child' ) ] ); }
	echo '<table class="mitkin-product-specifications"><tbody>';
	foreach ( $rows as $label => $value ) {
		echo '<tr><th scope="row">' . esc_html( $label ) . '</th><td>' . esc_html( $value ) . '</td></tr>';
	}
	$declaration = $product->get_meta( '_mitkin_declaration_url' );
	echo '<tr><th scope="row">' . esc_html__( 'Разрешительная документация', 'woodmart-child' ) . '</th><td>';
	if ( $declaration ) { echo '<a href="' . esc_url( $declaration ) . '" target="_blank" rel="noopener">' . esc_html__( 'Декларация соответствия', 'woodmart-child' ) . '</a>'; }
	else { echo esc_html__( 'Документ пока не добавлен', 'woodmart-child' ); }
	echo '</td></tr>';
	echo '</tbody></table>';
}

function mitkin_product_delivery_details() {
	$delivery = get_page_by_path( 'delivery-and-payment' );
	$returns = get_page_by_path( 'refund_returns' );
	echo '<p>' . esc_html__( 'Выберите доставку в пункт выдачи СДЭК или курьером при оформлении заказа. Доступные способы, стоимость и срок рассчитываются для вашего города.', 'woodmart-child' ) . '</p>';
	foreach ( array( array( $delivery, __( 'Доставка и оплата', 'woodmart-child' ) ), array( $returns, __( 'Обмен и возврат', 'woodmart-child' ) ) ) as $link ) {
		if ( $link[0] && 'publish' === $link[0]->post_status ) {
			echo '<p><a href="' . esc_url( get_permalink( $link[0] ) ) . '">' . esc_html( $link[1] ) . '</a></p>';
		}
	}
}

function mitkin_product_information_tabs( $tabs ) {
	foreach ( $tabs as $key => $tab ) {
		if ( preg_match( '/фирменные\s+детали|brand\s+details|signature\s+details/iu', wp_strip_all_tags( $tab['title'] ?? '' ) ) ) { unset( $tabs[ $key ] ); }
	}
	$tabs['additional_information'] = array( 'title' => __( 'О товаре', 'woodmart-child' ), 'priority' => 10, 'callback' => 'mitkin_product_details_table' );
	// Preserve an existing delivery/returns section and its content if the store has one.
	foreach ( $tabs as $tab ) {
		if ( preg_match( '/доставка|delivery|shipping/iu', wp_strip_all_tags( $tab['title'] ?? '' ) ) ) { return woocommerce_sort_product_tabs( $tabs ); }
	}
	$tabs['mitkin_delivery'] = array( 'title' => __( 'Доставка и возврат', 'woodmart-child' ), 'priority' => 25, 'callback' => 'mitkin_product_delivery_details' );
	return woocommerce_sort_product_tabs( $tabs );
}
add_filter( 'woocommerce_product_tabs', 'mitkin_product_information_tabs', 100 );

/** Product-specific compliance document, maintained by the shop administrator. */
add_action( 'woocommerce_product_options_general_product_data', function () {
	woocommerce_wp_text_input( array( 'id' => '_mitkin_declaration_url', 'label' => __( 'Декларация соответствия — ссылка', 'woodmart-child' ), 'type' => 'url', 'desc_tip' => true, 'description' => __( 'Ссылка на документ для раздела «Детали» на странице товара.', 'woodmart-child' ) ) );
} );
add_action( 'woocommerce_admin_process_product_object', function ( $product ) {
	if ( isset( $_POST['_mitkin_declaration_url'] ) ) { // WooCommerce verifies the product-edit nonce and capability before this hook.
		$product->update_meta_data( '_mitkin_declaration_url', esc_url_raw( wp_unslash( $_POST['_mitkin_declaration_url'] ) ) );
	}
} );
