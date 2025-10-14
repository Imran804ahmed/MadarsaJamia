// For Local Testing
// const { createServer } = require('http');
// const next = require('next');

// const port = process.env.PORT || 3000;
// const dev = false;
// const app = next({ dev, conf: require('./next.config.js') });
// const handle = app.getRequestHandler();

// app.prepare().then(() => {
//   createServer((req, res) => handle(req, res)).listen(port, () => {
//     console.log(`> Ready on http://localhost:${port}`);
//   });
// });

// // For Production Testing
const { createServer } = require('http');
const next = require('next');

const dev = false; // production on cPanel
const app = next({ dev }); // no need to pass conf manually
const handle = app.getRequestHandler();

const PORT = process.env.PORT || 3000;
const HOST = '127.0.0.1';

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(PORT, HOST, () => {
    console.log(`> Ready on http://${HOST}:${PORT}/portal`);
  });
});
