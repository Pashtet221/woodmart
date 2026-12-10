<?php
/**
 * MITKIN native sorting control, rendered completely on the server.
 * Keeps WooCommerce options, selected value, query fields and its normal submit handler.
 * @version 9.7.0
 */
defined( 'ABSPATH' ) || exit;

// Keep the theme's list variation for unrelated widgets explicitly requesting it.
if ( ! empty( $list ) ) {
	require get_template_directory() . '/woocommerce/loop/orderby.php';
	return;
}
if ( isset( $catalog_orderby_options['menu_order'] ) ) {
	$catalog_orderby_options['menu_order'] = __( 'Сортировать', 'woodmart-child' );
}
?>
<form class="woocommerce-ordering mitkin-sort-control" method="get">
	<select name="orderby" class="orderby" aria-label="<?php esc_attr_e( 'Сортировка товаров', 'woodmart-child' ); ?>">
		<?php foreach ( $catalog_orderby_options as $id => $name ) : ?>
			<option value="<?php echo esc_attr( $id ); ?>" <?php selected( $orderby, $id ); ?>><?php echo esc_html( $name ); ?></option>
		<?php endforeach; ?>
	</select>
	<input type="hidden" name="paged" value="1">
	<?php wc_query_string_form_fields( null, array( 'orderby', 'submit', 'paged' ) ); ?>
</form>
