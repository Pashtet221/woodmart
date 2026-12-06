<?php
/** Product-specific signature details and an explicitly approximate size reference. */
defined( 'ABSPATH' ) || exit;

function mitkin_product_signature_details( $product ) {
	$text = $product->get_meta( '_mitkin_signature_text' );
	$text = is_scalar( $text ) ? (string) $text : '';
	if ( ! $text ) {
		$text = mitkin_product_detail_value( $product, array( 'signature_details', 'фирменные детали' ) );
	}
	echo '<p>' . nl2br( esc_html( $text ) ) . '</p>';
	$details = $product->get_meta( '_mitkin_signature_images' );
	if ( ! is_array( $details ) || ! $details ) { return; }
	echo '<div class="mitkin-signature-grid">';
	foreach ( $details as $detail ) {
		if ( ! is_array( $detail ) ) { continue; }
		$id = absint( $detail['image'] ?? 0 );
		if ( ! $id || ! wp_attachment_is_image( $id ) ) { continue; }
		echo '<figure>' . wp_get_attachment_image( $id, 'woocommerce_thumbnail', false, array( 'loading' => 'lazy' ) ) . '<figcaption>' . esc_html( $detail['caption'] ?? '' ) . '</figcaption></figure>';
	}
	echo '</div>';
}

function mitkin_product_size_options( $product ) {
	foreach ( $product->get_attributes() as $attribute ) {
		if ( ! $attribute instanceof WC_Product_Attribute ) { continue; }
		if ( preg_match( '/^(pa_)?(size|размер)$/iu', $attribute->get_name() ) || preg_match( '/^размер$/iu', wc_attribute_label( $attribute->get_name(), $product ) ) ) {
			return $attribute->is_taxonomy() ? wc_get_product_terms( $product->get_id(), $attribute->get_name(), array( 'fields' => 'slugs' ) ) : $attribute->get_options();
		}
	}
	return array();
}

function mitkin_product_size_chart( $product ) {
	$options = mitkin_product_size_options( $product );
	if ( ! $options ) { return; }
	$raw = implode( ' ', $options );
	$child = (bool) preg_match( '/\d+[-–]\d+(y|\s*лет|\s*года)/iu', $raw );
	$numeric = ! array_filter( $options, function ( $size ) { return ! is_numeric( $size ); } );
	$shoes = $numeric && min( array_map( 'intval', $options ) ) >= 35 && max( array_map( 'intval', $options ) ) <= 47;
	$one = 1 === count( $options ) && preg_match( '/one.?size|единый/iu', $raw );
	?>
	<dialog class="mitkin-size-dialog" id="mitkin-size-chart" aria-labelledby="mitkin-size-chart-title">
		<button type="button" class="mitkin-close-size" aria-label="<?php esc_attr_e( 'Закрыть таблицу размеров', 'woodmart-child' ); ?>">×</button>
		<h2 id="mitkin-size-chart-title"><?php esc_html_e( 'Таблица размеров', 'woodmart-child' ); ?></h2>
		<p><?php esc_html_e( 'Ориентировочные значения. Посадка зависит от модели. Перед покупкой уточните мерки конкретного изделия.', 'woodmart-child' ); ?></p>
		<?php if ( $one ) : ?>
			<p><?php esc_html_e( 'Единый размер. Точные мерки изделия уточняйте у поддержки.', 'woodmart-child' ); ?></p>
		<?php else : ?>
		<div class="mitkin-size-table-wrap"><table><thead><tr>
			<th><?php esc_html_e( 'Размер', 'woodmart-child' ); ?></th>
			<?php if ( $child ) : ?><th><?php esc_html_e( 'Рост, см', 'woodmart-child' ); ?></th>
			<?php elseif ( $shoes ) : ?><th><?php esc_html_e( 'Длина стопы, см', 'woodmart-child' ); ?></th>
			<?php else : ?><th><?php esc_html_e( 'Обхват груди, см', 'woodmart-child' ); ?></th><th><?php esc_html_e( 'Обхват талии, см', 'woodmart-child' ); ?></th><th><?php esc_html_e( 'Обхват бёдер, см', 'woodmart-child' ); ?></th><?php endif; ?>
		</tr></thead><tbody>
		<?php
		$letters = array( 'xxs' => 42, 'xs' => 44, 's' => 46, 'm' => 48, 'l' => 50, 'xl' => 52, 'xxl' => 54, 'xxxl' => 56, '3xl' => 56 );
		$feet = array( 35 => '22,5', 36 => '23', 37 => '23,5', 38 => '24,5', 39 => '25', 40 => '25,5', 41 => '26,5', 42 => '27', 43 => '27,5', 44 => '28,5', 45 => '29', 46 => '29,5', 47 => '30,5' );
		usort( $options, function ( $a, $b ) use ( $letters ) {
			$left = $letters[ strtolower( $a ) ] ?? null; $right = $letters[ strtolower( $b ) ] ?? null;
			return null !== $left && null !== $right ? $left <=> $right : strnatcasecmp( $a, $b );
		} );
		foreach ( $options as $option ) {
			if ( $child && preg_match( '/(\d+)[-–](\d+)/', $option, $age ) ) {
				$cells = array( $age[1] . '–' . $age[2] . ( '3' === $age[2] ? ' года' : ' лет' ), ( 80 + 6 * (int) $age[1] ) . '–' . ( 80 + 6 * (int) $age[2] ) );
			} elseif ( $shoes ) {
				$cells = array( $option, $feet[ (int) $option ] ?? 'Уточняется' );
			} else {
				$size = is_numeric( $option ) ? (int) $option : ( $letters[ strtolower( $option ) ] ?? 0 );
				if ( ! $size ) { continue; }
				$cells = array( strtoupper( $option ), ( $size * 2 - 4 ) . '–' . ( $size * 2 ), ( $size * 2 - 16 ) . '–' . ( $size * 2 - 12 ), ( $size * 2 - 2 ) . '–' . ( $size * 2 + 2 ) );
			}
			echo '<tr>'; foreach ( $cells as $cell ) { echo '<td>' . esc_html( $cell ) . '</td>'; } echo '</tr>';
		}
		?>
		</tbody></table></div>
		<p><?php echo esc_html( $shoes ? __( 'Измерьте стопу от пятки до самого длинного пальца.', 'woodmart-child' ) : __( 'В таблице указаны мерки тела, а не изделия. Измеряйте обхваты сантиметровой лентой без натяжения.', 'woodmart-child' ) ); ?></p>
		<?php endif; ?>
	</dialog>
	<?php
}

/** Edit real detail photos and captions in the native WooCommerce product editor. */
add_filter( 'woocommerce_product_data_tabs', function ( $tabs ) {
	$tabs['mitkin_signature'] = array( 'label' => __( 'Фирменные детали', 'woodmart-child' ), 'target' => 'mitkin_signature_data', 'priority' => 65 );
	return $tabs;
} );
add_action( 'woocommerce_product_data_panels', function () {
	global $product_object;
	if ( ! $product_object ) { return; }
	echo '<div id="mitkin_signature_data" class="panel woocommerce_options_panel hidden">';
	woocommerce_wp_textarea_input( array( 'id' => '_mitkin_signature_text', 'label' => __( 'Описание деталей', 'woodmart-child' ), 'description' => __( 'Укажите особенности именно этого товара на русском языке.', 'woodmart-child' ), 'value' => $product_object->get_meta( '_mitkin_signature_text' ) ) );
	$images = $product_object->get_meta( '_mitkin_signature_images' );
	$images = is_array( $images ) ? $images : array();
	for ( $i = 0; $i < 4; $i++ ) {
		woocommerce_wp_text_input( array( 'id' => '_mitkin_signature_image_' . $i, 'type' => 'number', 'label' => sprintf( __( 'Фото детали %d — ID', 'woodmart-child' ), $i + 1 ), 'value' => $images[ $i ]['image'] ?? '', 'custom_attributes' => array( 'min' => 1, 'step' => 1 ) ) );
		echo '<p class="form-field"><button type="button" class="button mitkin-detail-image-select" data-target="_mitkin_signature_image_' . esc_attr( $i ) . '">' . esc_html__( 'Выбрать фото из медиатеки', 'woodmart-child' ) . '</button></p>';
		woocommerce_wp_text_input( array( 'id' => '_mitkin_signature_caption_' . $i, 'label' => sprintf( __( 'Подпись детали %d', 'woodmart-child' ), $i + 1 ), 'value' => $images[ $i ]['caption'] ?? '' ) );
	}
	echo '</div>';
} );
add_action( 'woocommerce_admin_process_product_object', function ( $product ) {
	// WooCommerce verifies its product-save nonce and edit permissions before this hook.
	if ( ! isset( $_POST['_mitkin_signature_text'] ) || ! is_string( $_POST['_mitkin_signature_text'] ) ) { return; } // phpcs:ignore WordPress.Security.NonceVerification.Missing
	$product->update_meta_data( '_mitkin_signature_text', sanitize_textarea_field( wp_unslash( $_POST['_mitkin_signature_text'] ) ) );
	$images = array();
	for ( $i = 0; $i < 4; $i++ ) {
		$id = isset( $_POST[ '_mitkin_signature_image_' . $i ] ) && is_scalar( $_POST[ '_mitkin_signature_image_' . $i ] ) ? absint( $_POST[ '_mitkin_signature_image_' . $i ] ) : 0;
		if ( $id && wp_attachment_is_image( $id ) ) {
			$caption = $_POST[ '_mitkin_signature_caption_' . $i ] ?? '';
			$images[] = array( 'image' => $id, 'caption' => is_string( $caption ) ? sanitize_text_field( wp_unslash( $caption ) ) : '' );
		}
	}
	$product->update_meta_data( '_mitkin_signature_images', $images );
} );
add_action( 'admin_enqueue_scripts', function () {
	$screen = get_current_screen();
	if ( ! $screen || 'product' !== $screen->id ) { return; }
	wp_enqueue_media();
	wp_enqueue_script( 'mitkin-product-admin', get_stylesheet_directory_uri() . '/assets/js/single-product-admin.js', array( 'jquery', 'media-editor' ), filemtime( get_stylesheet_directory() . '/assets/js/single-product-admin.js' ), true );
} );
