<?php
/** Native product cards with related-product rules and private, browser-local viewing history. */
defined( 'ABSPATH' ) || exit;

function mitkin_discovery_visible_ids( $ids, $exclude = 0, $in_stock = false ) {
	$result = array();
	foreach ( array_slice( wp_parse_id_list( $ids ), 0, 24 ) as $id ) {
		$p = wc_get_product( $id );
		if ( $id === $exclude || ! $p || ! $p->is_type( array( 'simple', 'variable', 'external', 'grouped' ) ) || 'publish' !== $p->get_status() || ! $p->is_visible() || ( $in_stock && ! $p->is_in_stock() ) ) { continue; }
		$result[] = $id;
		if ( count( $result ) >= 12 ) { break; }
	}
	return $result;
}

function mitkin_discovery_cards( $ids ) {
	if ( ! $ids || ! function_exists( 'woodmart_shortcode_products' ) ) { return ''; }
	$saved = array();
	foreach ( array( 'product', 'post', 'woodmart_loop', 'woocommerce_loop' ) as $key ) { $saved[ $key ] = $GLOBALS[ $key ] ?? null; }
	try {
		return woodmart_shortcode_products( array(
			'post_type' => 'ids', 'include' => implode( ',', $ids ), 'orderby' => 'post__in', 'order' => 'ASC',
			'items_per_page' => count( $ids ), 'layout' => 'grid', 'columns' => 4, 'columns_tablet' => 3, 'columns_mobile' => 2,
			'pagination' => '', 'shop_tools' => 'no', 'force_not_ajax' => 'yes', 'product_hover' => 'inherit',
		) );
	} finally {
		foreach ( $saved as $key => $value ) { if ( null === $value ) { unset( $GLOBALS[ $key ] ); } else { $GLOBALS[ $key ] = $value; } }
	}
}

function mitkin_product_discovery( $product ) {
	$related = mitkin_discovery_visible_ids( array_merge( $product->get_upsell_ids(), wc_get_related_products( $product->get_id(), 20, array( $product->get_id() ) ) ), $product->get_id(), true );
	foreach ( array( 'related' => __( 'Вам также может понравиться', 'woodmart-child' ), 'recent' => __( 'Недавно просмотренные', 'woodmart-child' ) ) as $kind => $heading ) {
		if ( 'related' === $kind && ! $related ) { continue; }
		?>
		<section class="mitkin-product-slider" data-kind="<?php echo esc_attr( $kind ); ?>" <?php if ( 'recent' === $kind ) { echo 'hidden'; } ?> aria-labelledby="mitkin-<?php echo esc_attr( $kind ); ?>-title">
			<header><h2 id="mitkin-<?php echo esc_attr( $kind ); ?>-title"><?php echo esc_html( $heading ); ?></h2><div class="mitkin-slider-controls">
				<button type="button" data-direction="-1" aria-label="<?php esc_attr_e( 'Предыдущие товары', 'woodmart-child' ); ?>" aria-controls="mitkin-<?php echo esc_attr( $kind ); ?>-track">‹</button>
				<button type="button" data-direction="1" aria-label="<?php esc_attr_e( 'Следующие товары', 'woodmart-child' ); ?>" aria-controls="mitkin-<?php echo esc_attr( $kind ); ?>-track">›</button>
			</div></header>
			<div class="mitkin-slider-track" id="mitkin-<?php echo esc_attr( $kind ); ?>-track" tabindex="0" role="group" aria-label="<?php echo esc_attr( $heading ); ?>"><?php if ( 'related' === $kind ) { echo mitkin_discovery_cards( $related ); } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- native card renderer. ?></div>
		</section>
		<?php
	}
}

/** Read-only public endpoint. Only public, catalog-visible parent products can be returned. */
function mitkin_recent_product_cards() {
	nocache_headers();
	$raw = isset( $_POST['ids'] ) && is_string( $_POST['ids'] ) ? substr( wp_unslash( $_POST['ids'] ), 0, 300 ) : '';
	$current = isset( $_POST['current'] ) && is_scalar( $_POST['current'] ) ? absint( $_POST['current'] ) : 0;
	$ids = mitkin_discovery_visible_ids( $raw, $current );
	wp_send_json_success( array( 'html' => mitkin_discovery_cards( $ids ), 'ids' => $ids ) );
}
add_action( 'wc_ajax_mitkin_recent_products', 'mitkin_recent_product_cards' );
add_action( 'wp_enqueue_scripts', function () {
	if ( ! mitkin_is_product_page() ) { return; }
	foreach ( array( 'quick-shop', 'quick-shop-with-form', 'swatches-variations', 'add-to-cart-all-types', 'product-hover', 'product-more-description' ) as $module ) { woodmart_enqueue_js_script( $module ); }
	wp_enqueue_style( 'mitkin-discovery', get_stylesheet_directory_uri() . '/assets/css/product-discovery.css', array( 'mitkin-single-product' ), filemtime( get_stylesheet_directory() . '/assets/css/product-discovery.css' ) );
	wp_enqueue_script( 'mitkin-discovery', get_stylesheet_directory_uri() . '/assets/js/product-discovery.js', array( 'jquery' ), filemtime( get_stylesheet_directory() . '/assets/js/product-discovery.js' ), true );
	wp_localize_script( 'mitkin-discovery', 'mitkinDiscovery', array( 'url' => WC_AJAX::get_endpoint( 'mitkin_recent_products' ) ) );
}, 10050 );
