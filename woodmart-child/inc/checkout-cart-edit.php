<?php
/** Quantity and size editing through the existing WooCommerce checkout review request. */
defined( 'ABSPATH' ) || exit;

/** Resolve only sizes matching this line's other attributes (e.g. colour). */
function mitkin_checkout_size_choices( $item ) {
	static $cache = array();
	if ( empty( $item['variation_id'] ) ) { return array(); }
	$parent = wc_get_product( $item['product_id'] );
	if ( ! $parent || ! $parent->is_type( 'variable' ) ) { return array(); }
	$attributes = $parent->get_variation_attributes();
	$size_attribute = '';
	foreach ( $attributes as $name => $values ) {
		if ( preg_match( '/size|размер/iu', $name . ' ' . wc_attribute_label( $name, $parent ) ) ) { $size_attribute = $name; break; }
	}
	if ( ! $size_attribute ) { return array(); }
	$key = 'attribute_' . sanitize_title( $size_attribute );
	$other = $item['variation'];
	unset( $other[ $key ] );
	$cache_key = md5( serialize( array( $parent->get_id(), $other, $item['_mitkin_look_id'] ?? 0 ) ) );
	if ( isset( $cache[ $cache_key ] ) ) { return $cache[ $cache_key ]; }
	$allowed = null;
	if ( ! empty( $item['_mitkin_look_id'] ) && function_exists( 'mitkin_looks_config' ) && function_exists( 'mitkin_looks_choices' ) ) {
		$config = mitkin_looks_config( $item['_mitkin_look_id'] );
		if ( isset( $config[ $parent->get_id() ] ) ) {
			$allowed = array_map( function ( $product ) { return $product->get_id(); }, mitkin_looks_choices( $parent, $config[ $parent->get_id() ] ) );
		}
	}
	$result = array( 'attribute' => $key, 'options' => array() );
	$store = WC_Data_Store::load( 'product' );
	foreach ( $attributes[ $size_attribute ] as $value ) {
		$variation_attributes = $other + array( $key => $value );
		$id = $store->find_matching_product_variation( $parent, $variation_attributes );
		if ( ! $id || ( is_array( $allowed ) && ! in_array( $id, $allowed, true ) ) ) { continue; }
		$product = wc_get_product( $id );
		if ( ! $product || 'publish' !== $product->get_status() ) { continue; }
		$term = taxonomy_exists( $size_attribute ) ? get_term_by( 'slug', $value, $size_attribute ) : false;
		$result['options'][ $value ] = array( 'id' => $id, 'label' => $term ? $term->name : $value, 'available' => $product->is_purchasable() && $product->is_in_stock() );
	}
	$cache[ $cache_key ] = $result;
	return $result;
}

function mitkin_checkout_size_control( $item, $cart_key ) {
	$choices = mitkin_checkout_size_choices( $item );
	if ( empty( $choices['options'] ) ) { return; }
	$current = $item['variation'][ $choices['attribute'] ] ?? '';
	?>
	<label class="mitkin-review-size"><span><?php esc_html_e( 'Размер', 'woodmart-child' ); ?></span>
		<select class="mitkin-item-size" data-cart-key="<?php echo esc_attr( $cart_key ); ?>" data-current="<?php echo esc_attr( $current ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Размер товара «%s»', 'woodmart-child' ), $item['data']->get_name() ) ); ?>">
			<?php foreach ( $choices['options'] as $value => $choice ) : ?>
				<option value="<?php echo esc_attr( $value ); ?>" <?php selected( (string) $value, (string) $current ); ?> <?php disabled( ! $choice['available'] && (string) $value !== (string) $current ); ?>><?php echo esc_html( $choice['label'] . ( $choice['available'] ? '' : __( ' — нет в наличии', 'woodmart-child' ) ) ); ?></option>
			<?php endforeach; ?>
		</select>
	</label>
	<?php
}

function mitkin_checkout_quantity_control( $item, $key ) {
	$product = $item['data'];
	$qty = $item['quantity'];
	if ( $product->is_sold_individually() ) { return '<span class="product-quantity">1 шт.</span>'; }
	$max = $product->get_max_purchase_quantity();
	ob_start();
	?>
	<div class="mitkin-review-quantity">
		<button type="button" class="mitkin-qty-button" data-step="-1" aria-label="<?php esc_attr_e( 'Уменьшить количество', 'woodmart-child' ); ?>" <?php disabled( $qty <= 1 ); ?>>−</button>
		<input type="number" class="mitkin-item-qty" min="1" step="1" <?php if ( $max > 0 ) { echo 'max="' . esc_attr( $max ) . '"'; } ?> value="<?php echo esc_attr( $qty ); ?>" data-current="<?php echo esc_attr( $qty ); ?>" data-cart-key="<?php echo esc_attr( $key ); ?>" inputmode="numeric" aria-label="<?php echo esc_attr( sprintf( __( 'Количество товара «%s»', 'woodmart-child' ), $product->get_name() ) ); ?>">
		<button type="button" class="mitkin-qty-button" data-step="1" aria-label="<?php esc_attr_e( 'Увеличить количество', 'woodmart-child' ); ?>" <?php disabled( $max > 0 && $qty >= $max ); ?>>+</button>
	</div>
	<?php
	return ob_get_clean();
}

/** Native stock accounting, including other lines sharing the managed stock record. */
function mitkin_checkout_check_quantity( $item, $key, $qty ) {
	$product = $item['data'];
	if ( $qty < 1 || ! $product->is_purchasable() || ! $product->is_in_stock() || ( $product->is_sold_individually() && $qty > 1 ) ) {
		throw new Exception( __( 'Это количество товара недоступно.', 'woodmart-child' ) );
	}
	if ( $product->managing_stock() && ! $product->backorders_allowed() ) {
		$needed = $qty;
		foreach ( WC()->cart->get_cart() as $other_key => $other ) {
			if ( $other_key !== $key && $other['data']->get_stock_managed_by_id() === $product->get_stock_managed_by_id() ) { $needed += $other['quantity']; }
		}
		if ( ! $product->has_enough_stock( $needed ) ) { throw new Exception( __( 'Недостаточно товара на складе для выбранного количества.', 'woodmart-child' ) ); }
	}
	if ( ! apply_filters( 'woocommerce_update_cart_validation', true, $key, $item, $qty ) ) { throw new Exception( __( 'Не удалось изменить количество товара.', 'woodmart-child' ) ); }
}

/** Keep extension metadata, but let WooCommerce and the look plugin regenerate derived values. */
function mitkin_checkout_cart_custom_data( $item ) {
	return array_diff_key( $item, array_flip( array( 'key', 'product_id', 'variation_id', 'variation', 'quantity', 'data', 'data_hash', 'line_tax_data', 'line_subtotal', 'line_subtotal_tax', 'line_total', 'line_tax', '_mitkin_base_price' ) ) );
}

function mitkin_checkout_edit_during_review( $posted ) {
	parse_str( $posted, $fields );
	if ( empty( $fields['mitkin_cart_edit'] ) || ! is_string( $fields['mitkin_cart_edit'] ) || ! empty( $fields['mitkin_remove_item'] ) ) { return; }
	$edit = json_decode( $fields['mitkin_cart_edit'], true );
	if ( ! is_array( $edit ) || ! isset( $edit['id'], $edit['key'], $edit['action'] ) || ! is_string( $edit['id'] ) || ! preg_match( '/^[a-zA-Z0-9-]{10,80}$/', $edit['id'] ) || ! is_string( $edit['key'] ) || ! is_string( $edit['action'] ) ) { return; }
	$result = array( 'id' => $edit['id'], 'key' => $edit['key'], 'success' => false );
	$deferred = array();
	try {
		if ( ! isset( $fields['mitkin_edit_nonce'] ) || ! is_string( $fields['mitkin_edit_nonce'] ) || ! wp_verify_nonce( $fields['mitkin_edit_nonce'], 'woocommerce-cart' ) ) { throw new Exception( __( 'Обновите страницу и повторите изменение товара.', 'woodmart-child' ) ); }
		$history = WC()->session->get( 'mitkin_checkout_edits', array() );
		if ( isset( $history[ $edit['id'] ] ) ) { $GLOBALS['mitkin_checkout_edit'] = $history[ $edit['id'] ]; return; }
		$cart = WC()->cart;
		$key = $edit['key'];
		$item = $cart->get_cart_item( $key );
		if ( ! $item ) { throw new Exception( __( 'Состав заказа изменился. Повторите выбор для нужного товара.', 'woodmart-child' ) ); }
		// The review request performs the sole totals/delivery calculation after these mutations.
		foreach ( array( 'woocommerce_add_to_cart', 'woocommerce_cart_item_removed' ) as $hook ) {
			$priority = has_action( $hook, array( $cart, 'calculate_totals' ) );
			if ( false !== $priority ) { remove_action( $hook, array( $cart, 'calculate_totals' ), $priority ); $deferred[ $hook ] = $priority; }
		}
		if ( 'quantity' === $edit['action'] ) {
			if ( ! isset( $edit['quantity'] ) || ! is_scalar( $edit['quantity'] ) || ! is_numeric( $edit['quantity'] ) || ! is_finite( (float) $edit['quantity'] ) ) { throw new Exception( __( 'Укажите корректное количество.', 'woodmart-child' ) ); }
			$qty = wc_stock_amount( $edit['quantity'] );
			mitkin_checkout_check_quantity( $item, $key, $qty );
			$cart->set_quantity( $key, $qty, false );
			do_action( 'internal_woocommerce_cart_item_updated_from_user_request', $key, $qty, $item['quantity'], $cart );
		} elseif ( 'size' === $edit['action'] ) {
			$choices = mitkin_checkout_size_choices( $item );
			$value = $edit['value'] ?? null;
			if ( ! is_string( $value ) || empty( $choices['options'][ $value ]['available'] ) ) { throw new Exception( __( 'Этот размер сейчас недоступен. Выберите другой.', 'woodmart-child' ) ); }
			$choice = $choices['options'][ $value ];
			$attributes = $item['variation'];
			$attributes[ $choices['attribute'] ] = $value;
			if ( $attributes !== $item['variation'] ) {
				$metadata = mitkin_checkout_cart_custom_data( $item );
				// Exclude only the replaced line from stock accounting. No removal hooks run on failure.
				unset( $cart->cart_contents[ $key ] );
				$new_key = false;
				try {
					if ( apply_filters( 'woocommerce_add_to_cart_validation', true, $item['product_id'], $item['quantity'], $choice['id'], $attributes, $metadata ) ) {
						$new_key = $cart->add_to_cart( $item['product_id'], $item['quantity'], $choice['id'], $attributes, $metadata );
					}
				} finally {
					if ( ! $new_key ) { $cart->cart_contents[ $key ] = $item; }
				}
				if ( ! $new_key ) { throw new Exception( __( 'Размер не изменён. Проверьте доступность товара.', 'woodmart-child' ) ); }
				if ( $new_key !== $key ) {
					$cart->cart_contents[ $key ] = $item;
					$cart->remove_cart_item( $key );
				}
				$result['key'] = $new_key;
			}
		} else { throw new Exception( __( 'Недопустимое изменение товара.', 'woodmart-child' ) ); }
		$result['success'] = true;
	} catch ( Exception $error ) {
		$result['message'] = $error->getMessage();
		wc_add_notice( $result['message'], 'error' );
	} finally {
		foreach ( $deferred as $hook => $priority ) { add_action( $hook, array( WC()->cart, 'calculate_totals' ), $priority, 0 ); }
	}
	$GLOBALS['mitkin_checkout_edit'] = $result;
	if ( isset( $history ) ) {
		$history[ $edit['id'] ] = $result;
		WC()->session->set( 'mitkin_checkout_edits', array_slice( $history, -10, null, true ) );
	}
}
add_action( 'woocommerce_checkout_update_order_review', 'mitkin_checkout_edit_during_review', 6 );
