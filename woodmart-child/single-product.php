<?php
/** MITKIN WordPress product template. No Elementor layout or WooCommerce page-template override. */
defined( 'ABSPATH' ) || exit;
get_header( 'shop' );
while ( have_posts() ) :
	the_post();
	global $product;
	$product = wc_get_product( get_the_ID() );
	if ( ! $product ) { continue; }
	if ( post_password_required() ) { echo get_the_password_form(); continue; } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	?>
	<article id="product-<?php the_ID(); ?>" <?php wc_product_class( 'mitkin-single-product', $product ); ?>>
		<nav class="mitkin-product-breadcrumbs" aria-label="<?php esc_attr_e( 'Хлебные крошки', 'woodmart-child' ); ?>"><?php woocommerce_breadcrumb(); ?></nav>
		<?php do_action( 'woocommerce_before_single_product' ); ?>
		<div class="mitkin-product-grid">
			<?php mitkin_single_gallery( $product ); ?>
			<div class="mitkin-product-info">
			<section class="mitkin-product-purchase summary entry-summary" aria-labelledby="mitkin-product-title">
				<?php if ( has_term( 'novinki', 'product_cat', $product->get_id() ) ) : ?><span class="mitkin-product-new"><?php esc_html_e( 'Новинка', 'woodmart-child' ); ?></span><?php endif; ?>
				<h1 class="product_title entry-title" id="mitkin-product-title"><?php echo esc_html( $product->get_name() ); ?></h1>
				<?php woocommerce_template_single_price(); ?>
				<?php woocommerce_template_single_excerpt(); ?>
				<?php mitkin_single_colours( $product ); ?>
				<?php woocommerce_template_single_add_to_cart(); ?>
				<?php if ( class_exists( '\XTS\WC_Wishlist\Ui' ) && function_exists( 'woodmart_get_opt' ) && woodmart_get_opt( 'wishlist' ) ) : ?>
					<div class="mitkin-product-wishlist"><?php \XTS\WC_Wishlist\Ui::get_instance()->add_to_wishlist_btn( 'wd-action-btn wd-style-icon wd-wishlist-icon' ); ?></div>
				<?php endif; ?>
			</section>
			<aside class="mitkin-product-details" aria-label="<?php esc_attr_e( 'Информация о товаре', 'woodmart-child' ); ?>">
				<details open class="mitkin-product-description"><summary><?php esc_html_e( 'Описание', 'woodmart-child' ); ?></summary><div><?php echo wp_kses_post( wpautop( $product->get_description() ?: $product->get_short_description() ) ); ?></div></details>
				<details><summary><?php esc_html_e( 'Детали', 'woodmart-child' ); ?></summary><?php mitkin_product_details_table(); ?></details>
				<details><summary><?php esc_html_e( 'Доставка и оплата', 'woodmart-child' ); ?></summary><?php mitkin_product_delivery_details(); ?></details>
			</aside>
			</div>
		</div>
		<?php mitkin_product_size_chart( $product ); ?>
		<?php mitkin_single_native_bundles( $product ); ?>
		<?php
		$look_offer = shortcode_exists( 'mitkin_product_look' ) ? do_shortcode( '[mitkin_product_look]' ) : '';
		if ( trim( $look_offer ) ) {
			echo '<section class="mitkin-product-look-offer" aria-label="Готовый образ">' . $look_offer . '</section>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- trusted shortcode output.
		} else {
			mitkin_single_looks( $product );
		}
		?>
		<?php mitkin_product_discovery( $product ); ?>
		<?php if ( WC()->structured_data ) { WC()->structured_data->generate_product_data( $product ); } ?>
		<?php do_action( 'woocommerce_after_single_product' ); ?>
	</article>
<?php endwhile;
get_footer( 'shop' );
