const http = require("http");
const fs = require("fs");
const path = require("path");

const server = http.createServer((req, res) => {
  let filePath = `.${req.url}`;
  
  // Default to index.html if root is requested
  if (filePath === "./") {
    filePath = "./index.html";
  }

  const extname = path.extname(filePath).toLowerCase();
  const contentType = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
  }[extname] || "application/octet-stream";

  // Enhanced logging
  console.log(`[${new Date().toISOString()}] Requested: ${req.url}`);

  // Check if the path is a directory
  fs.stat(filePath, (err, stats) => {
    if (err) {
      if (err.code === "ENOENT") {
        // File not found - serve custom 404.html
        fs.readFile("./public/404.html", (error, notFoundPage) => {
          res.writeHead(404, { "Content-Type": "text/html" });
          res.end(notFoundPage || "404: Page Not Found", "utf-8");
        });
        console.error(`[404] File not found: ${filePath}`);
      } else {
        // Internal server error
        fs.readFile("./public/500.html", (error, errorPage) => {
          res.writeHead(500, { "Content-Type": "text/html" });
          res.end(errorPage || "500: Internal Server Error", "utf-8");
        });
        console.error(`[500] Server error: ${err.message}`);
      }
    } else if (stats.isDirectory()) {
      // Redirect directories to index.html inside them
      filePath = path.join(filePath, "index.html");
      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(404, { "Content-Type": "text/html" });
          res.end("404: Page Not Found", "utf-8");
        } else {
          res.writeHead(200, { "Content-Type": contentType });
          res.end(content, "utf-8");
        }
      });
    } else {
      // Serve the file
      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(500, { "Content-Type": "text/html" });
          res.end("500: Internal Server Error", "utf-8");
        } else {
          res.writeHead(200, { "Content-Type": contentType });
          res.end(content, "utf-8");
          console.log(`[200] Served: ${filePath}`);
        }
      });
    }
  });
});

// Server configuration
const port = process.env.PORT || 5000;
server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  console.log("Press CTRL+C to stop the server.");
});