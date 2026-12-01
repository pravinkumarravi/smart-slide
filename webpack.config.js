const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );

module.exports = {
	...defaultConfig,
	entry: {
		admin: path.resolve( __dirname, 'src/admin/index.tsx' ),
		frontend: path.resolve( __dirname, 'src/frontend/index.ts' ),
		webgl: path.resolve( __dirname, 'src/frontend/webgl.ts' ),
		block: path.resolve( __dirname, 'src/block/index.tsx' ),
	},
	output: {
		...defaultConfig.output,
		path: path.resolve( __dirname, 'build' ),
	},
};
