import assert from "node:assert/strict";
import test from "node:test";
import { parseFeaturedCoverIds } from "./collection-featured-covers";

test("featured covers accept up to three distinct ordered UUIDs, including reset", () => {
  const ids = ["f0000000-0000-4000-8000-000000000001","f0000000-0000-4000-8000-000000000002","f0000000-0000-4000-8000-000000000003"];
  assert.deepEqual(parseFeaturedCoverIds([]),[]);
  assert.deepEqual(parseFeaturedCoverIds([ids[2],ids[0],ids[1]]),[ids[2],ids[0],ids[1]]);
  assert.equal(parseFeaturedCoverIds([ids[0],ids[0].toUpperCase()]),null);
  assert.equal(parseFeaturedCoverIds([...ids,"f0000000-0000-4000-8000-000000000004"]),null);
  assert.equal(parseFeaturedCoverIds(["https://example.test/cover.jpg"]),null);
});
