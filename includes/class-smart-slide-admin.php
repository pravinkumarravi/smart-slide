<?php
/**
 * Admin controller for Smart Slide (WordPress React + REST API).
 *
 * @package smart-slide
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers admin menus, enqueues React studio assets, and mounts the UI root.
 */
class Smart_Slide_Admin {

	/**
	 * Singleton instance.
	 *
	 * @var Smart_Slide_Admin|null
	 */
	private static $instance = null;

	/**
	 * Registered screen hooks.
	 *
	 * @var string[]
	 */
	private $screens = array();

	/**
	 * Returns singleton instance.
	 *
	 * @return Smart_Slide_Admin
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		add_action( 'admin_menu', array( $this, 'add_admin_pages' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
	}

	/**
	 * Registers exact Slider Revolution-style admin menus.
	 */
	public function add_admin_pages() {
		$cap = 'manage_options';

		$this->screens[] = add_menu_page(
			__( 'Smart Slide', 'smart-slide' ),
			__( 'Smart Slide', 'smart-slide' ),
			$cap,
			'smart-slide',
			array( $this, 'render_root' ),
			'dashicons-update',
			26
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Smart Slide - Overview', 'smart-slide' ),
			__( 'Overview', 'smart-slide' ),
			$cap,
			'smart-slide',
			array( $this, 'render_root' )
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Getting Started', 'smart-slide' ),
			__( 'Getting Started', 'smart-slide' ),
			$cap,
			'smart-slide-documentation',
			array( $this, 'render_root' )
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Help Center', 'smart-slide' ),
			__( 'Help Center', 'smart-slide' ),
			$cap,
			'smart-slide-help-center',
			array( $this, 'render_root' )
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Templates', 'smart-slide' ),
			__( 'Templates', 'smart-slide' ),
			$cap,
			'smart-slide-templates',
			array( $this, 'render_root' )
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Global Settings', 'smart-slide' ),
			__( 'Global Settings', 'smart-slide' ),
			$cap,
			'smart-slide-globals',
			array( $this, 'render_root' )
		);

		$this->screens[] = add_submenu_page(
			'smart-slide',
			__( 'Premium Support', 'smart-slide' ),
			__( 'Premium Support', 'smart-slide' ),
			$cap,
			'smart-slide-support',
			array( $this, 'render_root' )
		);
	}

	/**
	 * Enqueues React studio bundle, WordPress CodeMirror, Media Library, and fonts.
	 *
	 * @param string $hook Current admin screen hook.
	 */
	public function enqueue_assets( $hook ) {
		if ( ! in_array( $hook, $this->screens, true ) ) {
			return;
		}

		wp_enqueue_media();
		wp_enqueue_code_editor( array( 'type' => 'text/css' ) );

		wp_enqueue_style(
			'smart-slide-roboto',
			'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700;900&display=swap',
			array(),
			SMART_SLIDE_VERSION
		);

		wp_enqueue_style(
			'smart-slide-material-icons',
			'https://fonts.googleapis.com/icon?family=Material+Icons',
			array(),
			SMART_SLIDE_VERSION
		);

		$asset_file = SMART_SLIDE_PATH . 'build/admin.asset.php';
		$asset      = file_exists( $asset_file )
			? require $asset_file
			: array(
				'dependencies' => array( 'wp-element', 'wp-api-fetch', 'wp-i18n' ),
				'version'      => SMART_SLIDE_VERSION,
			);

		if ( file_exists( SMART_SLIDE_PATH . 'build/admin.css' ) ) {
			wp_enqueue_style(
				'smart-slide-admin',
				SMART_SLIDE_URL . 'build/admin.css',
				array( 'smart-slide-roboto', 'smart-slide-material-icons' ),
				$asset['version']
			);
		}

		wp_enqueue_script(
			'smart-slide-admin',
			SMART_SLIDE_URL . 'build/admin.js',
			$asset['dependencies'],
			$asset['version'],
			true
		);

		$current_user = wp_get_current_user();
		$view         = isset( $_GET['view'] ) ? sanitize_key( wp_unslash( $_GET['view'] ) ) : 'overview';
		$id           = isset( $_GET['id'] ) ? absint( $_GET['id'] ) : 0;
		$page         = isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : 'smart-slide';

		wp_localize_script(
			'smart-slide-admin',
			'SmartSlideBootstrap',
			array(
				'version'     => SMART_SLIDE_VERSION,
				'adminUrl'    => admin_url( 'admin.php?page=smart-slide' ),
				'restRoot'    => 'smart-slide/v1',
				'userName'    => $current_user->display_name,
				'hour'        => (int) current_time( 'G' ),
				'view'        => $view,
				'page'        => $page,
				'sliderId'    => $id,
				'phpVersion'  => PHP_VERSION,
				'memoryLimit' => (string) ini_get( 'memory_limit' ),
				'uploadMax'   => (string) ini_get( 'upload_max_filesize' ),
				'googleFonts' => array(
					'Roboto',
					'Inter',
					'Open Sans',
					'Lato',
					'Montserrat',
					'Poppins',
					'Playfair Display',
					'Merriweather',
					'Oswald',
					'Raleway',
				),
				'templates'   => $this->get_built_in_templates(),
			)
		);
	}

	/**
	 * Renders the React application mount point.
	 */
	public function render_root() {
		echo '<div id="smart-slide-root" class="_TPRB_"></div>';
	}

	/**
	 * Returns built-in starter templates.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public function get_built_in_templates() {
		return array(
			array(
				'id'       => 'academic-hero',
				'title'    => __( 'Academic Hero Showcase', 'smart-slide' ),
				'category' => __( 'Hero', 'smart-slide' ),
				'bg'       => 'linear-gradient(135deg, #1e3a8a 0%, #0f766e 100%)',
				'headline' => __( 'Inspiring Curious Minds', 'smart-slide' ),
				'subtext'  => __( 'Admissions open for the upcoming academic year.', 'smart-slide' ),
				'cta'      => __( 'Apply Now', 'smart-slide' ),
			),
			array(
				'id'       => 'dark-studio',
				'title'    => __( 'Dark Studio Feature', 'smart-slide' ),
				'category' => __( 'Creative', 'smart-slide' ),
				'bg'       => 'linear-gradient(135deg, #111827 0%, #5e35b1 100%)',
				'headline' => __( 'Next-Gen Visual Builder', 'smart-slide' ),
				'subtext'  => __( 'Crafted with responsive layers and 60fps transitions.', 'smart-slide' ),
				'cta'      => __( 'Explore Demo', 'smart-slide' ),
			),
			array(
				'id'       => 'webgl-showcase',
				'title'    => __( '3D WebGL Cube Showcase', 'smart-slide' ),
				'category' => __( '3D / WebGL', 'smart-slide' ),
				'bg'       => 'linear-gradient(135deg, #0f172a 0%, #006dd2 100%)',
				'headline' => __( '3D Perspective Transitions', 'smart-slide' ),
				'subtext'  => __( 'On-demand WebGL effects with zero idle overhead.', 'smart-slide' ),
				'cta'      => __( 'See in Action', 'smart-slide' ),
				'transition' => 'cube',
			),
		);
	}
}
