export function evaluateOpnameDifference(systemQty: number, countedQty: number) {
  const difference = countedQty - systemQty;
  return {
    difference,
    requiresApproval: Math.abs(difference) > 5
  };
}
