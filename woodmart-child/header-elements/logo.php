<?php
/** Shared MITBERG wordmark; supported child override of WoodMart's header logo element. */
defined( 'ABSPATH' ) || exit;
?>
<div class="site-logo whb-<?php echo esc_attr( $id ); ?>">
	<a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="wd-logo wd-main-logo" rel="home" aria-label="<?php esc_attr_e( 'MITBERG — на главную', 'woodmart-child' ); ?>">
		<?php // Older Elementor CSS can replace the image source through the content property. ?>
		<img src="<?php echo esc_url( wp_get_attachment_image_url( 2681, 'full' ) ?: get_stylesheet_directory_uri() . '/assets/images/mitkin-wordmark.svg' ); ?>" width="196" height="65" alt="MITBERG" style="max-width:196px;content:normal" decoding="async">
	</a>
</div>
