<?php
/** Run with wp eval-file in a disposable WordPress install. */
$journal_callbacks = array();
foreach ( $GLOBALS['wp_filter']['wp_head']->callbacks[99] ?? array() as $callback ) {
    if ( $callback['function'] instanceof Closure ) {
        $reflection = new ReflectionFunction( $callback['function'] );
        if ( str_ends_with( $reflection->getFileName(), '/inc/blog-native.php' ) ) {
            $journal_callbacks[] = $callback['function'];
        }
    }
}
if ( 1 !== count( $journal_callbacks ) ) { throw new RuntimeException( 'Missing critical journal stylesheet hook.' ); }
$original_query = $GLOBALS['wp_query'];
try {
    foreach ( array( 'is_home', 'is_single', 'is_category', 'is_tag', 'is_page' ) as $view ) {
        $query = new WP_Query();
        $query->$view = true;
        if ( 'is_single' === $view ) {
            $query->queried_object = (object) array( 'post_type' => 'post' );
            $query->is_singular = true;
        }
        $GLOBALS['wp_query'] = $query;
        ob_start();
        $journal_callbacks[0]();
        $html = ob_get_clean();
        if ( 'is_page' === $view ) {
            if ( '' !== $html ) { throw new RuntimeException( 'Journal CSS leaked onto a site page.' ); }
        } elseif ( ! str_contains( $html, '<style id="mitkin-journal-critical-css">' ) || ! str_contains( $html, '.wd-content-area' ) || str_contains( $html, '<link' ) ) {
            throw new RuntimeException( 'Journal CSS must be inline in the head on ' . $view );
        }
    }
} finally { $GLOBALS['wp_query'] = $original_query; }
echo "PASS journal critical CSS is emitted in wp_head on archive/posts/categories/tags, with no delayed stylesheet request or unrelated page changes.\n";
