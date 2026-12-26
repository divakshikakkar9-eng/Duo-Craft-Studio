import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import jwt from "jsonwebtoken";
import { createApp } from "../app.js";
import connectDB from "../config/db.js";
import { canTransitionInvoiceStatus } from "../routes/invoices.js";
import { isValidDateOnly, projectScopeFor } from "../routes/projects.js";
import { parseServicePayload, shouldIncludeInactiveServices } from "../routes/services.js";
import { startServer } from "../server.js";

const silentLogger = { error() {}, info() {} };

const withServer = async (run) => {
    const server = createApp({ logger: silentLogger }).listen(0, "127.0.0.1");
    await once(server, "listening");

    try {
        await run(`http://127.0.0.1:${server.address().port}`);
    } finally {
        await new Promise((resolveClose, rejectClose) => {
            server.close((error) => error ? rejectClose(error) : resolveClose());
            server.closeAllConnections();
        });
    }
};

test("health endpoints distinguish live from database-ready", async () => {
    await withServer(async (baseUrl) => {
        const liveResponse = await fetch(`${baseUrl}/api/health/live`);
        assert.equal(liveResponse.status, 200);
        assert.equal((await liveResponse.json()).status, "live");

        const readyResponse = await fetch(`${baseUrl}/api/health/ready`);
        assert.equal(readyResponse.status, 503);
        assert.equal((await readyResponse.json()).status, "not-ready");
    });
});

test("CORS normalizes configured origins, allows DELETE, and omits unapproved origins", async () => {
    const previousOrigin = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = "https://duostudio.example/";

    try {
        await withServer(async (baseUrl) => {
            const allowedResponse = await fetch(baseUrl, { headers: { Origin: "https://duostudio.example" } });
            assert.equal(allowedResponse.headers.get("access-control-allow-origin"), "https://duostudio.example");

            const preflightResponse = await fetch(`${baseUrl}/api/portal/requests/123`, {
                method: "OPTIONS",
                headers: {
                    Origin: "https://duostudio.example",
                    "Access-Control-Request-Method": "DELETE"
                }
            });
            assert.match(preflightResponse.headers.get("access-control-allow-methods") || "", /DELETE/);

            const blockedResponse = await fetch(baseUrl, { headers: { Origin: "https://untrusted.example" } });
            assert.equal(blockedResponse.headers.get("access-control-allow-origin"), null);
        });
    } finally {
        if (previousOrigin === undefined) delete process.env.FRONTEND_URL;
        else process.env.FRONTEND_URL = previousOrigin;
    }
});

test("database connection rejects an empty URI without terminating the process", async () => {
    await assert.rejects(connectDB("   "), /MONGO_URI must be configured/);
});

test("protected portal, profile, invoice, review, notification, and analytics routes require auth", async () => {
    await withServer(async (baseUrl) => {
        const protectedEndpoints = [
            ["GET", "/api/portal/projects"],
            ["GET", "/api/portal/requests"],
            ["GET", "/api/portal/stats"],
            ["GET", "/api/portal/analytics"],
            ["GET", "/api/portal/clients"],
            ["GET", "/api/portal/invoices"],
            ["GET", "/api/portal/reviews"],
            ["GET", "/api/portal/notifications"],
            ["PATCH", "/api/auth/profile"],
            ["PATCH", "/api/auth/password"],
            ["POST", "/api/services"]
        ];

        for (const [method, path] of protectedEndpoints) {
            const response = await fetch(`${baseUrl}${path}`, { method });
            assert.equal(response.status, 401, `${method} ${path} should return 401`);
            assert.equal((await response.json()).success, false);
        }
    });
});

test("public services and reviews endpoints report 503 cleanly when database is unavailable", async () => {
    await withServer(async (baseUrl) => {
        const servicesResponse = await fetch(`${baseUrl}/api/services`);
        assert.equal(servicesResponse.status, 503);
        assert.equal((await servicesResponse.json()).success, false);

        const reviewsResponse = await fetch(`${baseUrl}/api/reviews`);
        assert.equal(reviewsResponse.status, 503);
        assert.equal((await reviewsResponse.json()).success, false);
    });
});

test("project due dates must be real calendar dates", () => {
    assert.equal(isValidDateOnly("2024-02-29"), true);
    assert.equal(isValidDateOnly("2025-02-29"), false);
    assert.equal(isValidDateOnly("2025-02-31"), false);
    assert.equal(isValidDateOnly("2025-2-03"), false);
});

test("project access scopes constrain clients and grant full access to the single admin", () => {
    assert.deepEqual(projectScopeFor({ role: "client", _id: "client-id" }), { client: "client-id" });
    assert.deepEqual(projectScopeFor({ role: "admin", _id: "admin-id" }), {});
});

test("unknown routes and malformed or oversized JSON return client errors", async () => {
    await withServer(async (baseUrl) => {
        const missingResponse = await fetch(`${baseUrl}/api/not-a-route`);
        assert.equal(missingResponse.status, 404);
        assert.equal((await missingResponse.json()).success, false);

        const malformedResponse = await fetch(`${baseUrl}/api/contact`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{"
        });
        assert.equal(malformedResponse.status, 400);
        assert.equal((await malformedResponse.json()).message, "The request body must be valid JSON.");

        const oversizedResponse = await fetch(`${baseUrl}/api/contact`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: "x".repeat(33 * 1024) })
        });
        assert.equal(oversizedResponse.status, 413);
    });
});

test("AI endpoint reports missing configuration, validates input, and keeps provider calls server-side", async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    const previousModel = process.env.GEMINI_MODEL;
    const originalFetch = globalThis.fetch;

    try {
        delete process.env.GEMINI_API_KEY;

        await withServer(async (baseUrl) => {
            const unavailableResponse = await fetch(`${baseUrl}/api/assistant`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: [{ role: "user", content: "Hello" }] })
            });
            assert.equal(unavailableResponse.status, 503);

            process.env.GEMINI_API_KEY = "test-key-not-sent-to-a-provider";
            process.env.GEMINI_MODEL = "gemini-test";

            const invalidResponse = await fetch(`${baseUrl}/api/assistant`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: [] })
            });
            assert.equal(invalidResponse.status, 400);

            let providerApiKey;
            let providerBody;
            globalThis.fetch = async (input, options) => {
                if (input === "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent") {
                    providerApiKey = options.headers["x-goog-api-key"];
                    providerBody = JSON.parse(options.body);
                    return new Response(JSON.stringify({
                        candidates: [{ content: { parts: [{ text: "Website Development may be a good fit." }] } }]
                    }), {
                        status: 200,
                        headers: { "Content-Type": "application/json" }
                    });
                }

                return originalFetch(input, options);
            };

            const successResponse = await fetch(`${baseUrl}/api/assistant`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: [
                        { role: "user", content: "Hello" },
                        { role: "assistant", content: "How can I help?" },
                        { role: "user", content: "I need a business website." }
                    ]
                })
            });
            assert.equal(successResponse.status, 200);
            assert.equal((await successResponse.json()).reply, "Website Development may be a good fit.");
            assert.equal(providerApiKey, "test-key-not-sent-to-a-provider");
            assert.equal(providerBody.systemInstruction.parts[0].text.includes("Duo Studio"), true);
            assert.deepEqual(providerBody.contents.map(({ role }) => role), ["user", "model", "user"]);
            assert.equal(providerBody.generationConfig.maxOutputTokens, 350);
        });
    } finally {
        globalThis.fetch = originalFetch;
        if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = previousKey;
        if (previousModel === undefined) delete process.env.GEMINI_MODEL;
        else process.env.GEMINI_MODEL = previousModel;
    }
});

test("inactive services filter is restricted to admin users", () => {
    assert.equal(shouldIncludeInactiveServices({ query: { includeInactive: "true" } }), false);
    assert.equal(shouldIncludeInactiveServices({ query: { includeInactive: "true" }, user: { role: "client" } }), false);
    assert.equal(shouldIncludeInactiveServices({ query: { includeInactive: "false" }, user: { role: "admin" } }), false);
    assert.equal(shouldIncludeInactiveServices({ query: { includeInactive: "true" }, user: { role: "admin" } }), true);
});

test("service payloads auto-generate slugs when the manual slug field is blank", () => {
    const { data, error } = parseServicePayload({
        title: "  Cloud Consulting  ",
        slug: "",
        category: "Strategy",
        description: "A useful short description.",
        detail: "A detailed description for the service."
    });

    assert.equal(error, undefined);
    assert.equal(data.slug, "cloud-consulting");
});

test("invoice status transitions block invalid regressions", () => {
    assert.equal(canTransitionInvoiceStatus("draft", "sent"), true);
    assert.equal(canTransitionInvoiceStatus("sent", "approved"), true);
    assert.equal(canTransitionInvoiceStatus("approved", "paid"), true);
    assert.equal(canTransitionInvoiceStatus("paid", "draft"), false);
    assert.equal(canTransitionInvoiceStatus("paid", "cancelled"), false);
    assert.equal(canTransitionInvoiceStatus("cancelled", "paid"), false);
    assert.equal(canTransitionInvoiceStatus("cancelled", "draft"), true);
});

test("auth, contact, and JWT-authenticated routes return 503 when database is unavailable", async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-with-at-least-32-bytes-long";

    try {
        await withServer(async (baseUrl) => {
            const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.10" },
                body: JSON.stringify({ email: "a@example.com", password: "password123" })
            });
            assert.equal(loginResponse.status, 503);

            const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.11" },
                body: JSON.stringify({ name: "Test", email: "a@example.com", password: "password123" })
            });
            assert.equal(registerResponse.status, 503);

            const contactResponse = await fetch(`${baseUrl}/api/contact`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.12" },
                body: JSON.stringify({ name: "Test", email: "a@example.com", message: "Hello there, testing contact." })
            });
            assert.equal(contactResponse.status, 503);

            const token = jwt.sign({ sub: "507f1f77bcf86cd799439011", tv: 0 }, process.env.JWT_SECRET);
            const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(meResponse.status, 503);
        });
    } finally {
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }
});

test("startServer fails fast and shuts down when JWT_SECRET is invalid", async () => {
    const previousSecret = process.env.JWT_SECRET;
    const previousExitCode = process.exitCode;
    delete process.env.JWT_SECRET;
    process.exitCode = undefined;

    try {
        const server = await startServer({ logger: silentLogger, port: 0 });
        await server.startupPromise;
        assert.equal(process.exitCode, 1);
        if (server.listening) {
            await once(server, "close");
        }
        assert.equal(server.listening, false);
    } finally {
        process.exitCode = previousExitCode;
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }
});

test("startServer binds before connecting, retries, and shuts down cleanly without dangling", async () => {
    const previousSecret = process.env.JWT_SECRET;
    const previousExitCode = process.exitCode;
    process.env.JWT_SECRET = "test-secret-with-at-least-32-bytes-long";
    process.exitCode = undefined;

    let attempts = 0;
    let releaseAttempt;
    const attemptReached = new Promise((resolve) => {
        releaseAttempt = resolve;
    });

    try {
        const server = await startServer({
            logger: silentLogger,
            port: 0,
            retryDelayMs: 60000,
            connect: async () => {
                attempts += 1;
                releaseAttempt();
                throw new Error("Simulated transient MongoDB failure");
            },
            initialize: async () => {}
        });

        await attemptReached;
        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        const liveResponse = await fetch(`${baseUrl}/api/health/live`);
        assert.equal(liveResponse.status, 200);
        const readyResponse = await fetch(`${baseUrl}/api/health/ready`);
        assert.equal(readyResponse.status, 503);
        assert.equal(attempts, 1);

        server.shutdown("test");
        await server.startupPromise;
        if (server.listening) {
            await once(server, "close");
        }
        assert.equal(server.listening, false);
    } finally {
        process.exitCode = previousExitCode;
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }
});
