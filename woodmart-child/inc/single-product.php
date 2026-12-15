<?php
/** Custom WordPress single-product page, independent of the Elementor product layout. */
defined( 'ABSPATH' ) || exit;

function mitkin_is_product_page() {
	return ! is_admin() && ! wp_doing_ajax() && function_exists( 'is_product' ) && is_product();
}
add_filter( 'woodmart_layout_id', function ( $id ) { return mitkin_is_product_page() ? 0 : $id; }, PHP_INT_MAX );
add_filter( 'template_include', function ( $template ) {
	return mitkin_is_product_page() ? get_stylesheet_directory() . '/single-product.php' : $template;
}, 99 );
add_action( 'wp_enqueue_scripts', function () {
	if ( ! mitkin_is_product_page() ) { return; }
	$root = get_stylesheet_directory();
	$uri = get_stylesheet_directory_uri();
	wp_enqueue_style( 'mitkin-single-product', $uri . '/assets/css/single-product.css', array( 'mitkin-storefront' ), filemtime( $root . '/assets/css/single-product.css' ) );
	wp_enqueue_script( 'mitkin-single-product', $uri . '/assets/js/single-product.js', array( 'jquery', 'wc-add-to-cart-variation' ), filemtime( $root . '/assets/js/single-product.js' ), true );
	wp_enqueue_style( 'mitkin-product-sticky-cart', $uri . '/assets/css/product-sticky-cart.css', array( 'mitkin-single-product' ), filemtime( $root . '/assets/css/product-sticky-cart.css' ) );
	wp_enqueue_script( 'mitkin-product-sticky-cart', $uri . '/assets/js/product-sticky-cart.js', array( 'mitkin-single-product' ), filemtime( $root . '/assets/js/product-sticky-cart.js' ), true );
	wp_enqueue_script( 'mitkin-product-variation-preview', $uri . '/assets/js/product-variation-preview.js', array( 'mitkin-single-product' ), filemtime( $root . '/assets/js/product-variation-preview.js' ), true );
} , 10040 );
add_action( 'wp', function () {
	if ( ! mitkin_is_product_page() ) { return; }
	remove_action( 'woocommerce_before_single_product', 'woodmart_product_extra_content', 20 );
} );

/** Gallery images retain WordPress srcset and use the original attachment for enlargement. */
function mitkin_single_gallery( $product ) {
	$ids = array_values( array_unique( array_filter( array_merge( array( $product->get_image_id() ), $product->get_gallery_image_ids() ) ) ) );
	if ( ! $ids ) { echo '<div class="mitkin-product-gallery mitkin-product-gallery--empty">' . wc_placeholder_img( 'woocommerce_single' ) . '</div>'; return; } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	?>
	<div class="mitkin-product-gallery<?php echo 1 === count( $ids ) ? ' mitkin-product-gallery--single' : ''; ?>" aria-label="<?php esc_attr_e( 'Фотографии товара', 'woodmart-child' ); ?>">
		<?php foreach ( $ids as $i => $id ) : ?>
			<a class="mitkin-product-photo" href="<?php echo esc_url( wp_get_attachment_image_url( $id, 'full' ) ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Увеличить фото %d', 'woodmart-child' ), $i + 1 ) ); ?>">
				<?php echo wp_get_attachment_image( $id, 'large', false, array( 'class' => 0 === $i ? 'mitkin-product-main-image' : 'mitkin-product-grid-image', 'alt' => get_post_meta( $id, '_wp_attachment_image_alt', true ) ?: $product->get_name(), 'fetchpriority' => 0 === $i ? 'high' : 'auto', 'loading' => 0 === $i ? 'eager' : 'lazy', 'sizes' => '(max-width: 767px) 100vw, 32vw' ) ); ?>
				<span class="mitkin-product-zoom" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6v8M6 10h8"/></svg></span>
			</a>
		<?php endforeach; ?>
		<dialog class="mitkin-product-lightbox" aria-label="<?php esc_attr_e( 'Фотография товара', 'woodmart-child' ); ?>"><button type="button" class="mitkin-close-photo" aria-label="<?php esc_attr_e( 'Закрыть фотографию', 'woodmart-child' ); ?>">×</button><button type="button" class="mitkin-photo-prev" aria-label="Предыдущее фото">‹</button><img alt=""><button type="button" class="mitkin-photo-next" aria-label="Следующее фото">›</button><output class="mitkin-photo-counter" aria-live="polite"></output></dialog>
	</div>
	<?php
}

/** Show only existing looks containing the viewed product, using the look plugin's own purchase flow. */
function mitkin_single_looks( $product ) {
	if ( ! shortcode_exists( 'mitkin_looks' ) || ! function_exists( 'mitkin_looks_config' ) ) { return; }
	$ids = array();
	foreach ( get_posts( array( 'post_type' => 'mitkin_look', 'post_status' => 'publish', 'numberposts' => -1, 'fields' => 'ids' ) ) as $id ) {
		$config = mitkin_looks_config( $id );
		if ( array_key_exists( $product->get_id(), $config ) ) { $ids[] = $id; }
	}
	if ( ! $ids ) { return; }
	echo '<section class="mitkin-product-looks"><h2>' . esc_html__( 'Соберите образ', 'woodmart-child' ) . '</h2>';
	echo do_shortcode( '[mitkin_looks ids="' . implode( ',', array_map( 'absint', $ids ) ) . '" heading="no"]' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	echo '</section>';
}

add_filter( 'woocommerce_attribute_label', function ( $label, $name ) {
	if ( ! mitkin_is_product_page() ) { return $label; }
	$name = preg_replace( '/^pa_/', '', $name );
	if ( in_array( strtolower( $name ), array( 'size', 'размер' ), true ) ) { return __( 'Размер', 'woodmart-child' ); }
	if ( in_array( strtolower( $name ), array( 'color', 'colour', 'цвет' ), true ) ) { return __( 'Цвет', 'woodmart-child' ); }
	return $label;
}, 20, 2 );

add_filter( 'woocommerce_variation_option_name', function ( $label ) {
	if ( ! mitkin_is_product_page() ) { return $label; }
	$names = array( 'black' => 'Чёрный', 'white' => 'Белый', 'blue' => 'Синий', 'navy' => 'Тёмно-синий', 'beige' => 'Бежевый', 'brown' => 'Коричневый', 'gray' => 'Серый', 'grey' => 'Серый', 'green' => 'Зелёный', 'pink' => 'Розовый', 'red' => 'Красный', 'yellow' => 'Жёлтый', 'one size' => 'Единый размер' );
	if ( isset( $names[ strtolower( $label ) ] ) ) { return $names[ strtolower( $label ) ]; }
	return preg_replace_callback( '/(\d+)-(\d+)Y/', function ( $m ) { return $m[1] . '–' . $m[2] . ( '3' === $m[2] ? ' года' : ' лет' ); }, $label );
}, 20 );

/** Respect configured linked colour products; fixed product colours are informational, not invented variations. */
function mitkin_single_colours( $product ) {
	if ( class_exists( '\XTS\Modules\Linked_Variations\Frontend' ) ) {
		ob_start(); \XTS\Modules\Linked_Variations\Frontend::get_instance()->output(); $linked = ob_get_clean();
		if ( trim( $linked ) ) { echo $linked; return; } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- native WoodMart output.
	}
	$palette = array( 'beige' => '#c8b58c', 'black' => '#222420', 'blue' => '#345173', 'navy' => '#1f3042', 'brown' => '#795237', 'gray' => '#92918a', 'green' => '#596244', 'pink' => '#d8a6af', 'red' => '#a33730', 'white' => '#f4f1e8', 'yellow' => '#d3bd65' );
	foreach ( $product->get_attributes() as $attribute ) {
		if ( ! $attribute instanceof WC_Product_Attribute || ! preg_match( '/^(pa_)?(color|colour|цвет)$/iu', $attribute->get_name() ) || $attribute->get_variation() ) { continue; }
		$colours = $attribute->is_taxonomy() ? wc_get_product_terms( $product->get_id(), $attribute->get_name() ) : $attribute->get_options();
		if ( ! $colours ) { return; }
		echo '<div class="mitkin-static-colours"><p>' . esc_html__( 'Цвет:', 'woodmart-child' ) . ' ' . esc_html( $product->get_attribute( $attribute->get_name() ) ) . '</p><div class="mitkin-colour-options">';
		foreach ( $colours as $colour ) {
			$name = $colour instanceof WP_Term ? $colour->name : $colour;
			$slug = $colour instanceof WP_Term ? $colour->slug : strtolower( $colour );
			if ( isset( $palette[ $slug ] ) ) { echo '<span class="mitkin-fixed-colour" role="img" aria-label="' . esc_attr( $name ) . '" title="' . esc_attr( $name ) . '" style="background:' . esc_attr( $palette[ $slug ] ) . '"></span>'; }
		}
		echo '</div></div>';
		return;
	}
}

/** Restore WoodMart's native bundle purchase flow in the independent PHP template. */
function mitkin_single_native_bundles( $current_product ) {
	if ( ! $current_product instanceof WC_Product || ! class_exists( '\XTS\Modules\Frequently_Bought_Together\Frontend' ) || ! woodmart_get_opt( 'bought_together_enabled' ) ) { return; }
	$bundles = get_post_meta( $current_product->get_id(), 'woodmart_fbt_bundles_id', true );
	if ( ! is_array( $bundles ) || ! array_filter( $bundles ) ) { return; }
	$previous_product = $GLOBALS['product'] ?? null;
	$GLOBALS['product'] = $current_product;
	ob_start();
	try {
		\XTS\Modules\Frequently_Bought_Together\Frontend::get_instance()->get_bought_together_products( array( 'is_builder' => true, 'title' => '' ) );
	} finally {
		$html = ob_get_clean();
		$GLOBALS['product'] = $previous_product;
	}
	if ( trim( $html ) ) {
		echo '<section class="mitkin-native-bundles wd-fbt-wrap" aria-label="' . esc_attr__( 'Соберите готовый образ', 'woodmart-child' ) . '"><h2>' . esc_html__( 'Соберите готовый образ', 'woodmart-child' ) . '</h2>' . $html . '</section>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- WoodMart's native bundle renderer.
	}
}
