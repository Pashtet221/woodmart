<?php
/** Disposable local WooCommerce only; no external carrier requests or orders. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) { throw new RuntimeException( 'Local fixture only.' ); }
function perf_assert( $ok, $message ) { if ( ! $ok ) { throw new RuntimeException( $message ); } }
if ( ! class_exists( '\Cdek\Config' ) ) { eval( 'namespace Cdek; class Config { const DELIVERY_NAME = "official_cdek"; }' ); }
$_GET['wc-ajax'] = 'update_order_review';
wc_load_cart();
WC()->cart->empty_cart();
$ids = get_option( 'mitkin_test_products' );
WC()->cart->add_to_cart( $ids[0] );
WC()->customer->set_billing_country( 'RU' );
WC()->customer->set_billing_city( 'Москва' );
WC()->customer->set_billing_state( '' );
WC()->session->set( 'official_cdek_office_code', 'fixture-MSK' );
mitkin_checkout_reset_office_during_review( 'billing_city=' . rawurlencode( 'Москва' ) );
perf_assert( 'fixture-MSK' === WC()->session->get( 'official_cdek_office_code' ), 'Unchanged destination lost pickup.' );
mitkin_checkout_reset_office_during_review( 'billing_city=' . rawurlencode( 'Воронеж' ) );
perf_assert( '' === WC()->session->get( 'official_cdek_office_code' ), 'Changed city retained old pickup.' );
$rate = new WC_Shipping_Rate( 'official_cdek:1', 'Доставка СДЭК', 300, array(), 'official_cdek' );
$rate->add_meta_data( 'city', 'Москва' );
WC()->shipping()->packages = array( array( 'destination' => array( 'city' => 'Москва' ), 'rates' => array( $rate ) ) );
WC()->session->set( 'chosen_shipping_methods', array( 'official_cdek:1' ) );
$key = mitkin_checkout_shipping_key();
perf_assert( (bool) $key, 'CDEK panel key missing.' );
$_POST['post_data'] = 'mitkin_shipping_key=' . $key;
perf_assert( mitkin_checkout_shipping_panel_unchanged(), 'Unchanged CDEK panel should be reused.' );
$fragments = mitkin_checkout_fragments( array( '#payment' => 'native-payment', '.woocommerce-checkout-review-order-table' => 'native-totals' ) );
perf_assert( ! isset( $fragments['.mitkin-checkout-shipping-methods'] ), 'Unchanged delivery panel was rendered again.' );
perf_assert( isset( $fragments['#payment'], $fragments['.woocommerce-checkout-review-order-table'], $fragments['.mitkin-checkout-place-order'] ), 'Totals or payment refresh lost.' );
$rate->set_cost( 350 );
perf_assert( ! mitkin_checkout_shipping_panel_unchanged(), 'Changed shipping price must refresh.' );
$rate->set_cost( 300 );
$rate->add_meta_data( 'office', 'fixture-new-office' );
perf_assert( ! mitkin_checkout_shipping_panel_unchanged(), 'Changed pickup must refresh.' );
$rate->set_method_id( 'flat_rate' );
perf_assert( '' === mitkin_checkout_shipping_key(), 'Other carriers must retain their normal updates.' );
echo "PASS: pickup resets in the native review; unchanged CDEK panel omitted, changed price/pickup refreshed, other carriers and payment/totals preserved.\n";
