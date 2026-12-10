<?php
/** Native CDEK lookup support and bounded caching of read-only carrier responses. */
defined( 'ABSPATH' ) || exit;

/** Never cache OAuth, order creation, payments, customer data or failed responses. */
function mitkin_cdek_cache_key( $args, $url ) {
	$host = wp_parse_url( $url, PHP_URL_HOST );
	$path = wp_parse_url( $url, PHP_URL_PATH );
	$method = strtoupper( $args['method'] ?? 'GET' );
	if ( ! in_array( $host, array( 'api.cdek.ru', 'api.edu.cdek.ru' ), true ) ) { return false; }
	$lookup = 'GET' === $method && in_array( $path, array( '/v2/location/cities', '/v2/location/suggest/cities', '/v2/deliverypoints' ), true );
	$calculator = 'POST' === $method && in_array( $path, array( '/v2/calculator/tariff', '/v2/calculator/tarifflist' ), true );
	if ( ! $lookup && ! $calculator ) { return false; }
	$headers = (array) ( $args['headers'] ?? array() );
	$auth = '';
	foreach ( $headers as $name => $value ) { if ( 'authorization' === strtolower( $name ) ) { $auth = $value; } }
	return array( 'key' => 'mitkin_cdek_v2_' . hash( 'sha256', $method . $url . wp_json_encode( $args['body'] ?? '' ) . wp_json_encode( $auth ) ), 'ttl' => $calculator ? 120 : 900 );
}
function mitkin_cdek_cached_response( $preempt, $args, $url ) {
	if ( false !== $preempt ) { return $preempt; }
	$key = mitkin_cdek_cache_key( $args, $url );
	$cached = $key ? get_transient( $key['key'] ) : false;
	if ( ! is_array( $cached ) ) { return $preempt; }
	// CDEK inspects getAll(); native WP HTTP headers are an object, never an array.
	$class = '\WpOrg\Requests\Utility\CaseInsensitiveDictionary';
	if ( ! class_exists( $class ) ) { return $preempt; }
	$cached['headers'] = new $class( $cached['headers'] ?? array() );
	return $cached;
}
add_filter( 'pre_http_request', 'mitkin_cdek_cached_response', 20, 3 );
function mitkin_cdek_store_response( $response, $args, $url ) {
	$key = mitkin_cdek_cache_key( $args, $url );
	if ( $key && 200 === wp_remote_retrieve_response_code( $response ) ) {
		$data = json_decode( wp_remote_retrieve_body( $response ), true );
		if ( is_array( $data ) && empty( $data['errors'] ) && empty( $data['error'] ) && strlen( wp_remote_retrieve_body( $response ) ) < 4 * MB_IN_BYTES ) {
			// Store only the carrier response, never request credentials or WordPress response objects.
			set_transient( $key['key'], array( 'headers' => array( 'content-type' => 'application/json' ), 'body' => wp_remote_retrieve_body( $response ), 'response' => $response['response'], 'cookies' => array(), 'filename' => null ), $key['ttl'] );
		}
	}
	return $response;
}
add_filter( 'http_response', 'mitkin_cdek_store_response', 20, 3 );

/** Public read-only city suggestions use the installed plugin's own authenticated API. */
function mitkin_checkout_cities() {
	$q = isset( $_GET['q'] ) ? sanitize_text_field( wp_unslash( $_GET['q'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- public read only lookup.
	if ( ! preg_match( '/^[\p{L}\s.\-]{2,60}$/u', $q ) || ! class_exists( '\Cdek\CdekApi' ) ) { wp_send_json_success( array() ); }
	$key = 'mitkin_city_' . md5( mb_strtolower( $q ) );
	$items = get_transient( $key );
	if ( false === $items ) {
		try {
			$items = array();
			foreach ( array_slice( ( new \Cdek\CdekApi() )->citySuggest( $q, 'RU' ), 0, 10 ) as $city ) {
				$name = sanitize_text_field( $city['city'] ?? explode( ',', $city['full_name'] ?? '' )[0] );
				if ( $name ) { $items[] = array( 'city' => $name, 'label' => sanitize_text_field( $city['full_name'] ?? $name ), 'region' => sanitize_text_field( $city['region'] ?? '' ) ); }
			}
			set_transient( $key, $items, HOUR_IN_SECONDS );
		} catch ( \Throwable $e ) { wp_send_json_error( array( 'message' => 'Подсказки временно недоступны. Укажите город вручную.' ), 503 ); }
	}
	wp_send_json_success( $items );
}
add_action( 'wc_ajax_mitkin_checkout_cities', 'mitkin_checkout_cities' );

/** Clear the carrier's own pickup session value inside the nonce-verified review update. */
function mitkin_checkout_reset_office_during_review( $posted ) {
	parse_str( $posted, $fields );
	if ( ! WC()->session || ! WC()->customer || ! class_exists( '\Cdek\Config' ) ) { return; }
	$prefix = ! empty( $fields['ship_to_different_address'] ) && ! wc_ship_to_billing_address_only() ? 'shipping_' : 'billing_';
	foreach ( array( 'city', 'state', 'postcode', 'country' ) as $part ) {
		$name = $prefix . $part;
		if ( ! isset( $fields[ $name ] ) || ! is_string( $fields[ $name ] ) ) { continue; }
		$getter = 'get_' . $name;
		if ( trim( wc_clean( $fields[ $name ] ) ) !== trim( WC()->customer->$getter( 'edit' ) ) ) {
			WC()->session->set( \Cdek\Config::DELIVERY_NAME . '_office_code', '' );
			break;
		}
	}
}
add_action( 'woocommerce_checkout_update_order_review', 'mitkin_checkout_reset_office_during_review', 1 );

/** Reuse only an unchanged CDEK shipping panel; native totals/payment always recalculate. */
function mitkin_checkout_shipping_key() {
	if ( ! WC()->cart || ! WC()->cart->needs_shipping() || ! WC()->session ) { return ''; }
	$packages = WC()->shipping()->get_packages();
	if ( ! $packages ) { return ''; }
	$data = array( WC()->customer->get_is_vat_exempt(), WC()->cart->display_prices_including_tax(), get_locale(), get_woocommerce_currency(), WC()->session->get( 'chosen_shipping_methods' ), WC()->customer->get_billing_city( 'edit' ), WC()->customer->get_shipping_city( 'edit' ) );
	foreach ( $packages as $package ) {
		if ( empty( $package['rates'] ) ) { return ''; }
		$rates = array();
		foreach ( $package['rates'] as $rate ) {
			// Other carriers may render cart-dependent custom fields: keep their native refresh.
			if ( 'official_cdek' !== $rate->get_method_id() ) { return ''; }
			$rates[] = array( $rate->get_id(), $rate->get_label(), $rate->get_cost(), $rate->get_taxes(), $rate->get_meta_data() );
		}
		$data[] = array( $package['destination'] ?? array(), $rates );
	}
	return hash( 'sha256', wp_json_encode( $data ) );
}
function mitkin_checkout_shipping_panel_unchanged() {
	$key = mitkin_checkout_shipping_key();
	if ( ! $key || empty( $_POST['post_data'] ) || ! is_string( $_POST['post_data'] ) ) { return false; } // Context only; WooCommerce validates the enclosing review request.
	parse_str( wp_unslash( $_POST['post_data'] ), $fields );
	return isset( $fields['mitkin_shipping_key'] ) && is_string( $fields['mitkin_shipping_key'] ) && hash_equals( $key, $fields['mitkin_shipping_key'] );
}
