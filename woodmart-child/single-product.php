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
				<details open><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 3v18M9 3v18M15 3v18M20 3v18M2 6h20M2 12h20M2 18h20"/></svg><?php esc_html_e( 'Характеристики', 'woodmart-child' ); ?></summary><?php mitkin_product_details_table( false ); ?></details>
				<details><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m3 7 4 4 5-7 5 7 4-4-3 13H6L3 7Z"/></svg><?php esc_html_e( 'Фирменные детали', 'woodmart-child' ); ?></summary><?php mitkin_product_signature_details( $product ); ?></details>
				<details><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M10 6a2 2 0 1 1 3 2l-1 1v3L3 18v2h18v-2l-9-6"/></svg><?php esc_html_e( 'Уход за изделием', 'woodmart-child' ); ?></summary><p><?php echo esc_html( mitkin_product_detail_value( $product, array( 'care', 'уход', 'уход за изделием' ) ) ); ?></p></details>
				<details><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m2 8 10-5 10 5-10 5-10-5Zm0 4 10 5 10-5M2 16l10 5 10-5"/></svg><?php esc_html_e( 'Доставка и возврат', 'woodmart-child' ); ?></summary><?php mitkin_product_delivery_details(); ?></details>
			</aside>
			</div>
		</div>
		<?php mitkin_product_size_chart( $product ); ?>
		<?php mitkin_single_looks( $product ); ?>
		<?php if ( shortcode_exists( 'mitkin_product_look' ) ) { echo do_shortcode( '[mitkin_product_look]' ); } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
		<?php mitkin_product_discovery( $product ); ?>
		<?php if ( WC()->structured_data ) { WC()->structured_data->generate_product_data( $product ); } ?>
		<?php do_action( 'woocommerce_after_single_product' ); ?>
	</article>
<?php endwhile;
get_footer( 'shop' );
