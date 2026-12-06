import assert from "node:assert/strict";
import test from "node:test";
import { isSameOrigin } from "../app/api/auth/google/origin.ts";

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
