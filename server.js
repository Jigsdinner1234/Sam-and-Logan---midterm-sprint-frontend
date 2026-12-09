const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const root = __dirname;
const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8"
};
const port = Number(process.env.PORT || 5173);

const server = http.createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" });
        response.end();
        return;
    }

    let pathname;
    try {
        pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
        response.writeHead(400);
        response.end("Invalid request path");
        return;
    }

    const relativePath = pathname.replace(/^[/\\]+/, "") || "index.html";
    const filePath = path.resolve(root, relativePath);
    const relativeToRoot = path.relative(root, filePath);
    if (relativeToRoot.startsWith(`..${path.sep}`) || relativeToRoot === ".." || path.isAbsolute(relativeToRoot)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
    }

    try {
        const content = await fs.readFile(filePath);
        response.writeHead(200, {
            "Cache-Control": "no-store",
            "Content-Length": content.length,
            "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream"
        });
        response.end(request.method === "HEAD" ? undefined : content);
    } catch (error) {
        if (error.code === "ENOENT" || error.code === "EISDIR") {
            response.writeHead(404);
            response.end("Not found");
            return;
        }
        response.writeHead(500);
        response.end("Unable to read requested file");
        console.error(error);
    }
});

server.listen(port, "127.0.0.1", () => {
    console.log(`Flight Directory frontend available at http://127.0.0.1:${port}`);
});
