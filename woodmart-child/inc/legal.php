<?php
/** Native form notices for WordPress comments/reviews and WooCommerce account access. */
defined( 'ABSPATH' ) || exit;

function mitkin_form_privacy_notice() {
	$privacy = get_privacy_policy_url();
	if ( ! $privacy ) {
		$page_id = (int) get_option( 'wp_page_for_privacy_policy' );
		$privacy = $page_id ? get_permalink( $page_id ) : home_url( '/privacy-policy/' );
	}
	$consent_page = get_page_by_path( 'personal-data-consent' );
	$consent = $consent_page ? get_permalink( $consent_page ) : home_url( '/personal-data-consent/' );
	echo '<p class="mitkin-form-legal-note">' . wp_kses_post( sprintf(
		__( 'Об использовании данных: <a href="%1$s" target="_blank" rel="noopener">политика конфиденциальности</a> и <a href="%2$s" target="_blank" rel="noopener">обработка персональных данных</a>.', 'woodmart-child' ),
		esc_url( $privacy ), esc_url( $consent )
	) ) . '</p>';
}
add_action( 'comment_form_after_fields', 'mitkin_form_privacy_notice' );
add_action( 'comment_form_logged_in_after', 'mitkin_form_privacy_notice' );
add_action( 'woocommerce_login_form_end', 'mitkin_form_privacy_notice' );
add_action( 'woocommerce_after_lost_password_form', 'mitkin_form_privacy_notice' );
