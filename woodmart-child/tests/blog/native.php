<?php
/** Run with wp eval-file; MITKIN_BLOG_BLOCK_FIXTURE points to prepared migration payloads. */
if ( post_type_supports( 'post', 'elementor' ) ) { throw new RuntimeException( 'Posts must not support Elementor.' ); }
if ( ! apply_filters( 'use_block_editor_for_post_type', false, 'post' ) ) { throw new RuntimeException( 'Gutenberg was not enabled for posts.' ); }
if ( apply_filters( 'use_block_editor_for_post_type', false, 'page' ) ) { throw new RuntimeException( 'Page editor preference was changed.' ); }
$fixture = getenv( 'MITKIN_BLOG_BLOCK_FIXTURE' );
if ( ! $fixture || ! is_readable( $fixture ) ) { throw new RuntimeException( 'Missing block migration fixture.' ); }
$posts = json_decode( file_get_contents( $fixture ), true );
foreach ( $posts as $post ) {
    $blocks = array_values( array_filter( parse_blocks( $post['content'] ), static function ( $block ) { return ! empty( $block['blockName'] ); } ) );
    $names = array_column( $blocks, 'blockName' );
    if ( 6 !== count( array_keys( $names, 'core/paragraph', true ) ) || 4 !== count( array_keys( $names, 'core/heading', true ) ) || 2 !== count( array_keys( $names, 'core/gallery', true ) ) ) { throw new RuntimeException( 'Article is not made of native blocks.' ); }
    $images = 0;
    foreach ( $blocks as $block ) { if ( 'core/gallery' === $block['blockName'] ) { $images += count( $block['innerBlocks'] ); } }
    if ( 5 !== $images ) { throw new RuntimeException( 'Original gallery images were lost.' ); }
    if ( parse_blocks( serialize_blocks( $blocks ) ) !== $blocks ) { throw new RuntimeException( 'Block round trip failed.' ); }
}
echo "PASS posts use Gutenberg, page editor remains untouched, six articles have native paragraphs/headings/galleries and retain all five inline images.\n";
