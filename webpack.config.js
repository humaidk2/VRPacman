const path = require('path');

module.exports = (env, argv) => ({
  entry: './client/components/router.jsx',
  devtool: argv.mode === 'production' ? 'source-map' : 'inline-source-map',
  output: {
    path: path.join(__dirname, 'client', 'compiled'),
    publicPath: '/compiled/',
    filename: 'bundle.js'
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader'
        }
      }
    ]
  },
  resolve: {
    extensions: ['.js', '.jsx']
  }
});
