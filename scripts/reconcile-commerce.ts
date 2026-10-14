import "dotenv/config";
import { reconcileCommerce } from "@/lib/commerce-reconciliation";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function main() {
  const result = await reconcileCommerce();

  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(
      JSON.stringify({ ok: false, fatal: errorMessage(error) }, null, 2)
    );
    process.exitCode = 1;
  })
  .finally(() => {
    setTimeout(() => process.exit(process.exitCode ?? 0), 50);
  });
