// EVENTLINK BACKEND
// Built using Node.js built-in modules only.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;

const DB_FILE = path.join(__dirname, "db.json");
const PUBLIC_FOLDER = path.join(__dirname, "public");

// READ DATABASE

function readDB() {
    return JSON.parse(
        fs.readFileSync(DB_FILE, "utf8")
    );
}

// SAVE DATABASE

function saveDB(data) {
    fs.writeFileSync(
        DB_FILE,
        JSON.stringify(data, null, 4)
    );
}

// SEND RESPONSE

function send(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json"
    });

    res.end(JSON.stringify(data));
}

// READ REQUEST DATA

function getBody(req) {

    return new Promise((resolve, reject) => {

        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", () => {

            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(error);
            }

        });

    });
}

// SERVER

const server = http.createServer(async (req, res) => {

    try {

        const url = new URL(
            req.url,
            `http://${req.headers.host || "localhost"}`
        );

        const parts = url.pathname.split("/").filter(Boolean);

        // API ROUTES

        if (parts[0] === "api") {

            const collection = parts[1];
            const id = parts[2];

            const allowed = [
                "users",
                "vendors",
                "events",
                "bookings",
                "tasks"
            ];

            if (!allowed.includes(collection)) {
                return send(res, 404, {
                    message: "API not found"
                });
            }

            const db = readDB();

            // GET DATA

            if (req.method === "GET" && !id) {

                return send(
                    res,
                    200,
                    db[collection]
                );

            }

            // ADD DATA

            if (req.method === "POST" && !id) {

                const data = await getBody(req);

                data.id = Date.now().toString() +
                    Math.random().toString(36).slice(2, 7);

                db[collection].push(data);

                saveDB(db);

                return send(res, 201, data);

            }

            // UPDATE DATA

            if (req.method === "PUT" && id) {

                const updates = await getBody(req);

                const index = db[collection].findIndex(
                    item => item.id === id
                );

                if (index === -1) {
                    return send(res, 404, {
                        message: "Record not found"
                    });
                }

                db[collection][index] = {
                    ...db[collection][index],
                    ...updates,
                    id
                };

                saveDB(db);

                return send(
                    res,
                    200,
                    db[collection][index]
                );

            }

            // DELETE DATA

            if (req.method === "DELETE" && id) {

                db[collection] = db[collection].filter(
                    item => item.id !== id
                );

                saveDB(db);

                return send(res, 200, {
                    message: "Deleted successfully"
                });

            }

            return send(res, 405, {
                message: "Method not allowed"
            });

        }

        // DISPLAY HTML, CSS AND JAVASCRIPT FILES

        let file = url.pathname === "/"
            ? "index.html"
            : decodeURIComponent(url.pathname.slice(1));

        const filePath = path.resolve(PUBLIC_FOLDER, file);

        if (
            filePath !== PUBLIC_FOLDER &&
            !filePath.startsWith(PUBLIC_FOLDER + path.sep)
        ) {
            res.writeHead(403);
            return res.end("Forbidden");
        }

        fs.readFile(filePath, (error, content) => {

            if (error) {
                res.writeHead(404);
                return res.end("Page not found");
            }

            const ext = path.extname(filePath);

            const types = {
                ".html": "text/html; charset=utf-8",
                ".css": "text/css; charset=utf-8",
                ".js": "text/javascript; charset=utf-8",
                ".json": "application/json",
                ".jpeg": "image/jpeg",
                ".jpg": "image/jpeg",
                ".png": "image/png",
                ".webp": "image/webp",
                ".gif": "image/gif",
                ".svg": "image/svg+xml",
                ".ico": "image/x-icon"
            };

            res.writeHead(200, {
                "Content-Type":
                    types[ext] || "application/octet-stream"
            });

            res.end(content);

        });

    } catch (error) {

        console.log(error);

        send(res, 400, {
            message: "Something went wrong",
            error: error.message
        });

    }

});

// START SERVER


server.listen(PORT, "0.0.0.0", () => {

    console.log(
        `Plan Panni Pannunga running on port ${PORT}`
    );

});
