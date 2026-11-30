<?php
/** Run via WP-CLI only in the disposable local checkout fixture. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || 'local' !== wp_get_environment_type() ) {
    throw new RuntimeException( 'Shipping preview tests require a local WP-CLI fixture.' );
}
$_GET['wc-ajax'] = 'update_order_review';
wc_load_cart();
WC()->cart->empty_cart();
$products = get_option( 'mitkin_test_products' );
if ( empty( $products[0] ) ) throw new RuntimeException( 'Seed the local checkout fixture first.' );
WC()->cart->add_to_cart( $products[0] );
WC()->customer->set_billing_country('RU');
WC()->customer->set_shipping_country('RU');
WC()->customer->set_billing_city('');
WC()->customer->set_shipping_city('');
WC()->customer->set_billing_postcode('');
WC()->customer->set_shipping_postcode('');
$p = WC()->cart->get_shipping_packages();
if ($p[0]['destination']['city'] !== 'Москва' || empty($p[0]['mitkin_city_preview']) || WC()->customer->get_billing_city('edit') !== '' || WC()->customer->get_shipping_city('edit') !== '') throw new RuntimeException('Preview mutated customer or failed to prepare package');
mitkin_checkout_begin_cdek_preview($p[0], (object) array('id'=>'official_cdek'));
if(WC()->customer->get_billing_city() !== 'Москва' || WC()->customer->get_billing_city('edit') !== '') throw new RuntimeException('Scoped CDEK compatibility failed');
mitkin_checkout_end_cdek_preview();
if(WC()->customer->get_billing_city() !== '') throw new RuntimeException('Preview getter escaped calculation');
WC()->customer->set_shipping_city('Санкт-Петербург');
WC()->customer->set_billing_city('Санкт-Петербург');
$p=WC()->cart->get_shipping_packages();
if($p[0]['destination']['city'] !== 'Санкт-Петербург' || !empty($p[0]['mitkin_city_preview'])) throw new RuntimeException('Actual city was overridden');
echo "PASS: real shipping packages use Moscow only for empty destination; customer values remain empty, CDEK getter scope ends, actual city wins.\n";
