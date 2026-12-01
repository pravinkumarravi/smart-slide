<?php
/**
 * Velocity-style frontend renderer for Smart Slide.
 *
 * Uses Custom DOM Elements (<ss-slider>, <ss-slide>, <ss-txt>, <ss-btn>,
 * <ss-img>, <ss-shp>), transient HTML caching, async script loading,
 * rel="preload" CSS, on-demand WebGL, and combined Google Fonts loading.
 *
 * @package smart-slide
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Handles [smart_slide] shortcode, Gutenberg block, and frontend assets.
 */
class Smart_Slide_Frontend {

	/**
	 * Singleton instance.
	 *
	 * @var Smart_Slide_Frontend|null
	 */
	private static $instance = null;

	/**
	 * Returns singleton instance.
	 *
	 * @return Smart_Slide_Frontend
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
		add_shortcode( 'smart_slide', array( $this, 'render_shortcode' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_filter( 'style_loader_tag', array( $this, 'preload_frontend_css' ), 10, 2 );
	}

	/**
	 * Registers frontend CSS/JS assets with async strategy.
	 */
	public function register_assets() {
		$fe_asset = SMART_SLIDE_PATH . 'build/frontend.asset.php';
		$fe       = file_exists( $fe_asset ) ? require $fe_asset : array( 'dependencies' => array(), 'version' => SMART_SLIDE_VERSION );

		if ( file_exists( SMART_SLIDE_PATH . 'build/frontend.css' ) ) {
			wp_register_style(
				'smart-slide-frontend',
				SMART_SLIDE_URL . 'build/frontend.css',
				array(),
				$fe['version']
			);
		}

		wp_register_script(
			'smart-slide-frontend',
			SMART_SLIDE_URL . 'build/frontend.js',
			array(),
			$fe['version'],
			array(
				'in_footer' => true,
				'strategy'  => 'async',
			)
		);

		$gl_asset = SMART_SLIDE_PATH . 'build/webgl.asset.php';
		$gl       = file_exists( $gl_asset ) ? require $gl_asset : array( 'dependencies' => array(), 'version' => SMART_SLIDE_VERSION );

		wp_register_script(
			'smart-slide-webgl',
			SMART_SLIDE_URL . 'build/webgl.js',
			array(),
			$gl['version'],
			array(
				'in_footer' => true,
				'strategy'  => 'async',
			)
		);
	}

	/**
	 * Applies non-blocking rel="preload" to smart-slide-frontend CSS.
	 *
	 * @param string $html   Link tag HTML.
	 * @param string $handle Style handle.
	 * @return string
	 */
	public function preload_frontend_css( $html, $handle ) {
		if ( 'smart-slide-frontend' !== $handle ) {
			return $html;
		}
		$html = str_replace( "rel='stylesheet'", "rel='preload' as='style' onload=\"this.onload=null;this.rel='stylesheet'\"", $html );
		return $html;
	}

	/**
	 * Gutenberg block render callback.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @return string
	 */
	public function render_block( $attributes ) {
		$alias = isset( $attributes['alias'] ) ? (string) $attributes['alias'] : '';
		return $this->render_shortcode( array( 'alias' => $alias ) );
	}

	/**
	 * Renders [smart_slide alias="..."] shortcode with transient caching.
	 *
	 * @param array<string, string> $atts Shortcode attributes.
	 * @return string
	 */
	public function render_shortcode( $atts ) {
		$atts = shortcode_atts(
			array(
				'alias' => '',
				'id'    => '',
			),
			$atts,
			'smart_slide'
		);

		$lookup = ! empty( $atts['alias'] ) ? $atts['alias'] : $atts['id'];
		if ( empty( $lookup ) ) {
			return '';
		}

		$slider = Smart_Slide_DB::get_slider( $lookup );
		if ( ! $slider ) {
			return '';
		}

		$slides = Smart_Slide_DB::get_slides( (int) $slider['id'] );
		if ( empty( $slides ) ) {
			return '';
		}

		wp_enqueue_style( 'smart-slide-frontend' );
		wp_enqueue_script( 'smart-slide-frontend' );

		$globals = get_option( 'smart_slide_globals', array() );
		if ( ! empty( $globals['customCss'] ) ) {
			wp_add_inline_style( 'smart-slide-frontend', wp_strip_all_tags( (string) $globals['customCss'] ) );
		}

		// Collect Google Fonts & check if WebGL 3D transition is used.
		$fonts_used = array();
		$uses_webgl = in_array( $slider['params']['transition'] ?? 'fade', array( 'cube', 'flip', 'curtain' ), true );

		foreach ( $slides as $s ) {
			if ( in_array( $s['params']['transition'] ?? 'inherit', array( 'cube', 'flip', 'curtain' ), true ) ) {
				$uses_webgl = true;
			}
			foreach ( $s['layers'] as $layer ) {
				if ( ! empty( $layer['fontFamily'] ) && 'Roboto' !== $layer['fontFamily'] ) {
					$fonts_used[] = sanitize_text_field( (string) $layer['fontFamily'] );
				} else {
					$fonts_used[] = 'Roboto';
				}
			}
		}

		if ( $uses_webgl ) {
			wp_enqueue_script( 'smart-slide-webgl' );
		}

		$fonts_used = array_unique( array_filter( $fonts_used ) );
		if ( ! empty( $fonts_used ) ) {
			$families = array_map(
				function ( $f ) {
					return 'family=' . rawurlencode( $f ) . ':wght@300;400;500;600;700';
				},
				$fonts_used
			);
			wp_enqueue_style(
				'smart-slide-gfonts-' . md5( implode( ',', $fonts_used ) ),
				'https://fonts.googleapis.com/css2?' . implode( '&', $families ) . '&display=swap',
				array(),
				null
			);
		}

		// Serve cached HTML if available.
		$cache_key = 'smart_slide_html_' . (int) $slider['id'];
		$cached    = get_transient( $cache_key );
		if ( false !== $cached && is_string( $cached ) ) {
			return $cached;
		}

		$params     = $slider['params'];
		$sizes      = $params['sizes'];
		$nav        = $params['nav'];
		$layout     = isset( $params['layoutType'] ) ? $params['layoutType'] : 'fullwidth';
		$delay      = isset( $params['delay'] ) ? (int) $params['delay'] : 6000;
		$autoplay   = ! empty( $params['autoplay'] ) ? 'true' : 'false';
		$transition = isset( $params['transition'] ) ? $params['transition'] : 'fade';

		$style_vars = sprintf(
			'--ss-d-w:%dpx;--ss-d-h:%dpx;--ss-n-w:%dpx;--ss-n-h:%dpx;--ss-t-w:%dpx;--ss-t-h:%dpx;--ss-m-w:%dpx;--ss-m-h:%dpx;',
			(int) $sizes['d']['width'],
			(int) $sizes['d']['height'],
			(int) $sizes['n']['width'],
			(int) $sizes['n']['height'],
			(int) $sizes['t']['width'],
			(int) $sizes['t']['height'],
			(int) $sizes['m']['width'],
			(int) $sizes['m']['height']
		);

		ob_start();
		?>
		<ss-slider
			id="smart-slide-<?php echo esc_attr( $slider['alias'] ); ?>"
			class="ss-slider ss-layout--<?php echo esc_attr( $layout ); ?> ss-trans--<?php echo esc_attr( $transition ); ?>"
			style="<?php echo esc_attr( $style_vars ); ?>"
			data-base-width="<?php echo esc_attr( (string) (int) $sizes['d']['width'] ); ?>"
			data-base-height="<?php echo esc_attr( (string) (int) $sizes['d']['height'] ); ?>"
			data-transition="<?php echo esc_attr( $transition ); ?>"
			data-autoplay="<?php echo esc_attr( $autoplay ); ?>"
			data-delay="<?php echo esc_attr( (string) $delay ); ?>"
			data-pause-hover="<?php echo ! empty( $params['pauseOnHover'] ) ? 'true' : 'false'; ?>"
			data-touch="<?php echo ! empty( $nav['touch'] ) ? 'true' : 'false'; ?>"
			data-keyboard="<?php echo ! empty( $nav['keyboard'] ) ? 'true' : 'false'; ?>"
			tabindex="0"
			role="region"
			aria-roledescription="carousel"
			aria-label="<?php echo esc_attr( $slider['title'] ); ?>"
		>
			<div class="ss-viewport">
				<?php foreach ( $slides as $idx => $slide ) : ?>
					<?php
					$sp       = $slide['params'];
					$bg_style = '';
					if ( 'gradient' === $sp['bgType'] && ! empty( $sp['bgGradient'] ) ) {
						$bg_style = 'background:' . esc_attr( $sp['bgGradient'] ) . ';';
					} elseif ( 'image' === $sp['bgType'] && ! empty( $sp['bgImage'] ) ) {
						$bg_style = 'background-image:url(' . esc_url( $sp['bgImage'] ) . ');background-size:cover;background-position:center;';
					} else {
						$bg_style = 'background-color:' . esc_attr( $sp['bgColor'] ) . ';';
					}
					?>
					<ss-slide class="<?php echo 0 === $idx ? 'is-active' : ''; ?>" style="<?php echo esc_attr( $bg_style ); ?>" aria-hidden="<?php echo 0 === $idx ? 'false' : 'true'; ?>">
						<ss-layers>
							<?php foreach ( $slide['layers'] as $layer ) : ?>
								<?php
								$vis        = isset( $layer['visibility'] ) ? $layer['visibility'] : array();
								$vis_class  = '';
								$vis_class .= empty( $vis['d'] ) ? ' ss-hide-d' : '';
								$vis_class .= empty( $vis['n'] ) ? ' ss-hide-n' : '';
								$vis_class .= empty( $vis['t'] ) ? ' ss-hide-t' : '';
								$vis_class .= empty( $vis['m'] ) ? ' ss-hide-m' : '';

								$font_family = ! empty( $layer['fontFamily'] ) ? $layer['fontFamily'] : 'Roboto';
								$layer_style = sprintf(
									'left:%dpx;top:%dpx;font-family:\'%s\',sans-serif;font-size:%dpx;font-weight:%s;color:%s;background-color:%s;padding:%s;border-radius:%dpx;',
									isset( $layer['x'] ) ? (int) $layer['x'] : 0,
									isset( $layer['y'] ) ? (int) $layer['y'] : 0,
									esc_attr( $font_family ),
									isset( $layer['fontSize'] ) ? (int) $layer['fontSize'] : 18,
									esc_attr( isset( $layer['fontWeight'] ) ? $layer['fontWeight'] : '400' ),
									esc_attr( isset( $layer['color'] ) ? $layer['color'] : '#ffffff' ),
									esc_attr( isset( $layer['bgColor'] ) ? $layer['bgColor'] : 'transparent' ),
									esc_attr( isset( $layer['padding'] ) ? $layer['padding'] : '0px' ),
									isset( $layer['radius'] ) ? (int) $layer['radius'] : 0
								);
								$delay_ms = isset( $layer['delay'] ) ? (int) $layer['delay'] : 0;
								$dur_ms   = isset( $layer['duration'] ) ? (int) $layer['duration'] : 600;
								$split    = isset( $layer['splitText'] ) ? $layer['splitText'] : 'none';
								?>
								<?php if ( 'button' === $layer['type'] ) : ?>
									<ss-btn class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>">
										<a href="<?php echo esc_url( ! empty( $layer['url'] ) ? $layer['url'] : '#' ); ?>"><?php echo esc_html( $layer['text'] ); ?></a>
									</ss-btn>
								<?php elseif ( 'image' === $layer['type'] && ! empty( $layer['src'] ) ) : ?>
									<ss-img class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>">
										<img src="<?php echo esc_url( $layer['src'] ); ?>" alt="<?php echo esc_attr( $layer['alias'] ?? '' ); ?>" loading="lazy">
									</ss-img>
								<?php elseif ( 'video' === $layer['type'] && ! empty( $layer['src'] ) ) : ?>
									<ss-vid class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>width:<?php echo isset( $layer['width'] ) ? (int) $layer['width'] : 480; ?>px;" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>">
										<video src="<?php echo esc_url( $layer['src'] ); ?>" controls muted playsinline style="width:100%;border-radius:inherit;"></video>
									</ss-vid>
								<?php elseif ( 'audio' === $layer['type'] && ! empty( $layer['src'] ) ) : ?>
									<ss-aud class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>width:<?php echo isset( $layer['width'] ) ? (int) $layer['width'] : 360; ?>px;" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>">
										<audio src="<?php echo esc_url( $layer['src'] ); ?>" controls style="width:100%;"></audio>
									</ss-aud>
								<?php elseif ( 'shape' === $layer['type'] ) : ?>
									<ss-shp class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>width:<?php echo isset( $layer['width'] ) ? (int) $layer['width'] : 200; ?>px;height:<?php echo isset( $layer['height'] ) ? (int) $layer['height'] : 120; ?>px;" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>"></ss-shp>
								<?php else : ?>
									<ss-txt class="ss-layer<?php echo esc_attr( $vis_class ); ?>" style="<?php echo esc_attr( $layer_style ); ?>" data-delay="<?php echo esc_attr( (string) $delay_ms ); ?>" data-duration="<?php echo esc_attr( (string) $dur_ms ); ?>" data-split="<?php echo esc_attr( $split ); ?>">
										<?php echo esc_html( $layer['text'] ); ?>
									</ss-txt>
								<?php endif; ?>
							<?php endforeach; ?>
						</ss-layers>
					</ss-slide>
				<?php endforeach; ?>
			</div>

			<?php if ( ! empty( $nav['progress'] ) && count( $slides ) > 1 ) : ?>
				<div class="ss-progress"><span class="ss-progress__bar"></span></div>
			<?php endif; ?>

			<?php if ( ! empty( $nav['arrows'] ) && count( $slides ) > 1 ) : ?>
				<button type="button" class="ss-arrow ss-arrow--prev" aria-label="<?php esc_attr_e( 'Previous Slide', 'smart-slide' ); ?>">&#10094;</button>
				<button type="button" class="ss-arrow ss-arrow--next" aria-label="<?php esc_attr_e( 'Next Slide', 'smart-slide' ); ?>">&#10095;</button>
			<?php endif; ?>

			<?php if ( ! empty( $nav['bullets'] ) && count( $slides ) > 1 ) : ?>
				<div class="ss-bullets" role="tablist" aria-label="<?php esc_attr_e( 'Slide Pagination', 'smart-slide' ); ?>">
					<?php foreach ( $slides as $idx => $slide ) : ?>
						<button type="button" class="ss-bullet<?php echo 0 === $idx ? ' is-active' : ''; ?>" data-index="<?php echo esc_attr( (string) $idx ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Go to slide %d', 'smart-slide' ), $idx + 1 ) ); ?>"></button>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>
		</ss-slider>
		<?php
		$html = (string) ob_get_clean();
		set_transient( $cache_key, $html, 12 * HOUR_IN_SECONDS );
		return $html;
	}
}
