import { plans } from "../data/plans";

// ==========================================
// QUANTITY VALIDATION
// ==========================================

function isValidQuantity(value) {
  if (typeof value !== "number" && typeof value !== "string") {
    return false;
  }

  if (typeof value === "string" && value.trim() === "") {
    return false;
  }

  const quantity = Number(value);

  return Number.isSafeInteger(quantity) && quantity >= 0;
}

// ==========================================
// ALGORITHM 1
// RECURSIVE API REQUEST ACCUMULATION
// ==========================================

export function calculateRequestsRecursively(records, index = 0) {
  if (!Array.isArray(records)) {
    throw new TypeError("Records must be an array.");
  }

  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RangeError("Index must be a non-negative safe integer.");
  }

  // Base case

  if (index >= records.length) {
    return 0;
  }

  const quantity = records[index]?.quantity;

  if (!isValidQuantity(quantity)) {
    throw new RangeError("Usage quantity must be a non-negative safe integer.");
  }

  // Recursive case

  return Number(quantity) + calculateRequestsRecursively(records, index + 1);
}

// ==========================================
// ALGORITHM 2
// FLEXIBLE MULTI-METRIC BILLING
// ==========================================

export function buildInvoice(customer, records) {
  // Customer validation

  if (!customer || typeof customer !== "object") {
    throw new TypeError("A valid customer is required.");
  }

  if (
    customer.id === undefined ||
    customer.id === null ||
    String(customer.id).trim() === ""
  ) {
    throw new Error("Customer ID is required.");
  }

  // Usage record validation

  if (!Array.isArray(records)) {
    throw new TypeError("Usage records must be an array.");
  }

  if (
    records.some(
      (record) =>
        !record || typeof record !== "object" || Array.isArray(record),
    )
  ) {
    throw new TypeError("Each usage record must be a valid object.");
  }

  // Retrieve customer subscription

  if (!Object.hasOwn(plans, customer.plan)) {
    throw new Error(`Unknown subscription plan: ${customer.plan}`);
  }

  const plan = plans[customer.plan];

  // ========================================
  // FILTER CUSTOMER-SPECIFIC RECORDS
  // ========================================

  const customerRecords = records.filter(
    (record) => record.customerId === customer.id,
  );

  // ========================================
  // DUPLICATE DETECTION AND USAGE AUDIT
  // ========================================

  const seen = new Set();

  const usageTrace = [];

  const unique = customerRecords.filter((record) => {
    const eventId = String(record.eventId || "").toLowerCase();

    // Duplicate event

    if (seen.has(eventId)) {
      usageTrace.push({
        ...record,
        billingStatus: "Excluded",
        reason: "Duplicate event ID",
      });

      return false;
    }

    seen.add(eventId);

    const metricConfig = plan.metrics?.[record.metric];

    // Unsupported metric

    if (!metricConfig?.enabled) {
      usageTrace.push({
        ...record,
        billingStatus: "Excluded",
        reason: "Metric not supported by current plan",
      });
    }

    // Invalid quantity
    else if (!isValidQuantity(record.quantity)) {
      usageTrace.push({
        ...record,
        billingStatus: "Excluded",
        reason: "Invalid usage quantity",
      });
    }

    // Valid usage
    else {
      usageTrace.push({
        ...record,
        billingStatus: "Counted",
        reason: "Valid usage record",
      });
    }

    return true;
  });

  // ========================================
  // INITIALIZE BILLING VARIABLES
  // ========================================

  const metricBreakdown = {};

  let usageCharge = 0;

  let invalidCount = 0;

  let requests = 0;

  // ========================================
  // CALCULATE ENABLED METRICS
  // ========================================

  for (const [metricName, config] of Object.entries(plan.metrics || {})) {
    // Skip unsupported metrics

    if (!config.enabled) {
      continue;
    }

    // Retrieve records for the current metric

    const metricRecords = unique.filter(
      (record) => record.metric === metricName,
    );

    // Exclude invalid quantities

    const validRecords = metricRecords.filter((record) =>
      isValidQuantity(record.quantity),
    );

    invalidCount += metricRecords.length - validRecords.length;

    // ======================================
    // RECURSIVE AND ITERATIVE ACCUMULATION
    // ======================================

    const quantity =
      metricName === "API requests"
        ? calculateRequestsRecursively(validRecords)
        : validRecords.reduce(
            (total, record) => total + Number(record.quantity),
            0,
          );

    // Store API request total

    if (metricName === "API requests") {
      requests = quantity;
    }

    // ======================================
    // BILLABLE USAGE FORMULA
    // ======================================

    // Billable usage = max(0, usage - allowance)

    const billable = Math.max(0, quantity - config.included);

    // Usage charge = billable usage × rate

    const charge = billable * config.rate;

    // Accumulate usage charges

    usageCharge += charge;

    // ======================================
    // CUSTOMER COMPUTATION BREAKDOWN
    // ======================================

    metricBreakdown[metricName] = {
      enabled: true,
      quantity,
      included: config.included,
      billable,
      rate: config.rate,
      unit: config.unit,
      charge,
    };
  }

  // ========================================
  // FINAL BILLING COMPUTATION
  // ========================================

  const total = plan.fee + usageCharge;

  const duplicateCount = customerRecords.length - unique.length;

  // ========================================
  // RETURN COMPLETE INVOICE
  // ========================================

  return {
    subscription: plan.fee,

    usageCharge,

    total,

    duplicateCount,

    invalidCount,

    requests,

    metricBreakdown,

    usageTrace,
  };
}

// ==========================================
// ALGORITHM 3
// DUPLICATE USAGE DETECTION
// ==========================================

export function findDuplicates(usage) {
  const seen = new Set();

  return usage.filter((record) => {
    const eventId = String(record.eventId ?? "")
      .trim()
      .toLowerCase();

    // Records without event IDs cannot
    // be confirmed as duplicates.

    if (!eventId) {
      return false;
    }

    // Return only repeated event IDs.

    if (seen.has(eventId)) {
      return true;
    }

    seen.add(eventId);

    return false;
  });
}

// ==========================================
// ALGORITHM 4
// AUTOMATIC INVOICE GENERATION
// ==========================================

export function generateInvoices(customers, usage) {
  return customers.map((customer, index) => ({
    id: `INV-2026-${1101 + index}`,

    customer,

    ...buildInvoice(customer, usage),

    status: customer.status === "Past due" ? "Overdue" : "Ready",
  }));
}
