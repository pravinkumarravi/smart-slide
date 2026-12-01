<?php
/**
 * Fired when Smart Slide is uninstalled.
 *
 * @package smart-slide
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

global $wpdb;

$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}smart_slide_slides" );
$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}smart_slide_sliders" );
$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}smart_slide_navigations" );

delete_option( 'smart_slide_globals' );
delete_option( 'smart_slide_db_version' );

