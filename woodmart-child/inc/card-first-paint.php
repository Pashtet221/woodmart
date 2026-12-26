<?php
/** Render the catalogue purchase tray before HTML reaches the browser. */
defined( 'ABSPATH' ) || exit;

function mitkin_card_first_paint( $html, $product ) {
    if ( ! class_exists( 'DOMDocument' ) || ! $product instanceof WC_Product || str_contains( $html, 'mk-state-card' ) ) { return $html; }
    $previous = libxml_use_internal_errors( true );
    $document = new DOMDocument( '1.0', 'UTF-8' );
    $loaded = $document->loadHTML( '<?xml encoding="UTF-8"><div id="mitkin-card-root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD );
    libxml_clear_errors();
    libxml_use_internal_errors( $previous );
    if ( ! $loaded ) { return $html; }
    $xpath = new DOMXPath( $document );
    $find = static function ( $class, $context = null ) use ( $xpath ) {
        return $xpath->query( './/*[contains(concat(" ",normalize-space(@class)," ")," ' . $class . ' ")]', $context )->item( 0 );
    };
    $card = $find( 'wd-product' );
    if ( ! $card ) { return $html; }
    $media = $find( 'product-element-top', $card );
    $bottom = $find( 'product-element-bottom', $card );
    $form = $find( 'variations_form', $card );
    $cart = $find( 'wd-add-btn', $card );
    $price = $bottom ? $find( 'price', $bottom ) : null;
    if ( ! $media || ! $bottom || ! $price || ( ! $form && ! $cart ) ) { return $html; }
    $make = static function ( $tag, $class, $text = '' ) use ( $document ) {
        $node = $document->createElement( $tag );
        $node->setAttribute( 'class', $class );
        if ( '' !== $text ) { $node->appendChild( $document->createTextNode( $text ) ); }
        return $node;
    };
    $card->setAttribute( 'class', $card->getAttribute( 'class' ) . ' mk-state-card' );
    $card->setAttribute( 'data-mk-product', $product->get_id() );
    $card->setAttribute( 'data-mitkin-server-card', '1' );
    $media->setAttribute( 'class', $media->getAttribute( 'class' ) . ' mk-state-media' );
    $tray = $make( 'div', 'mk-card-overlay' );
    $tray->setAttribute( 'role', 'group' );
    $tray->setAttribute( 'aria-label', 'Выбор параметров и добавление в корзину' );
    $close = $make( 'button', 'mk-overlay-close', '×' );
    $close->setAttribute( 'type', 'button' );
    $close->setAttribute( 'aria-label', 'Закрыть выбор размера' );
    $tray->appendChild( $close );
    $has_size = $xpath->query( './/select[contains(@name,"size")]', $card )->length > 0;
    $tray->appendChild( $make( 'p', 'mk-card-prompt', $has_size ? 'Выберите размер' : ( $form ? 'Выберите параметры' : 'Добавить в корзину' ) ) );
    if ( $form ) { $tray->appendChild( $form ); }
    if ( $cart ) {
        $inside = false;
        for ( $ancestor = $cart->parentNode; $ancestor; $ancestor = $ancestor->parentNode ) {
            if ( $ancestor === $tray ) { $inside = true; break; }
        }
        if ( ! $inside ) { $tray->appendChild( $cart ); }
    }
    $media->appendChild( $tray );
    $status = $make( 'div', 'mk-card-added' );
    $status->setAttribute( 'role', 'status' );
    $status->setAttribute( 'aria-live', 'polite' );
    $media->appendChild( $status );
    $row = $make( 'div', 'mk-card-price-row' );
    $price->parentNode->insertBefore( $row, $price );
    $row->appendChild( $price );
    $open = $make( 'button', 'mk-card-open' );
    $open->setAttribute( 'type', 'button' );
    $open->setAttribute( 'aria-expanded', 'false' );
    $open->setAttribute( 'aria-label', $form ? 'Выбрать размер' : 'В корзину' );
    $open->setAttribute( 'title', $open->getAttribute( 'aria-label' ) );
    $fragment = $document->createDocumentFragment();
    $fragment->appendXML( '<svg class="mk-bag-icon" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 9h18l1 16H4L5 9Z"/><path d="M10 11V7a4 4 0 0 1 8 0v4"/></svg>' );
    $open->appendChild( $fragment );
    $row->appendChild( $open );
    $count = count( array_unique( array_filter( array_merge( array( $product->get_image_id() ), $product->get_gallery_image_ids() ) ) ) );
    $card->setAttribute( 'data-mk-gallery-count', $count );
    $card->setAttribute( 'data-mk-gallery-index', '0' );
    if ( $count > 1 ) {
        $dots = $make( 'div', 'mk-gallery-pagination' );
        $dots->setAttribute( 'aria-hidden', 'true' );
        for ( $i = 0; $i < $count; ++$i ) { $dots->appendChild( $make( 'span', 'mk-gallery-dot' . ( 0 === $i ? ' mk-gallery-dot-active' : '' ) ) ); }
        $media->appendChild( $dots );
    }
    $root = $document->getElementById( 'mitkin-card-root' );
    $result = '';
    foreach ( $root->childNodes as $node ) { $result .= $document->saveHTML( $node ); }
    return $result;
}

add_action( 'wp_head', function () {
    if ( ! function_exists( 'is_shop' ) || ( ! is_shop() && ! is_product_taxonomy() ) ) { return; }
    foreach ( array( 'brand-refresh.css', 'card-first-paint.css' ) as $file ) {
        $path = get_stylesheet_directory() . '/assets/css/' . $file;
        if ( is_readable( $path ) ) { echo '<style data-mitkin-card-critical="' . esc_attr( $file ) . '">' . file_get_contents( $path ) . '</style>'; } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
    }
    $script = get_stylesheet_directory() . '/assets/js/card-first-paint.js';
    if ( is_readable( $script ) ) { echo '<script id="mitkin-server-card-controls">' . file_get_contents( $script ) . '</script>'; } // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
}, 99 );
