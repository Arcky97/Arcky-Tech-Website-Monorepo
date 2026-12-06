import assert from "node:assert/strict";
import test from "node:test";
import { getDashboardOrigin, isSameOrigin } from "../app/api/auth/google/origin.ts";

function request(origin, url = "http://localhost:3000/api/auth/google/logout") {
  return new Request(url, { headers: origin ? { origin } : {} });
}

test("accepts only the configured public origin behind a reverse proxy", () => {
  const dashboardUrl = "https://dashboard.example.test/";
  assert.equal(isSameOrigin(request("https://dashboard.example.test"), dashboardUrl, true), true);
  assert.equal(isSameOrigin(request("https://evil.example.test"), dashboardUrl, true), false);
  assert.equal(isSameOrigin(request(), dashboardUrl, true), false);
  assert.equal(isSameOrigin(request("http://dashboard.example.test"), dashboardUrl, true), false);
});

test("requires a configured origin in production but permits local development", () => {
  assert.throws(() => isSameOrigin(request("http://localhost:3000"), "", true), /not configured/);
  assert.equal(isSameOrigin(request("http://localhost:3000"), "", false), true);
  assert.equal(isSameOrigin(request("http://localhost:3001"), "", false), false);
});

test("Google callback redirects use the public origin rather than the container address", () => {
  const origin = getDashboardOrigin(
    request(undefined, "https://container:3000/api/auth/google/callback"),
    "https://dashboard.example.test/",
    true
  );
  assert.equal(new URL("/finance", origin).href, "https://dashboard.example.test/finance");
  assert.equal(
    new URL("/finance?auth=cancelled", origin).href,
    "https://dashboard.example.test/finance?auth=cancelled"
  );
  assert.equal(getDashboardOrigin(request(), "", false), "http://localhost:3000");
  assert.throws(() => getDashboardOrigin(request(), "", true), /not configured/);
});
