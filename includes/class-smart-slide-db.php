<?php
/**
 * Database layer & transient output caching for Smart Slide.
 *
 * @package smart-slide
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Handles custom database tables, CRUD operations, and transient caching.
 */
class Smart_Slide_DB {

	/**
	 * Returns table names.
	 *
	 * @return array<string, string>
	 */
	public static function tables() {
		global $wpdb;
		return array(
			'sliders'     => $wpdb->prefix . 'smart_slide_sliders',
			'slides'      => $wpdb->prefix . 'smart_slide_slides',
			'navigations' => $wpdb->prefix . 'smart_slide_navigations',
		);
	}

	/**
	 * Creates plugin tables on activation.
	 */
	public static function create_tables() {
		global $wpdb;

		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset_collate = $wpdb->get_charset_collate();
		$tables          = self::tables();

		$sql_sliders = "CREATE TABLE {$tables['sliders']} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			title varchar(255) NOT NULL DEFAULT '',
			alias varchar(255) NOT NULL DEFAULT '',
			params longtext NOT NULL,
			settings longtext NOT NULL,
			type varchar(64) NOT NULL DEFAULT 'standard',
			created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			KEY alias (alias(191))
		) $charset_collate;";

		$sql_slides = "CREATE TABLE {$tables['slides']} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			slider_id bigint(20) unsigned NOT NULL,
			slide_order int(11) NOT NULL DEFAULT 0,
			params longtext NOT NULL,
			layers longtext NOT NULL,
			settings longtext NOT NULL,
			PRIMARY KEY  (id),
			KEY slider_id (slider_id)
		) $charset_collate;";

		$sql_navs = "CREATE TABLE {$tables['navigations']} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			name varchar(255) NOT NULL DEFAULT '',
			handle varchar(255) NOT NULL DEFAULT '',
			css longtext NOT NULL,
			markup longtext NOT NULL,
			settings longtext NOT NULL,
			PRIMARY KEY  (id)
		) $charset_collate;";

		dbDelta( $sql_sliders );
		dbDelta( $sql_slides );
		dbDelta( $sql_navs );

		update_option( 'smart_slide_db_version', SMART_SLIDE_VERSION );
	}

	/**
	 * Returns default slider parameters.
	 *
	 * @return array<string, mixed>
	 */
	public static function default_slider_params() {
		return array(
			'layoutType'   => 'fullwidth',
			'autoplay'     => true,
			'delay'        => 6000,
			'transition'   => 'fade',
			'speed'        => 600,
			'pauseOnHover' => true,
			'sizes'        => array(
				'd' => array( 'width' => 1240, 'height' => 600 ),
				'n' => array( 'width' => 1024, 'height' => 540 ),
				't' => array( 'width' => 778, 'height' => 500 ),
				'm' => array( 'width' => 480, 'height' => 440 ),
			),
			'nav'          => array(
				'arrows'   => true,
				'bullets'  => true,
				'progress' => true,
				'touch'    => true,
				'keyboard' => true,
			),
		);
	}

	/**
	 * Returns default slide parameters.
	 *
	 * @return array<string, mixed>
	 */
	public static function default_slide_params() {
		return array(
			'title'      => 'Slide 1',
			'bgType'     => 'transparent',
			'bgColor'    => 'transparent',
			'bgGradient' => 'linear-gradient(135deg, #1e3a8a 0%, #0f766e 100%)',
			'bgImage'    => '',
			'transition' => 'inherit',
			'duration'   => 6000,
		);
	}

	/**
	 * Seeds a starter slider if empty.
	 */
	public static function seed_default_slider() {
		if ( ! empty( self::get_sliders() ) ) {
			return;
		}

		$slider_id = self::insert_slider(
			__( 'Welcome Hero Slider', 'smart-slide' ),
			'welcome-hero',
			self::default_slider_params()
		);

		if ( $slider_id ) {
			$layers = array(
				array(
					'id'         => 'layer-1',
					'type'       => 'text',
					'alias'      => 'Hero Headline',
					'text'       => __( 'Build Stunning Visual Stories', 'smart-slide' ),
					'fontFamily' => 'Roboto',
					'splitText'  => 'words',
					'x'          => 80,
					'y'          => 155,
					'fontSize'   => 54,
					'fontWeight' => '700',
					'color'      => '#ffffff',
					'bgColor'    => 'transparent',
					'padding'    => '0px',
					'radius'     => 0,
					'url'        => '',
					'delay'      => 150,
					'duration'   => 700,
					'visibility' => array( 'd' => true, 'n' => true, 't' => true, 'm' => true ),
				),
				array(
					'id'         => 'layer-2',
					'type'       => 'text',
					'alias'      => 'Subtitle',
					'text'       => __( 'Responsive layers, 60fps animations, and zero-lag editing.', 'smart-slide' ),
					'fontFamily' => 'Roboto',
					'splitText'  => 'none',
					'x'          => 80,
					'y'          => 240,
					'fontSize'   => 20,
					'fontWeight' => '400',
					'color'      => '#e2e8f0',
					'bgColor'    => 'transparent',
					'padding'    => '0px',
					'radius'     => 0,
					'url'        => '',
					'delay'      => 350,
					'duration'   => 700,
					'visibility' => array( 'd' => true, 'n' => true, 't' => true, 'm' => true ),
				),
				array(
					'id'         => 'layer-3',
					'type'       => 'button',
					'alias'      => 'Primary CTA',
					'text'       => __( 'Get Started', 'smart-slide' ),
					'fontFamily' => 'Roboto',
					'splitText'  => 'none',
					'x'          => 80,
					'y'          => 310,
					'fontSize'   => 16,
					'fontWeight' => '600',
					'color'      => '#ffffff',
					'bgColor'    => '#006dd2',
					'padding'    => '14px 28px',
					'radius'     => 6,
					'url'        => '#get-started',
					'delay'      => 550,
					'duration'   => 600,
					'visibility' => array( 'd' => true, 'n' => true, 't' => true, 'm' => true ),
				),
			);

			$sp           = self::default_slide_params();
			$sp['bgType'] = 'gradient';
			self::insert_slide( $slider_id, 1, $sp, $layers );
		}
	}

	/**
	 * Fetches all sliders.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_sliders() {
		global $wpdb;
		$tables = self::tables();

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results( "SELECT * FROM {$tables['sliders']} ORDER BY id DESC", ARRAY_A );
		if ( ! is_array( $rows ) ) {
			return array();
		}

		foreach ( $rows as &$row ) {
			$row['id']          = (int) $row['id'];
			$row['params']      = wp_parse_args( json_decode( $row['params'], true ) ?: array(), self::default_slider_params() );
			$row['settings']    = json_decode( $row['settings'], true ) ?: array();
			$row['slide_count'] = self::count_slides( $row['id'] );
		}

		return $rows;
	}

	/**
	 * Fetches a single slider by ID or alias.
	 *
	 * @param int|string $id_or_alias Slider ID or alias.
	 * @return array<string, mixed>|null
	 */
	public static function get_slider( $id_or_alias ) {
		global $wpdb;
		$tables = self::tables();

		if ( is_numeric( $id_or_alias ) ) {
			$row = $wpdb->get_row(
				$wpdb->prepare( "SELECT * FROM {$tables['sliders']} WHERE id = %d", (int) $id_or_alias ),
				ARRAY_A
			);
		} else {
			$row = $wpdb->get_row(
				$wpdb->prepare( "SELECT * FROM {$tables['sliders']} WHERE alias = %s", sanitize_title( (string) $id_or_alias ) ),
				ARRAY_A
			);
		}

		if ( ! $row ) {
			return null;
		}

		$row['id']       = (int) $row['id'];
		$row['params']   = wp_parse_args( json_decode( $row['params'], true ) ?: array(), self::default_slider_params() );
		$row['settings'] = json_decode( $row['settings'], true ) ?: array();
		return $row;
	}

	/**
	 * Inserts a new slider.
	 *
	 * @param string               $title  Slider title.
	 * @param string               $alias  Slider alias.
	 * @param array<string, mixed> $params Slider parameters.
	 * @return int
	 */
	public static function insert_slider( $title, $alias, $params = array() ) {
		global $wpdb;
		$tables = self::tables();
		$alias  = self::unique_alias( $alias ?: $title );
		$now    = current_time( 'mysql' );

		$wpdb->insert(
			$tables['sliders'],
			array(
				'title'      => sanitize_text_field( $title ),
				'alias'      => $alias,
				'params'     => wp_json_encode( wp_parse_args( $params, self::default_slider_params() ) ),
				'settings'   => wp_json_encode( array() ),
				'type'       => 'standard',
				'created_at' => $now,
				'updated_at' => $now,
			),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
		);

		return (int) $wpdb->insert_id;
	}

	/**
	 * Updates a slider and invalidates its transient cache.
	 *
	 * @param int                  $id     Slider ID.
	 * @param string               $title  Title.
	 * @param string               $alias  Alias.
	 * @param array<string, mixed> $params Parameters.
	 * @return bool
	 */
	public static function update_slider( $id, $title, $alias, $params ) {
		global $wpdb;
		$tables = self::tables();
		$old    = self::get_slider( $id );

		$updated = false !== $wpdb->update(
			$tables['sliders'],
			array(
				'title'      => sanitize_text_field( $title ),
				'alias'      => sanitize_title( $alias ),
				'params'     => wp_json_encode( $params ),
				'updated_at' => current_time( 'mysql' ),
			),
			array( 'id' => (int) $id ),
			array( '%s', '%s', '%s', '%s' ),
			array( '%d' )
		);

		self::flush_slider_cache( (int) $id, $old ? $old['alias'] : '' );
		self::flush_slider_cache( (int) $id, sanitize_title( $alias ) );

		return $updated;
	}

	/**
	 * Deletes a slider and its slides.
	 *
	 * @param int $id Slider ID.
	 */
	public static function delete_slider( $id ) {
		global $wpdb;
		$tables = self::tables();
		$old    = self::get_slider( $id );

		$wpdb->delete( $tables['slides'], array( 'slider_id' => (int) $id ), array( '%d' ) );
		$wpdb->delete( $tables['sliders'], array( 'id' => (int) $id ), array( '%d' ) );

		self::flush_slider_cache( (int) $id, $old ? $old['alias'] : '' );
	}

	/**
	 * Fetches slides for a slider.
	 *
	 * @param int $slider_id Slider ID.
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_slides( $slider_id ) {
		global $wpdb;
		$tables = self::tables();

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT * FROM {$tables['slides']} WHERE slider_id = %d ORDER BY slide_order ASC, id ASC",
				(int) $slider_id
			),
			ARRAY_A
		);

		if ( ! is_array( $rows ) ) {
			return array();
		}

		foreach ( $rows as &$row ) {
			$row['id']          = (int) $row['id'];
			$row['slider_id']   = (int) $row['slider_id'];
			$row['slide_order'] = (int) $row['slide_order'];
			$row['params']      = wp_parse_args( json_decode( $row['params'], true ) ?: array(), self::default_slide_params() );
			$row['layers']      = json_decode( $row['layers'], true ) ?: array();
			$row['settings']    = json_decode( $row['settings'], true ) ?: array();
		}

		return $rows;
	}

	/**
	 * Counts slides for a slider.
	 *
	 * @param int $slider_id Slider ID.
	 * @return int
	 */
	public static function count_slides( $slider_id ) {
		global $wpdb;
		$tables = self::tables();

		return (int) $wpdb->get_var(
			$wpdb->prepare( "SELECT COUNT(*) FROM {$tables['slides']} WHERE slider_id = %d", (int) $slider_id )
		);
	}

	/**
	 * Inserts a slide.
	 *
	 * @param int                  $slider_id Slider ID.
	 * @param int                  $order     Slide order.
	 * @param array<string, mixed> $params    Slide params.
	 * @param array<int, mixed>    $layers    Slide layers.
	 * @return int
	 */
	public static function insert_slide( $slider_id, $order, $params = array(), $layers = array() ) {
		global $wpdb;
		$tables = self::tables();

		$wpdb->insert(
			$tables['slides'],
			array(
				'slider_id'   => (int) $slider_id,
				'slide_order' => (int) $order,
				'params'      => wp_json_encode( wp_parse_args( $params, self::default_slide_params() ) ),
				'layers'      => wp_json_encode( $layers ),
				'settings'    => wp_json_encode( array() ),
			),
			array( '%d', '%d', '%s', '%s', '%s' )
		);

		self::flush_slider_cache( (int) $slider_id );
		return (int) $wpdb->insert_id;
	}

	/**
	 * Updates a slide.
	 *
	 * @param int                  $slide_id Slide ID.
	 * @param int                  $order    Slide order.
	 * @param array<string, mixed> $params   Slide params.
	 * @param array<int, mixed>    $layers   Slide layers.
	 */
	public static function update_slide( $slide_id, $order, $params, $layers ) {
		global $wpdb;
		$tables = self::tables();

		$wpdb->update(
			$tables['slides'],
			array(
				'slide_order' => (int) $order,
				'params'      => wp_json_encode( $params ),
				'layers'      => wp_json_encode( $layers ),
			),
			array( 'id' => (int) $slide_id ),
			array( '%d', '%s', '%s' ),
			array( '%d' )
		);
	}

	/**
	 * Deletes a slide.
	 *
	 * @param int $slide_id Slide ID.
	 */
	public static function delete_slide( $slide_id ) {
		global $wpdb;
		$tables = self::tables();

		$wpdb->delete( $tables['slides'], array( 'id' => (int) $slide_id ), array( '%d' ) );
	}

	/**
	 * Ensures unique slider alias.
	 *
	 * @param string $base Base string.
	 * @return string
	 */
	public static function unique_alias( $base ) {
		global $wpdb;
		$tables = self::tables();
		$slug   = sanitize_title( $base );
		if ( '' === $slug ) {
			$slug = 'smart-slide';
		}

		$candidate = $slug;
		$index     = 1;
		while ( $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$tables['sliders']} WHERE alias = %s", $candidate ) ) ) {
			++$index;
			$candidate = $slug . '-' . $index;
		}

		return $candidate;
	}

	/**
	 * Flushes transient cache for a slider.
	 *
	 * @param int    $id    Slider ID.
	 * @param string $alias Optional alias.
	 */
	public static function flush_slider_cache( $id, $alias = '' ) {
		delete_transient( 'smart_slide_html_' . (int) $id );
		if ( '' !== $alias ) {
			delete_transient( 'smart_slide_html_' . sanitize_title( $alias ) );
		}
	}

	/**
	 * Flushes all Smart Slide transients.
	 */
	public static function flush_all_cache() {
		global $wpdb;
		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_smart_slide_html_%' OR option_name LIKE '_transient_timeout_smart_slide_html_%'" );
	}
}
