<?php
/** Shared MITKIN wordmark; supported child override of WoodMart's header logo element. */
defined( 'ABSPATH' ) || exit;
?>
<div class="site-logo whb-<?php echo esc_attr( $id ); ?>">
	<a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="wd-logo wd-main-logo" rel="home" aria-label="<?php esc_attr_e( 'MITKIN — на главную', 'woodmart-child' ); ?>">
		<img src="<?php echo esc_url( get_stylesheet_directory_uri() . '/assets/images/mitkin-wordmark.svg' ); ?>" width="196" height="46" alt="MITKIN" style="max-width:196px" decoding="async">
	</a>
</div>
