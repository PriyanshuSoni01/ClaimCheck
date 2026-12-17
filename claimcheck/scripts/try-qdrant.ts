import { qdrant, COLLECTION, recreateCollection } from "../lib/qdrant";

async function main() {
  await recreateCollection();
  const info = await qdrant.getCollection(COLLECTION);
  console.log(JSON.stringify({
    status: info.status,
    points: info.points_count,
    vectors: info.config.params.vectors,
    sparse: info.config.params.sparse_vectors,
    payload: info.payload_schema,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});