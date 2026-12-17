import React from "react";
import { connection } from "next/server";
import OperatorFleetClient from "@/components/operator/OperatorFleetClient";
import { getOperatorSetupOptions } from "@/services/operator.service";

export const instant = false;

export default async function OperatorFleetPage() {
  await connection();
  const result = await getOperatorSetupOptions();

  return (
    <OperatorFleetClient
      options={result.status === "success" ? result.options : null}
      optionsError={result.status === "error" ? result.message : null}
    />
  );
}
