<?php
/** Run with wp eval-file in the disposable local WordPress only. */
if ( ! in_array( wp_parse_url( home_url(), PHP_URL_HOST ), array( 'localhost', '127.0.0.1' ), true ) ) { throw new RuntimeException( 'Local fixture only.' ); }
function delivery_assert( $value, $message ) { if ( ! $value ) { throw new RuntimeException( $message ); } }
$calc = 'https://api.cdek.ru/v2/calculator/tarifflist';
$args = array( 'method' => 'POST', 'headers' => array( 'Authorization' => 'fixture-only-token' ), 'body' => '{"to":{"city":"Воронеж"},"packages":[{"weight":500}]}' );
$key = mitkin_cdek_cache_key( $args, $calc );
delivery_assert( $key && 120 === $key['ttl'], 'Exact calculation must have a short cache.' );
delivery_assert( ! mitkin_cdek_cache_key( $args, 'https://api.cdek.ru/v2/orders/' ), 'Order writes must never be cached.' );
delivery_assert( ! mitkin_cdek_cache_key( $args, 'https://example.org/v2/calculator/tarifflist' ), 'Unrelated hosts must not be cached.' );
foreach ( array( 'body', 'headers' ) as $field ) {
	$changed = $args;
	$changed[ $field ] = 'body' === $field ? '{"to":{"city":"Москва"},"packages":[{"weight":1000}]}' : array( 'Authorization' => 'another-fixture-token' );
	delivery_assert( mitkin_cdek_cache_key( $changed, $calc )['key'] !== $key['key'], 'Different city/cart/account must not reuse a rate.' );
}
$response = array( 'headers' => array( 'content-type' => 'application/json' ), 'body' => '{"tariff_codes":[{"tariff_code":136,"delivery_sum":360}]}', 'response' => array( 'code' => 200, 'message' => 'OK' ) );
mitkin_cdek_store_response( $response, $args, $calc );
$hit = mitkin_cdek_cached_response( false, $args, $calc );
delivery_assert( is_array( $hit ) && $hit['body'] === $response['body'], 'Repeated exact calculation should reuse the successful carrier response.' );
delivery_assert( is_object( wp_remote_retrieve_headers( $hit ) ), 'CDEK requires a native header object on cache hits.' );
method_exists( wp_remote_retrieve_headers( $hit ), 'getAll' ); // PHP 8 TypeError regression.
delete_transient( $key['key'] );
$response['response']['code'] = 503;
mitkin_cdek_store_response( $response, $args, $calc );
delivery_assert( false === mitkin_cdek_cached_response( false, $args, $calc ), 'Carrier failures must not be cached.' );
echo "PASS: exact CDEK rate caching, cart/city/account isolation, no order writes or error caching.\n";
