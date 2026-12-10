<?php
/**
 * Classic WooCommerce checkout presentation. No rates, gateways or totals are invented here.
 *
 * @package WoodmartChild
 */

defined( 'ABSPATH' ) || exit;

/** The child PHP checkout replaces only checkout layouts, never the site's header/footer. */
function mitkin_checkout_layout_id( $layout_id ) {
	return mitkin_is_classic_checkout() ? 0 : $layout_id;
}
add_filter( 'woodmart_layout_id', 'mitkin_checkout_layout_id', PHP_INT_MAX );

/** Resolve these child overrides after layout/plugin template filters. */
function mitkin_checkout_template( $template, $template_name ) {
	$templates = array( 'form-checkout.php', 'form-billing.php', 'form-shipping.php', 'review-order.php', 'payment.php', 'mitkin-place-order.php' );
	if ( mitkin_is_classic_checkout() && in_array( $template_name, array_map( function ( $name ) { return 'checkout/' . $name; }, $templates ), true ) ) {
		$child_template = get_stylesheet_directory() . '/woocommerce/' . $template_name;
		if ( is_readable( $child_template ) ) {
			return $child_template;
		}
	}
	return $template;
}
add_filter( 'woocommerce_locate_template', 'mitkin_checkout_template', PHP_INT_MAX, 2 );

/** Whether the current request renders the classic checkout or its AJAX fragments. */
function mitkin_is_classic_checkout() {
	if ( ! function_exists( 'WC' ) || ! function_exists( 'is_checkout' ) ) {
		return false;
	}

	$ajax_action = isset( $_GET['wc-ajax'] ) ? sanitize_key( wp_unslash( $_GET['wc-ajax'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- context only; WooCommerce verifies checkout requests.
	if ( in_array( $ajax_action, array( 'update_order_review', 'checkout' ), true ) ) {
		return true;
	}

	return is_checkout() && ! is_wc_endpoint_url() && ! has_block( 'woocommerce/checkout', get_post() );
}

/** Keep third-party review hooks, but render the standard payment function in its own panel. */
function mitkin_checkout_setup() {
	if ( mitkin_is_classic_checkout() ) {
		remove_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment', 20 );
		remove_action( 'woocommerce_before_checkout_form', 'woocommerce_checkout_coupon_form', 10 );
	}
}
add_action( 'wp', 'mitkin_checkout_setup', 30 );

/** Checkout needs the full content column, without changing header/footer or other pages. */
function mitkin_checkout_layout_option( $value, $option ) {
	return 'main_layout' === $option && mitkin_is_classic_checkout() ? 'full-width' : $value;
}
add_filter( 'woodmart_option', 'mitkin_checkout_layout_option', 10, 2 );

/** Do not let WoodMart render a second product table or hide the native cart loop. */
function mitkin_checkout_use_own_product_table( $replace ) {
	return mitkin_is_classic_checkout() ? false : $replace;
}
add_filter( 'woodmart_replace_checkout_template_condition', 'mitkin_checkout_use_own_product_table', PHP_INT_MAX );

/** Recognize an actual selected CDEK pickup rate; other carriers keep their address rules. */
function mitkin_checkout_is_cdek_pickup() {
	if ( ! WC()->session || ! WC()->shipping() ) {
		return false;
	}
	$chosen = WC()->session->get( 'chosen_shipping_methods', array() );
	if ( isset( $_POST['shipping_method'] ) && is_array( $_POST['shipping_method'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- read only; WooCommerce validates the request.
		$chosen = wc_clean( wp_unslash( $_POST['shipping_method'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
	}
	$packages = WC()->shipping()->get_packages();
	if ( ! $packages ) {
		return false;
	}
	foreach ( $packages as $index => $package ) {
		$rate = $package['rates'][ $chosen[ $index ] ?? '' ] ?? null;
		if ( ! $rate || 'official_cdek' !== $rate->get_method_id() || ! preg_match( '/пункт|пвз|pick.?up/iu', $rate->get_label() ) ) {
			return false;
		}
	}
	return true;
}

/** A Russia-only, compact address; native region/city/postcode IDs remain available to carriers. */
function mitkin_checkout_fields( $fields ) {
	if ( ! mitkin_is_classic_checkout() ) {
		return $fields;
	}
	foreach ( array( 'billing', 'shipping' ) as $group ) {
		unset( $fields[ $group ][ $group . '_company' ], $fields[ $group ][ $group . '_address_2' ] );
		$definitions = array(
			'country'   => array( 'default' => 'RU', 'class' => array( 'mitkin-country-field', 'address-field', 'update_totals_on_change' ) ),
			'state'     => array( 'label' => __( 'Область / край', 'woodmart-child' ), 'placeholder' => __( 'Например, Московская область', 'woodmart-child' ), 'priority' => 50, 'class' => array( 'form-row-first', 'address-field', 'update_totals_on_change' ) ),
			'city'      => array( 'required' => true, 'label' => __( 'Город', 'woodmart-child' ), 'placeholder' => __( 'Укажите город', 'woodmart-child' ), 'priority' => 60, 'class' => array( 'form-row-last', 'address-field', 'update_totals_on_change' ) ),
			'address_1' => array( 'required' => ! mitkin_checkout_is_cdek_pickup(), 'label' => __( 'Улица и дом', 'woodmart-child' ), 'placeholder' => __( 'Улица, дом', 'woodmart-child' ), 'priority' => 70, 'class' => array( 'form-row-wide', 'address-field', 'mitkin-address-street' ) ),
			'postcode'  => array( 'label' => __( 'Индекс', 'woodmart-child' ), 'placeholder' => '101000', 'priority' => 80, 'class' => array( 'form-row-wide', 'address-field', 'update_totals_on_change', 'mitkin-address-postcode' ) ),
		);
		foreach ( $definitions as $suffix => $definition ) {
			$key = $group . '_' . $suffix;
			if ( isset( $fields[ $group ][ $key ] ) ) {
				// Keep plugin classes, validation, required flags and native field types.
				$classes = (array) ( $fields[ $group ][ $key ]['class'] ?? array() );
				$classes = array_diff( $classes, array( 'form-row-first', 'form-row-last', 'form-row-wide' ) );
				$fields[ $group ][ $key ] = array_merge( $fields[ $group ][ $key ], $definition );
				$fields[ $group ][ $key ]['class'] = array_values( array_unique( array_merge( $classes, $definition['class'] ) ) );
			}
		}
		// Retain carrier-populated technical values without asking customers to type them.
		foreach ( array( 'state', 'postcode' ) as $suffix ) {
			$key = $group . '_' . $suffix;
			if ( isset( $fields[ $group ][ $key ] ) ) {
				$fields[ $group ][ $key ]['type'] = 'hidden';
				$fields[ $group ][ $key ]['required'] = false;
				$fields[ $group ][ $key ]['validate'] = array_values( array_diff( (array) ( $fields[ $group ][ $key ]['validate'] ?? array() ), array( 'state', 'postcode' ) ) );
			}
		}
	}
	$placeholders = array( 'first_name' => __( 'Имя', 'woodmart-child' ), 'last_name' => __( 'Фамилия', 'woodmart-child' ), 'phone' => '+7 (___) ___-__-__', 'email' => 'name@example.ru' );
	foreach ( $placeholders as $suffix => $placeholder ) {
		if ( isset( $fields['billing'][ 'billing_' . $suffix ] ) ) {
			$fields['billing'][ 'billing_' . $suffix ]['placeholder'] = $placeholder;
		}
	}
	if ( isset( $fields['billing']['billing_phone'] ) ) {
		$fields['billing']['billing_phone']['custom_attributes'] = array_merge( $fields['billing']['billing_phone']['custom_attributes'] ?? array(), array( 'inputmode' => 'tel', 'maxlength' => '18' ) );
	}
	$fields['billing']['billing_full_name'] = array(
		'type' => 'text', 'label' => __( 'Имя и фамилия', 'woodmart-child' ),
		'placeholder' => __( 'Иван Иванов', 'woodmart-child' ), 'required' => true,
		'class' => array( 'form-row-wide' ), 'priority' => 10,
		'autocomplete' => 'name',
	);
	foreach ( array( 'first_name', 'last_name' ) as $suffix ) {
		$fields['billing'][ 'billing_' . $suffix ]['type'] = 'hidden';
		$fields['billing'][ 'billing_' . $suffix ]['required'] = false;
	}
	foreach ( array( 'phone', 'email' ) as $suffix ) {
		$fields['billing'][ 'billing_' . $suffix ]['required'] = true;
	}
	return $fields;
}
add_filter( 'woocommerce_checkout_fields', 'mitkin_checkout_fields', PHP_INT_MAX );

/** WooCommerce's country script also sorts fields; keep its RU layout in sync with PHP. */
function mitkin_checkout_country_locale( $locale ) {
	if ( mitkin_is_classic_checkout() ) {
		$compact = array(
			'address_2' => array( 'hidden' => true, 'required' => false ),
			'state'     => array( 'hidden' => true, 'required' => false, 'priority' => 50 ),
			'city'      => array( 'required' => true, 'label' => __( 'Город', 'woodmart-child' ), 'priority' => 60 ),
			'address_1' => array( 'required' => ! mitkin_checkout_is_cdek_pickup(), 'label' => __( 'Улица и дом', 'woodmart-child' ), 'placeholder' => __( 'Улица, дом', 'woodmart-child' ), 'priority' => 70 ),
			'postcode'  => array( 'hidden' => true, 'required' => false, 'priority' => 80 ),
		);
		foreach ( $compact as $key => $settings ) {
			$locale['RU'][ $key ] = array_merge( $locale['RU'][ $key ] ?? array(), $settings );
		}
	}
	return $locale;
}
add_filter( 'woocommerce_get_country_locale', 'mitkin_checkout_country_locale', 100 );

/** Preserve saved apartment information when presenting the previous two lines as one input. */
function mitkin_checkout_value( $value, $input ) {
	if ( ! mitkin_is_classic_checkout() ) {
		return $value;
	}
	if ( 'billing_full_name' === $input && null === $value && WC()->customer ) {
		return trim( WC()->customer->get_billing_first_name() . ' ' . WC()->customer->get_billing_last_name() );
	}
	if ( in_array( $input, array( 'billing_country', 'shipping_country' ), true ) ) {
		return 'RU';
	}
	if ( null === $value && in_array( $input, array( 'billing_address_1', 'shipping_address_1' ), true ) && ! isset( $_POST[ $input ] ) && WC()->customer ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- display only; WooCommerce validates submissions.
		$prefix = 0 === strpos( $input, 'billing_' ) ? 'billing' : 'shipping';
		$line_1 = WC()->customer->{ 'get_' . $prefix . '_address_1' }();
		$line_2 = WC()->customer->{ 'get_' . $prefix . '_address_2' }();
		if ( $line_2 ) {
			return $line_1 && false !== strpos( $line_1, $line_2 ) ? $line_1 : trim( $line_1 . ', ' . $line_2, ', ' );
		}
	}
	return $value;
}
add_filter( 'woocommerce_checkout_get_value', 'mitkin_checkout_value', 20, 2 );

/** The same country and address representation must also be used during server validation. */
function mitkin_checkout_posted_data( $data ) {
	if ( mitkin_is_classic_checkout() ) {
		$full_name = trim( preg_replace( '/\s+/u', ' ', (string) ( $data['billing_full_name'] ?? '' ) ) );
		$names = preg_split( '/\s+/u', $full_name, 2 );
		$data['billing_first_name'] = $names[0] ?? '';
		$data['billing_last_name'] = $names[1] ?? '';
		if ( empty( $data['ship_to_different_address'] ) ) {
			$data['shipping_first_name'] = $data['billing_first_name'];
			$data['shipping_last_name'] = $data['billing_last_name'];
		}
		$data['billing_country']    = 'RU';
		$data['shipping_country']   = 'RU';
		if ( ! empty( $data['billing_phone'] ) ) {
			$digits = preg_replace( '/\D+/', '', $data['billing_phone'] );
			if ( 10 === strlen( $digits ) ) {
				$data['billing_phone'] = '+7' . $digits;
			} elseif ( 11 === strlen( $digits ) && in_array( $digits[0], array( '7', '8' ), true ) ) {
				$data['billing_phone'] = '+7' . substr( $digits, 1 );
			}
		}
		$data['billing_address_2']  = '';
		$data['shipping_address_2'] = '';
	}
	return $data;
}
add_filter( 'woocommerce_checkout_posted_data', 'mitkin_checkout_posted_data', 20 );

/** Assets are limited to the classic checkout; header, footer and order-pay stay untouched. */
function mitkin_checkout_assets() {
	if ( ! mitkin_is_classic_checkout() ) {
		return;
	}

	$directory = get_stylesheet_directory();
	$uri       = get_stylesheet_directory_uri();
	wp_enqueue_style( 'mitkin-checkout', $uri . '/assets/css/checkout.css', array( 'child-style' ), filemtime( $directory . '/assets/css/checkout.css' ) );
	$dependencies = array( 'jquery', 'wc-checkout' );
	if ( wp_script_is( 'cdek-map', 'enqueued' ) ) { $dependencies[] = 'cdek-map'; }
	wp_enqueue_script( 'mitkin-checkout', $uri . '/assets/js/checkout.js', $dependencies, filemtime( $directory . '/assets/js/checkout.js' ), true );
	wp_localize_script( 'mitkin-checkout', 'mitkinCheckout', array( 'inlineOfficeReset' => true, 'citiesUrl' => WC_AJAX::get_endpoint( 'mitkin_checkout_cities' ), 'emptyCartUrl' => wc_get_page_permalink( 'shop' ), 'editNonce' => wp_create_nonce( 'woocommerce-cart' ) ) );
}
add_action( 'wp_enqueue_scripts', 'mitkin_checkout_assets', 10020 );

/** Split only address fields; plugin-provided recipient fields retain their native definition. */
function mitkin_checkout_is_address_field( $key, $field ) {
	$address_keys = array( 'billing_company', 'billing_country', 'billing_state', 'billing_city', 'billing_postcode', 'billing_address_1', 'billing_address_2' );
	$is_address  = in_array( $key, $address_keys, true ) || in_array( 'address-field', (array) ( $field['class'] ?? array() ), true );
	return (bool) apply_filters( 'mitkin_checkout_is_address_field', $is_address, $key, $field );
}

/** Native package/rate markup includes shipping_method[], rate hooks and carrier pickup widgets. */
function mitkin_checkout_shipping_methods() {
	?>
	<div class="mitkin-checkout-shipping-methods" data-mitkin-shipping-key="<?php echo esc_attr( mitkin_checkout_shipping_key() ); ?>">
		<?php if ( WC()->cart && WC()->cart->needs_shipping() ) : ?>
			<table class="mitkin-shipping-table"><tbody>
				<?php do_action( 'woocommerce_review_order_before_shipping' ); ?>
				<?php wc_cart_totals_shipping_html(); ?>
				<?php do_action( 'woocommerce_review_order_after_shipping' ); ?>
			</tbody></table>
			<?php mitkin_checkout_preview_city_notice(); ?>
		<?php endif; ?>
	</div>
	<?php
}

/** The submit block remains in the order summary and is refreshed with the payment fragment. */
function mitkin_checkout_place_order() {
	wc_get_template( 'checkout/mitkin-place-order.php', array( 'order_button_text' => apply_filters( 'woocommerce_order_button_text', __( 'Place order', 'woocommerce' ) ) ) );
}

/** WooCommerce already refreshes the native review table and #payment; add the other two regions. */
function mitkin_checkout_fragments( $fragments ) {
	if ( ! mitkin_is_classic_checkout() ) {
		return $fragments;
	}

	if ( ! mitkin_checkout_shipping_panel_unchanged() ) {
		ob_start();
		mitkin_checkout_shipping_methods();
		$fragments['.mitkin-checkout-shipping-methods'] = ob_get_clean();
	}
	ob_start();
	mitkin_checkout_place_order();
	$fragments['.mitkin-checkout-place-order'] = ob_get_clean();
	return $fragments;
}
add_filter( 'woocommerce_update_order_review_fragments', 'mitkin_checkout_fragments', 20 );

/** Use the selected native gateway's action label on the initial render as well as AJAX. */
function mitkin_checkout_order_button_text( $text ) {
	if ( ! mitkin_is_classic_checkout() || ! WC()->session || ! WC()->cart || ! WC()->cart->needs_payment() ) {
		return $text;
	}
	$method = WC()->session->get( 'chosen_payment_method' );
	if ( 'cod' === $method ) {
		return __( 'Оформить заказ', 'woodmart-child' );
	}
	if ( 'yookassa_epl' === $method ) {
		return __( 'Оформить заказ', 'woodmart-child' );
	}
	return $text;
}
add_filter( 'woocommerce_order_button_text', 'mitkin_checkout_order_button_text', 100 );

/** Validate provided Russian numbers on the server as well as formatting them in the browser. */
function mitkin_checkout_validate_phone( $data, $errors ) {
	if ( mitkin_is_classic_checkout() && ! empty( $data['billing_phone'] ) && ! preg_match( '/^\+7\d{10}$/', $data['billing_phone'] ) ) {
		$errors->add( 'billing_phone_russian', __( 'Укажите полный номер телефона: +7 (999) 123-45-67.', 'woodmart-child' ), array( 'id' => 'billing_phone' ) );
	}
}
add_action( 'woocommerce_after_checkout_validation', 'mitkin_checkout_validate_phone', 10, 2 );

/** Estimate a new customer's shipping to Moscow without changing any customer/order field. */
function mitkin_checkout_preview_shipping_packages( $packages ) {
	if ( ! mitkin_is_classic_checkout() ) {
		return $packages;
	}
	if ( WC()->customer && ( '' !== trim( WC()->customer->get_billing_city( 'edit' ) ) || '' !== trim( WC()->customer->get_shipping_city( 'edit' ) ) ) ) {
		return $packages;
	}
	foreach ( $packages as &$package ) {
		$destination = $package['destination'] ?? array();
		if ( '' === trim( (string) ( $destination['city'] ?? '' ) ) && in_array( $destination['country'] ?? '', array( '', 'RU' ), true ) ) {
			$package['destination'] = array_merge( $destination, array( 'country' => 'RU', 'city' => 'Москва', 'state' => 'Москва', 'postcode' => '', 'address' => '', 'address_1' => '', 'address_2' => '' ) );
			$package['mitkin_city_preview'] = true;
		}
	}
	unset( $package );
	return $packages;
}
add_filter( 'woocommerce_cart_shipping_packages', 'mitkin_checkout_preview_shipping_packages', 100 );

/** Some CDEK versions read the customer rather than the package while fetching rates. */
function mitkin_checkout_begin_cdek_preview( $package, $method ) {
	$GLOBALS['mitkin_cdek_preview_rate'] = ! empty( $package['mitkin_city_preview'] ) && 'official_cdek' === $method->id;
}
function mitkin_checkout_end_cdek_preview() {
	$GLOBALS['mitkin_cdek_preview_rate'] = false;
}
function mitkin_checkout_cdek_preview_city( $city ) {
	return ! empty( $GLOBALS['mitkin_cdek_preview_rate'] ) && '' === trim( (string) $city ) ? 'Москва' : $city;
}
add_action( 'woocommerce_before_get_rates_for_package', 'mitkin_checkout_begin_cdek_preview', 10, 2 );
add_action( 'woocommerce_after_get_rates_for_package', 'mitkin_checkout_end_cdek_preview', 10 );
add_filter( 'woocommerce_customer_get_billing_city', 'mitkin_checkout_cdek_preview_city' );
add_filter( 'woocommerce_customer_get_shipping_city', 'mitkin_checkout_cdek_preview_city' );

/** Explain the provisional destination; WooCommerce still requires a real city to submit. */
function mitkin_checkout_preview_city_notice() {
	if ( WC()->customer && '' === trim( WC()->customer->get_billing_city( 'edit' ) ) && '' === trim( WC()->customer->get_shipping_city( 'edit' ) ) && in_array( WC()->customer->get_billing_country( 'edit' ), array( '', 'RU' ), true ) ) {
		echo '<p class="mitkin-shipping-preview">' . esc_html__( 'Предварительный расчёт доставки для Москвы. Укажите свой город, чтобы уточнить стоимость.', 'woodmart-child' ) . '</p>';
	}
}

/** Remove during the existing, nonce-protected review update, before its one totals calculation. */
function mitkin_checkout_remove_during_review( $posted ) {
	parse_str( $posted, $fields );
	$restore = ! empty( $fields['mitkin_restore_item'] );
	$field = $restore ? 'mitkin_restore_item' : 'mitkin_remove_item';
	if ( empty( $fields[ $field ] ) || ! is_string( $fields[ $field ] ) ) {
		return;
	}
	$key = wc_clean( $fields[ $field ] );
	$GLOBALS['mitkin_checkout_removal'] = array( 'key' => $key, 'success' => false, 'restore' => $restore );
	if ( ! isset( $fields['mitkin_remove_nonce'] ) || ! is_string( $fields['mitkin_remove_nonce'] ) || ! wp_verify_nonce( $fields['mitkin_remove_nonce'], 'woocommerce-cart' ) ) {
		wc_add_notice( __( 'Обновите страницу и повторите удаление товара.', 'woodmart-child' ), 'error' );
		return;
	}
	$hook = $restore ? 'woocommerce_cart_item_restored' : 'woocommerce_cart_item_removed';
	$callback = array( WC()->cart, 'calculate_totals' );
	$priority = has_action( $hook, $callback );
	if ( false !== $priority ) {
		remove_action( $hook, $callback, $priority );
	}
	try {
		if ( $restore ) {
			if ( ! WC()->cart->get_cart_item( $key ) ) {
				$item = WC()->cart->get_removed_cart_contents()[ $key ] ?? null;
				if ( ! $item ) { throw new Exception( __( 'Этот товар уже нельзя восстановить.', 'woodmart-child' ) ); }
				$item['data'] = wc_get_product( $item['variation_id'] ?: $item['product_id'] );
				if ( ! $item['data'] ) { throw new Exception( __( 'Товар больше недоступен.', 'woodmart-child' ) ); }
				mitkin_checkout_check_quantity( $item, $key, $item['quantity'] );
				WC()->cart->restore_cart_item( $key );
			}
			$GLOBALS['mitkin_checkout_removal']['success'] = (bool) WC()->cart->get_cart_item( $key );
			return;
		}
		// Repeated delivery-plugin updates may resend the same key: removal is idempotent.
		if ( WC()->cart->get_cart_item( $key ) ) {
			WC()->cart->remove_cart_item( $key );
			do_action( 'internal_woocommerce_cart_item_removed_from_user_request', $key, WC()->cart );
		}
		$GLOBALS['mitkin_checkout_removal']['success'] = ! WC()->cart->get_cart_item( $key );
	} catch ( Exception $error ) {
		wc_add_notice( $error->getMessage(), 'error' );
	} finally {
		if ( false !== $priority ) {
			add_action( $hook, $callback, $priority, 0 );
		}
	}
}
add_action( 'woocommerce_checkout_update_order_review', 'mitkin_checkout_remove_during_review', 5 );

/** Refresh header/mini-cart in the same response, without a second fragment request. */
function mitkin_checkout_removal_fragments( $fragments ) {
	if ( empty( $GLOBALS['mitkin_checkout_removal'] ) && empty( $GLOBALS['mitkin_checkout_edit'] ) ) {
		return $fragments;
	}
	if ( ! empty( $GLOBALS['mitkin_checkout_removal'] ) ) {
		$result = $GLOBALS['mitkin_checkout_removal'];
		$fragments['.mitkin-checkout-cart-state'] = '<div class="mitkin-checkout-cart-state" hidden data-key="' . esc_attr( $result['key'] ) . '" data-success="' . ( $result['success'] ? '1' : '0' ) . '" data-empty="' . ( WC()->cart->is_empty() ? '1' : '0' ) . '"></div>';
	}
	if ( ! empty( $GLOBALS['mitkin_checkout_edit'] ) ) {
		$edit = $GLOBALS['mitkin_checkout_edit'];
		$fragments['.mitkin-checkout-edit-state'] = '<div class="mitkin-checkout-edit-state" hidden data-id="' . esc_attr( $edit['id'] ) . '" data-success="' . ( $edit['success'] ? '1' : '0' ) . '" data-message="' . esc_attr( $edit['message'] ?? '' ) . '"></div>';
	}
	ob_start();
	woocommerce_mini_cart();
	$fragments = array_merge( $fragments, apply_filters( 'woocommerce_add_to_cart_fragments', array( 'div.widget_shopping_cart_content' => '<div class="widget_shopping_cart_content">' . ob_get_clean() . '</div>' ) ) );
	return $fragments;
}
add_filter( 'woocommerce_update_order_review_fragments', 'mitkin_checkout_removal_fragments', 30 );

/** A retried last-item removal must return its acknowledgement, not an expired-session form. */
function mitkin_checkout_allow_empty_removal_review( $expired ) {
	if ( empty( $_POST['post_data'] ) || ! is_string( $_POST['post_data'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- outer WooCommerce review nonce is already verified.
		return $expired;
	}
	parse_str( wp_unslash( $_POST['post_data'] ), $fields ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
	if ( ! empty( WC()->cart->get_removed_cart_contents() ) && isset( $fields['mitkin_empty_cart_nonce'] ) && is_string( $fields['mitkin_empty_cart_nonce'] ) && wp_verify_nonce( $fields['mitkin_empty_cart_nonce'], 'woocommerce-cart' ) ) { return false; }
	if ( ! empty( $fields['mitkin_remove_item'] ) && is_string( $fields['mitkin_remove_item'] ) && isset( $fields['mitkin_remove_nonce'] ) && is_string( $fields['mitkin_remove_nonce'] ) && wp_verify_nonce( $fields['mitkin_remove_nonce'], 'woocommerce-cart' ) ) {
		return false;
	}
	return $expired;
}
add_filter( 'woocommerce_checkout_update_order_review_expired', 'mitkin_checkout_allow_empty_removal_review' );
