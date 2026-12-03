<?php
/**
 * Native cart contents and totals, with shipping selectors rendered in the delivery panel.
 *
 * @package WooCommerce\Templates
 * @version 11.2.2
 */

defined( 'ABSPATH' ) || exit;
$review_groups = mitkin_checkout_review_groups();
$look_savings = 0;
foreach ( $review_groups as $group ) {
	if ( $group['label'] ) {
		$look_savings += max( 0, $group['base'] - $group['subtotal'] );
	}
}
$look_savings = round( $look_savings, wc_get_price_decimals() );
?>
<table class="shop_table woocommerce-checkout-review-order-table mitkin-review-table">
	<thead><tr><th class="product-name"><?php esc_html_e( 'Product', 'woocommerce' ); ?></th><th class="product-total"><?php esc_html_e( 'Subtotal', 'woocommerce' ); ?></th></tr></thead>
	<tbody>
		<?php do_action( 'woocommerce_review_order_before_cart_contents' ); ?>
		<?php foreach ( $review_groups as $group ) : ?>
			<?php if ( ! $group['items'] ) { continue; } ?>
			<?php if ( $group['label'] ) : ?>
				<tr class="mitkin-look-heading"><td colspan="2"><strong><?php echo esc_html( sprintf( __( 'Готовый образ «%s»', 'woodmart-child' ), $group['label'] ) ); ?></strong>
				<?php if ( $group['base'] - $group['subtotal'] >= 0.01 ) : ?><span class="mitkin-look-benefit"><?php echo esc_html( sprintf( __( 'Выгода %s%%', 'woodmart-child' ), wc_format_localized_decimal( round( 100 * ( $group['base'] - $group['subtotal'] ) / $group['base'], 1 ) ) ) ); ?></span><?php endif; ?>
				</td></tr>
			<?php endif; ?>
		<?php foreach ( $group['items'] as $cart_item_key => $cart_item ) : ?>
			<?php
			$product = apply_filters( 'woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key );
			if ( ! $product || ! $product->exists() || $cart_item['quantity'] <= 0 || ! apply_filters( 'woocommerce_checkout_cart_item_visible', true, $cart_item, $cart_item_key ) ) {
				continue;
			}
			?>
			<tr class="<?php echo esc_attr( apply_filters( 'woocommerce_cart_item_class', $group['label'] ? 'cart_item mitkin-look-item' : 'cart_item', $cart_item, $cart_item_key ) ); ?>">
				<td class="product-name">
					<div class="mitkin-review-product">
						<a class="mitkin-review-remove" href="<?php echo esc_url( add_query_arg( '_wp_http_referer', wc_get_checkout_url(), wc_get_cart_remove_url( $cart_item_key ) ) ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Удалить товар «%s» из заказа', 'woodmart-child' ), $product->get_name() ) ); ?>" title="<?php esc_attr_e( 'Удалить товар', 'woodmart-child' ); ?>"><span aria-hidden="true">&times;</span></a>
						<div class="mitkin-review-image"><?php echo apply_filters( 'woocommerce_cart_item_thumbnail', $product->get_image( 'woocommerce_thumbnail' ), $cart_item, $cart_item_key ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- WooCommerce image HTML/filter. ?></div>
						<div class="mitkin-review-description">
							<span class="mitkin-review-name"><?php echo wp_kses_post( apply_filters( 'woocommerce_cart_item_name', $product->get_name(), $cart_item, $cart_item_key ) ); ?></span>
							<?php echo mitkin_checkout_review_item_data( $cart_item, (bool) $group['label'] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- WooCommerce escaped cart metadata. ?>
							<?php do_action( 'woocommerce_checkout_after_cart_item_meta', $cart_item, $cart_item_key ); ?>
						</div>
					</div>
				</td>
				<td class="product-total">
					<?php echo apply_filters( 'woocommerce_checkout_cart_item_quantity', '<span class="product-quantity">' . sprintf( esc_html__( '%s шт.', 'woodmart-child' ), esc_html( $cart_item['quantity'] ) ) . '</span>', $cart_item, $cart_item_key ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- standard WooCommerce filter. ?>
					<span class="mitkin-review-line-total"><?php echo apply_filters( 'woocommerce_cart_item_subtotal', WC()->cart->get_product_subtotal( $product, $cart_item['quantity'] ), $cart_item, $cart_item_key ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- WooCommerce formatted price/filter. ?></span>
				</td>
			</tr>
		<?php endforeach; ?>
		<?php if ( $group['label'] ) : ?>
			<tr class="mitkin-look-subtotal"><td colspan="2"><div class="mitkin-look-cost"><span><?php esc_html_e( 'Стоимость образа', 'woodmart-child' ); ?></span><span><?php if ( $group['base'] - $group['subtotal'] >= 0.01 ) : ?><del><?php echo wp_kses_post( wc_price( $group['base'] ) ); ?></del> <?php endif; ?><strong><?php echo wp_kses_post( wc_price( $group['subtotal'] ) ); ?></strong></span></div></td></tr>
		<?php endif; ?>
		<?php endforeach; ?>
		<?php do_action( 'woocommerce_review_order_after_cart_contents' ); ?>
	</tbody>
	<tfoot>
		<tr class="cart-subtotal"><th><?php esc_html_e( 'Стоимость', 'woodmart-child' ); ?></th><td><?php if ( $look_savings > 0 ) { echo wp_kses_post( wc_price( WC()->cart->get_displayed_subtotal() + $look_savings ) ); } else { wc_cart_totals_subtotal_html(); } ?></td></tr>
		<?php if ( $look_savings > 0 ) : ?><tr class="mitkin-look-discount"><th><?php esc_html_e( 'Скидка за готовый образ', 'woodmart-child' ); ?></th><td><?php echo wp_kses_post( wc_price( -$look_savings ) ); ?></td></tr><?php endif; ?>
		<?php foreach ( WC()->cart->get_coupons() as $code => $coupon ) : ?>
			<tr class="cart-discount coupon-<?php echo esc_attr( sanitize_title( $code ) ); ?>"><th><?php wc_cart_totals_coupon_label( $coupon ); ?></th><td><?php wc_cart_totals_coupon_html( $coupon ); ?></td></tr>
		<?php endforeach; ?>
		<?php if ( WC()->cart->needs_shipping() && WC()->cart->show_shipping() ) : ?>
			<tr class="mitkin-shipping-total"><th><?php esc_html_e( 'Доставка', 'woodmart-child' ); ?></th><td><?php echo wp_kses_post( WC()->cart->get_cart_shipping_total() ); ?></td></tr>
		<?php endif; ?>
		<?php foreach ( WC()->cart->get_fees() as $fee ) : ?>
			<tr class="fee"><th><?php echo esc_html( $fee->name ); ?></th><td><?php wc_cart_totals_fee_html( $fee ); ?></td></tr>
		<?php endforeach; ?>
		<?php if ( wc_tax_enabled() && ! WC()->cart->display_prices_including_tax() ) : ?>
			<?php if ( 'itemized' === get_option( 'woocommerce_tax_total_display' ) ) : ?>
				<?php foreach ( WC()->cart->get_tax_totals() as $code => $tax ) : ?>
					<tr class="tax-rate tax-rate-<?php echo esc_attr( sanitize_title( $code ) ); ?>"><th><?php echo esc_html( $tax->label ); ?></th><td><?php echo wp_kses_post( $tax->formatted_amount ); ?></td></tr>
				<?php endforeach; ?>
			<?php else : ?>
				<tr class="tax-total"><th><?php echo esc_html( WC()->countries->tax_or_vat() ); ?></th><td><?php wc_cart_totals_taxes_total_html(); ?></td></tr>
			<?php endif; ?>
		<?php endif; ?>
		<?php do_action( 'woocommerce_review_order_before_order_total' ); ?>
		<tr class="order-total"><th><?php esc_html_e( 'Итого', 'woodmart-child' ); ?></th><td><?php wc_cart_totals_order_total_html(); ?></td></tr>
		<?php do_action( 'woocommerce_review_order_after_order_total' ); ?>
	</tfoot>
</table>
