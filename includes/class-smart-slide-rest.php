<?php
/**
 * REST API controller for Smart Slide (smart-slide/v1).
 *
 * @package smart-slide
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers and handles REST API routes for Smart Slide.
 */
class Smart_Slide_REST {

	const NAMESPACE = 'smart-slide/v1';

	/**
	 * Singleton instance.
	 *
	 * @var Smart_Slide_REST|null
	 */
	private static $instance = null;

	/**
	 * Returns singleton instance.
	 *
	 * @return Smart_Slide_REST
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
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Checks admin capability.
	 *
	 * @return bool
	 */
	public function can_manage() {
		return current_user_can( 'manage_options' );
	}

	/**
	 * Registers REST endpoints.
	 */
	public function register_routes() {
		register_rest_route(
			self::NAMESPACE,
			'/sliders',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_sliders' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_slider' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/sliders/(?P<id>\d+)',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_slider' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update_slider' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete_slider' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/sliders/(?P<id>\d+)/duplicate',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'duplicate_slider' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/sliders/import',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'import_slider' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/globals',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_globals' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'save_globals' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);
	}

	/**
	 * Lists all sliders.
	 */
	public function get_sliders() {
		return rest_ensure_response( Smart_Slide_DB::get_sliders() );
	}

	/**
	 * Gets a single slider and its slides.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function get_slider( WP_REST_Request $request ) {
		$id     = (int) $request['id'];
		$slider = Smart_Slide_DB::get_slider( $id );
		if ( ! $slider ) {
			return new WP_Error( 'not_found', __( 'Slider not found.', 'smart-slide' ), array( 'status' => 404 ) );
		}

		return rest_ensure_response(
			array(
				'slider' => $slider,
				'slides' => Smart_Slide_DB::get_slides( $id ),
			)
		);
	}

	/**
	 * Creates a blank or template-based slider.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function create_slider( WP_REST_Request $request ) {
		$body   = $request->get_json_params() ?: array();
		$title  = ! empty( $body['title'] ) ? sanitize_text_field( $body['title'] ) : __( 'New Smart Slider', 'smart-slide' );
		$params = ! empty( $body['params'] ) && is_array( $body['params'] ) ? $body['params'] : array();
		$slides = ! empty( $body['slides'] ) && is_array( $body['slides'] ) ? $body['slides'] : array();

		$id = Smart_Slide_DB::insert_slider( $title, $title, $params );
		if ( ! $id ) {
			return new WP_Error( 'create_failed', __( 'Could not create slider.', 'smart-slide' ), array( 'status' => 500 ) );
		}

		if ( empty( $slides ) ) {
			Smart_Slide_DB::insert_slide( $id, 1 );
		} else {
			foreach ( $slides as $idx => $s ) {
				Smart_Slide_DB::insert_slide(
					$id,
					$idx + 1,
					isset( $s['params'] ) && is_array( $s['params'] ) ? $s['params'] : array(),
					isset( $s['layers'] ) && is_array( $s['layers'] ) ? $s['layers'] : array()
				);
			}
		}

		return rest_ensure_response(
			array(
				'id'      => $id,
				'sliders' => Smart_Slide_DB::get_sliders(),
			)
		);
	}

	/**
	 * Updates a slider and its slides.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function update_slider( WP_REST_Request $request ) {
		$id   = (int) $request['id'];
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'invalid_payload', __( 'Invalid JSON payload.', 'smart-slide' ), array( 'status' => 400 ) );
		}

		$title  = isset( $body['title'] ) ? sanitize_text_field( $body['title'] ) : 'Module';
		$alias  = isset( $body['alias'] ) ? sanitize_title( $body['alias'] ) : 'module-' . $id;
		$params = isset( $body['params'] ) && is_array( $body['params'] ) ? $body['params'] : Smart_Slide_DB::default_slider_params();

		Smart_Slide_DB::update_slider( $id, $title, $alias, $params );

		$incoming_slides = isset( $body['slides'] ) && is_array( $body['slides'] ) ? $body['slides'] : array();
		$existing_slides = Smart_Slide_DB::get_slides( $id );
		$keep_ids        = array();

		foreach ( $incoming_slides as $index => $slide ) {
			$slide_id = isset( $slide['id'] ) ? absint( $slide['id'] ) : 0;
			$sp       = isset( $slide['params'] ) && is_array( $slide['params'] ) ? $slide['params'] : Smart_Slide_DB::default_slide_params();
			$layers   = isset( $slide['layers'] ) && is_array( $slide['layers'] ) ? $slide['layers'] : array();

			if ( $slide_id > 0 ) {
				Smart_Slide_DB::update_slide( $slide_id, $index + 1, $sp, $layers );
				$keep_ids[] = $slide_id;
			} else {
				$keep_ids[] = Smart_Slide_DB::insert_slide( $id, $index + 1, $sp, $layers );
			}
		}

		foreach ( $existing_slides as $ex ) {
			if ( ! in_array( (int) $ex['id'], $keep_ids, true ) ) {
				Smart_Slide_DB::delete_slide( (int) $ex['id'] );
			}
		}

		Smart_Slide_DB::flush_slider_cache( $id, $alias );

		return rest_ensure_response(
			array(
				'slider' => Smart_Slide_DB::get_slider( $id ),
				'slides' => Smart_Slide_DB::get_slides( $id ),
			)
		);
	}

	/**
	 * Deletes a slider.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function delete_slider( WP_REST_Request $request ) {
		Smart_Slide_DB::delete_slider( (int) $request['id'] );
		return rest_ensure_response( Smart_Slide_DB::get_sliders() );
	}

	/**
	 * Duplicates a slider.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function duplicate_slider( WP_REST_Request $request ) {
		$id     = (int) $request['id'];
		$orig   = Smart_Slide_DB::get_slider( $id );
		$slides = Smart_Slide_DB::get_slides( $id );

		if ( ! $orig ) {
			return new WP_Error( 'not_found', __( 'Module not found.', 'smart-slide' ), array( 'status' => 404 ) );
		}

		$new_id = Smart_Slide_DB::insert_slider( $orig['title'] . ' (Copy)', $orig['alias'] . '-copy', $orig['params'] );
		foreach ( $slides as $s ) {
			Smart_Slide_DB::insert_slide( $new_id, (int) $s['slide_order'], $s['params'], $s['layers'] );
		}

		return rest_ensure_response( Smart_Slide_DB::get_sliders() );
	}

	/**
	 * Imports a slider from JSON.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function import_slider( WP_REST_Request $request ) {
		$data = $request->get_json_params();
		if ( ! is_array( $data ) || empty( $data['title'] ) ) {
			return new WP_Error( 'invalid_import', __( 'Invalid JSON export file.', 'smart-slide' ), array( 'status' => 400 ) );
		}

		$new_id = Smart_Slide_DB::insert_slider(
			sanitize_text_field( $data['title'] ),
			isset( $data['alias'] ) ? sanitize_title( $data['alias'] ) : 'imported',
			isset( $data['params'] ) && is_array( $data['params'] ) ? $data['params'] : array()
		);

		if ( ! empty( $data['slides'] ) && is_array( $data['slides'] ) ) {
			foreach ( $data['slides'] as $idx => $s ) {
				Smart_Slide_DB::insert_slide(
					$new_id,
					$idx + 1,
					isset( $s['params'] ) && is_array( $s['params'] ) ? $s['params'] : array(),
					isset( $s['layers'] ) && is_array( $s['layers'] ) ? $s['layers'] : array()
				);
			}
		}

		return rest_ensure_response( Smart_Slide_DB::get_sliders() );
	}

	/**
	 * Returns global settings.
	 */
	public function get_globals() {
		$defaults = array(
			'gridDesktop'  => 1240,
			'gridNotebook' => 1024,
			'gridTablet'   => 778,
			'gridMobile'   => 480,
			'lazyLoad'     => true,
			'customCss'    => '',
		);
		$saved    = get_option( 'smart_slide_globals', array() );
		return rest_ensure_response( wp_parse_args( is_array( $saved ) ? $saved : array(), $defaults ) );
	}

	/**
	 * Saves global settings and flushes cache.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function save_globals( WP_REST_Request $request ) {
		$data  = $request->get_json_params() ?: array();
		$clean = array(
			'gridDesktop'  => isset( $data['gridDesktop'] ) ? absint( $data['gridDesktop'] ) : 1240,
			'gridNotebook' => isset( $data['gridNotebook'] ) ? absint( $data['gridNotebook'] ) : 1024,
			'gridTablet'   => isset( $data['gridTablet'] ) ? absint( $data['gridTablet'] ) : 778,
			'gridMobile'   => isset( $data['gridMobile'] ) ? absint( $data['gridMobile'] ) : 480,
			'lazyLoad'     => ! empty( $data['lazyLoad'] ),
			'customCss'    => isset( $data['customCss'] ) ? wp_strip_all_tags( (string) $data['customCss'] ) : '',
		);
		update_option( 'smart_slide_globals', $clean );
		Smart_Slide_DB::flush_all_cache();
		return rest_ensure_response( $clean );
	}
}
