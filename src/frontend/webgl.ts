import * as THREE from 'three';

window.SmartSlideWebGL = {
	transition( _outSlide: Element, _inSlide: Element, mode: string, container: HTMLElement ): void {
		const width = container.clientWidth || 1240;
		const height = container.clientHeight || 600;

		const renderer = new THREE.WebGLRenderer( { alpha: true, antialias: true } );
		renderer.setSize( width, height );
		renderer.domElement.style.position = 'absolute';
		renderer.domElement.style.inset = '0';
		renderer.domElement.style.pointerEvents = 'none';
		renderer.domElement.style.zIndex = '5';
		container.appendChild( renderer.domElement );

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera( 45, width / height, 0.1, 100 );
		camera.position.z = 2.4;

		const geometry = new THREE.PlaneGeometry( 3.2, 1.8, 16, 16 );
		const material = new THREE.MeshBasicMaterial( {
			color: 0x006dd2,
			wireframe: mode === 'flip',
			transparent: true,
			opacity: 0.25,
		} );
		const mesh = new THREE.Mesh( geometry, material );
		scene.add( mesh );

		const start = performance.now();
		const duration = 650;

		function render( now: number ): void {
			const t = Math.min( 1, ( now - start ) / duration );
			mesh.rotation.y = ( mode === 'flip' ? Math.PI : Math.PI / 2 ) * t;
			material.opacity = 0.25 * ( 1 - t );
			renderer.render( scene, camera );

			if ( t < 1 ) {
				window.requestAnimationFrame( render );
			} else {
				geometry.dispose();
				material.dispose();
				renderer.dispose();
				renderer.domElement.remove();
			}
		}

		window.requestAnimationFrame( render );
	},
};
