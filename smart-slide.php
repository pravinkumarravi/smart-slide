<?php
/**
 * Plugin Name:       Smart Slide
 * Plugin URI:        https://wordpress.org/plugins/
 * Description:       High-performance visual responsive slider and hero module builder powered by WordPress React, REST API, and an async Velocity-style frontend engine.
 * Version:           2.0.0
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Author:            Smart Slide
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       smart-slide
 * Domain Path:       /languages
 *
 * @package smart-slide
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SMART_SLIDE_VERSION', '2.0.0' );
define( 'SMART_SLIDE_FILE', __FILE__ );
define( 'SMART_SLIDE_PATH', plugin_dir_path( __FILE__ ) );
define( 'SMART_SLIDE_URL', plugin_dir_url( __FILE__ ) );

require_once SMART_SLIDE_PATH . 'includes/class-smart-slide-db.php';
require_once SMART_SLIDE_PATH . 'includes/class-smart-slide-rest.php';
require_once SMART_SLIDE_PATH . 'includes/class-smart-slide-frontend.php';

if ( is_admin() ) {
	require_once SMART_SLIDE_PATH . 'includes/class-smart-slide-admin.php';
}

/**
 * Plugin activation hook.
 */
function smart_slide_activate() {
	Smart_Slide_DB::create_tables();
	Smart_Slide_DB::seed_default_slider();
}
register_activation_hook( __FILE__, 'smart_slide_activate' );

/**
 * Plugin deactivation hook.
 */
function smart_slide_deactivate() {
	Smart_Slide_DB::flush_all_cache();
}
register_deactivation_hook( __FILE__, 'smart_slide_deactivate' );

/**
 * Initializes plugin components.
 */
function smart_slide_init() {
	load_plugin_textdomain( 'smart-slide', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	Smart_Slide_REST::instance();
	Smart_Slide_Frontend::instance();

	if ( is_admin() ) {
		Smart_Slide_Admin::instance();
	}

	register_block_type(
		SMART_SLIDE_PATH . 'src/block',
		array(
			'render_callback' => array( Smart_Slide_Frontend::instance(), 'render_block' ),
		)
	);
}
add_action( 'plugins_loaded', 'smart_slide_init' );
