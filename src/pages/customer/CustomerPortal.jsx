import { useState } from "react";
import {
  LayoutDashboard,
  Layers,
  Activity,
  FileText,
  Calculator,
  BarChart3,
  LogOut,
  ShieldCheck,
  ArrowRight,
  CreditCard,
  CircleAlert,
  CheckCircle2,
} from "lucide-react";

import { plans } from "../../data/plans";
import { buildInvoice } from "../../services/billingService";
import { money } from "../../utils/formatters";

// ==========================================
// CUSTOMER NAVIGATION
// ==========================================

const navigation = [
  ["Overview", LayoutDashboard],
  ["My Subscription", Layers],
  ["My Usage", Activity],
  ["My Invoices", FileText],
  ["Understand My Bill", Calculator],
  ["Bill Simulator", BarChart3],
];

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function PortalStat({ icon: Icon, label, value, note }) {
  return (
    <article className="bp-stat">
      <div className="bp-icon">
        <Icon size={21} />
      </div>

      <span>{label}</span>
      <h2>{value}</h2>
      <small>{note}</small>
    </article>
  );
}

function Panel({ title, description, children }) {
  return (
    <section className="bp-panel">
      <div className="bp-panel-heading">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>

      {children}
    </section>
  );
}

// ==========================================
// USAGE ALLOWANCE METER
// ==========================================

function UsageMeter({ name, metric }) {
  const percentage =
    metric.included > 0
      ? (metric.quantity / metric.included) * 100
      : metric.quantity > 0
        ? 100
        : 0;

  const exceeded = metric.quantity > metric.included;

  return (
    <div className="bp-meter">
      <div className="bp-meter-header">
        <strong>{name}</strong>

        <span className={exceeded ? "bp-warning" : ""}>
          {percentage.toFixed(1)}%
        </span>
      </div>

      <div className="bp-progress">
        <div
          className={
            exceeded ? "bp-progress-fill exceeded" : "bp-progress-fill"
          }
          style={{
            width: `${Math.min(percentage, 100)}%`,
          }}
        />
      </div>

      <div className="bp-meter-footer">
        <span>
          {metric.quantity.toLocaleString()} /{" "}
          {metric.included.toLocaleString()} {metric.unit}
        </span>

        <span>{money(metric.charge)} extra</span>
      </div>

      {exceeded && (
        <div className="bp-warning-message">
          <CircleAlert size={16} />

          <span>
            {metric.billable.toLocaleString()} additional {metric.unit} are
            subject to overage charges.
          </span>
        </div>
      )}
    </div>
  );
}

// ==========================================
// STEP-BY-STEP COMPUTATION
// ==========================================

function ComputationSteps({ invoice }) {
  const metrics = Object.entries(invoice.metricBreakdown || {});

  return (
    <div className="bp-computation">
      {/* Step 1: Subscription fee */}

      <div className="bp-step">
        <span className="bp-step-number">01</span>

        <div>
          <h4>Monthly subscription fee</h4>

          <p>
            This is the fixed amount charged for your selected subscription
            plan.
          </p>

          <strong>{money(invoice.subscription)}</strong>
        </div>
      </div>

      {/* Individual metric computations */}

      {metrics.map(([name, metric], index) => (
        <div className="bp-step" key={name}>
          <span className="bp-step-number">
            {String(index + 2).padStart(2, "0")}
          </span>

          <div>
            <h4>{name} computation</h4>

            <p>
              Total valid usage: {metric.quantity.toLocaleString()}{" "}
              {metric.unit}
            </p>

            <p>
              Included allowance: {metric.included.toLocaleString()}{" "}
              {metric.unit}
            </p>

            <div className="bp-equation">
              Billable usage = max(0, {metric.quantity.toLocaleString()} −{" "}
              {metric.included.toLocaleString()})
            </div>

            <div className="bp-equation">
              Billable usage = {metric.billable.toLocaleString()}
            </div>

            <p>
              Overage rate: ${metric.rate} per {metric.unit}
            </p>

            <div className="bp-equation">
              Usage charge = {metric.billable.toLocaleString()} × ${metric.rate}
            </div>

            <strong>Usage charge = {money(metric.charge)}</strong>
          </div>
        </div>
      ))}

      {/* Total usage charges */}

      <div className="bp-step">
        <span className="bp-step-number">
          {String(metrics.length + 2).padStart(2, "0")}
        </span>

        <div>
          <h4>Calculate total usage charges</h4>

          <p>Add the additional charges for all enabled usage metrics.</p>

          <div className="bp-equation">
            {metrics.length
              ? metrics.map(([, metric]) => money(metric.charge)).join(" + ")
              : "$0.00"}
          </div>

          <strong>{money(invoice.usageCharge)}</strong>
        </div>
      </div>

      {/* Final invoice total */}

      <div className="bp-step">
        <span className="bp-step-number">
          {String(metrics.length + 3).padStart(2, "0")}
        </span>

        <div>
          <h4>Calculate your final bill</h4>

          <p>Add the subscription fee and total additional usage charges.</p>

          <div className="bp-equation">
            {money(invoice.subscription)} + {money(invoice.usageCharge)}
          </div>

          <strong className="bp-final-amount">{money(invoice.total)}</strong>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// USAGE TRACE TABLE
// ==========================================

function UsageTrace({ records = [] }) {
  return (
    <div className="bp-table-scroll">
      <table className="bp-table">
        <thead>
          <tr>
            <th>Event ID</th>
            <th>Metric</th>
            <th>Quantity</th>
            <th>Date</th>
            <th>Treatment</th>
            <th>Explanation</th>
          </tr>
        </thead>

        <tbody>
          {records.map((record, index) => (
            <tr key={`${record.id}-${index}`}>
              <td>{record.eventId}</td>
              <td>{record.metric}</td>

              <td>{Number(record.quantity).toLocaleString()}</td>

              <td>{record.date || "—"}</td>

              <td>
                <span
                  className={
                    record.billingStatus === "Counted"
                      ? "bp-status good"
                      : "bp-status warning"
                  }
                >
                  {record.billingStatus}
                </span>
              </td>

              <td>{record.reason}</td>
            </tr>
          ))}

          {!records.length && (
            <tr>
              <td colSpan={6}>No usage records are available.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ==========================================
// PAGE 1: CUSTOMER DASHBOARD
// ==========================================

function CustomerDashboard({ customer, invoice, onNavigate }) {
  return (
    <div className="bp-stack">
      <div className="bp-stats">
        <PortalStat
          icon={Layers}
          label="Current subscription"
          value={customer.plan}
          note="Monthly billing cycle"
        />

        <PortalStat
          icon={CreditCard}
          label="Estimated bill"
          value={money(invoice.total)}
          note="Subscription and usage charges"
        />

        <PortalStat
          icon={Activity}
          label="Valid API requests"
          value={invoice.requests.toLocaleString()}
          note="After duplicate and quantity validation"
        />

        <PortalStat
          icon={CircleAlert}
          label="Additional charges"
          value={money(invoice.usageCharge)}
          note="Usage beyond included allowances"
        />
      </div>

      <div className="bp-grid">
        <Panel
          title="Your usage allowance"
          description="Monitor your recorded consumption."
        >
          {Object.entries(invoice.metricBreakdown).map(([name, metric]) => (
            <UsageMeter key={name} name={name} metric={metric} />
          ))}
        </Panel>

        <Panel
          title="Your billing summary"
          description="A transparent breakdown of your bill."
        >
          <div className="bp-summary-row">
            <span>Subscription</span>
            <strong>{money(invoice.subscription)}</strong>
          </div>

          <div className="bp-summary-row">
            <span>Additional usage</span>
            <strong>{money(invoice.usageCharge)}</strong>
          </div>

          <div className="bp-summary-total">
            <span>Estimated total</span>
            <strong>{money(invoice.total)}</strong>
          </div>

          <button
            className="bp-primary"
            onClick={() => onNavigate("Understand My Bill")}
          >
            Understand my bill
            <ArrowRight size={17} />
          </button>
        </Panel>
      </div>

      <Panel
        title="Billing integrity"
        description="See how your recorded usage is validated."
      >
        <div className="bp-integrity">
          <ShieldCheck size={30} />

          <div>
            <strong>Duplicate billing prevention</strong>

            <p>
              {invoice.duplicateCount} duplicate record(s) and{" "}
              {invoice.invalidCount} invalid quantity record(s) excluded from
              your billing calculation.
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}

// ==========================================
// PAGE 2: MY SUBSCRIPTION
// ==========================================

function MySubscription({ customer, onNavigate }) {
  return (
    <div className="bp-stack">
      <Panel
        title="Your current subscription"
        description="View your plan and compare available options."
      >
        <div className="bp-plan-grid">
          {Object.entries(plans).map(([name, plan]) => {
            const current = customer.plan === name;

            return (
              <article
                key={name}
                className={`bp-plan ${current ? "current" : ""}`}
              >
                {current && (
                  <span className="bp-status good">Current plan</span>
                )}

                <h3>{name}</h3>

                <div className="bp-plan-price">
                  {money(plan.fee)}
                  <small>/month</small>
                </div>

                {Object.entries(plan.metrics)
                  .filter(([, config]) => config.enabled)
                  .map(([metric, config]) => (
                    <div className="bp-plan-feature" key={metric}>
                      <CheckCircle2 size={16} />

                      <div>
                        <strong>{metric}</strong>

                        <small>
                          {config.included.toLocaleString()} included
                        </small>

                        <small>
                          ${config.rate} per additional {config.unit}
                        </small>
                      </div>
                    </div>
                  ))}
              </article>
            );
          })}
        </div>

        <button
          className="bp-primary"
          onClick={() => onNavigate("Bill Simulator")}
        >
          Compare estimated costs
          <Calculator size={17} />
        </button>
      </Panel>
    </div>
  );
}

// ==========================================
// PAGE 3: MY USAGE
// ==========================================

function MyUsage({ invoice }) {
  return (
    <div className="bp-stack">
      <Panel
        title="Usage consumption"
        description="Your recorded usage compared with your plan allowance."
      >
        {Object.entries(invoice.metricBreakdown).map(([name, metric]) => (
          <UsageMeter key={name} name={name} metric={metric} />
        ))}
      </Panel>

      <Panel
        title="Your usage history"
        description="See which events were counted or excluded."
      >
        <UsageTrace records={invoice.usageTrace} />
      </Panel>
    </div>
  );
}

// ==========================================
// PAGE 4: MY INVOICES
// ==========================================

function MyInvoices({ invoice, onNavigate }) {
  return (
    <Panel
      title="Your calculated invoice"
      description="Your current invoice based on available demo usage records."
    >
      <div className="bp-invoice-top">
        <div className="bp-icon">
          <FileText size={25} />
        </div>

        <div>
          <h3>{invoice.id}</h3>
          <small>{invoice.customer.name}</small>
        </div>

        <span
          className={`bp-status ${
            invoice.status === "Ready" ? "good" : "warning"
          }`}
        >
          {invoice.status}
        </span>
      </div>

      <div className="bp-summary-row">
        <span>Subscription fee</span>
        <strong>{money(invoice.subscription)}</strong>
      </div>

      {Object.entries(invoice.metricBreakdown).map(([name, metric]) => (
        <div className="bp-summary-row" key={name}>
          <span>{name} overage</span>
          <strong>{money(metric.charge)}</strong>
        </div>
      ))}

      <div className="bp-summary-total">
        <span>Invoice total</span>
        <strong>{money(invoice.total)}</strong>
      </div>

      <button
        className="bp-primary"
        onClick={() => onNavigate("Understand My Bill")}
      >
        View complete computation
        <Calculator size={18} />
      </button>
    </Panel>
  );
}

// ==========================================
// PAGE 5: UNDERSTAND MY BILL
// ==========================================

function UnderstandMyBill({ invoice }) {
  return (
    <div className="bp-stack">
      {/* Billing overview */}

      <section className="bp-bill-hero">
        <span className="bp-eyebrow">BILLING TRANSPARENCY</span>

        <h2>{money(invoice.total)}</h2>

        <p>Your calculated bill, with every charge explained.</p>

        <div className="bp-bill-bar">
          <div
            style={{
              width: `${
                invoice.total > 0
                  ? (invoice.subscription / invoice.total) * 100
                  : 0
              }%`,
            }}
          />

          <div
            style={{
              width: `${
                invoice.total > 0
                  ? (invoice.usageCharge / invoice.total) * 100
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="bp-bill-legend">
          <span>Subscription: {money(invoice.subscription)}</span>

          <span>Usage: {money(invoice.usageCharge)}</span>
        </div>
      </section>

      {/* Actual step-by-step computation */}

      <Panel
        title="Step-by-step computation"
        description="Follow the calculation performed by Bilyntra."
      >
        <ComputationSteps invoice={invoice} />
      </Panel>

      {/* Mathematical explanations */}

      <Panel
        title="Mathematical explanation"
        description="Understand the algorithms behind your bill."
      >
        <details className="bp-details">
          <summary>1. Recursive usage accumulation</summary>

          <p>
            API request quantities are added recursively after duplicate and
            invalid records are excluded.
          </p>

          <div className="bp-equation">T(0) = 0</div>

          <div className="bp-equation">T(k) = T(k − 1) + qₖ</div>

          <p>
            Each valid API usage quantity is added to the previous accumulated
            total.
          </p>

          <strong>
            Total API requests: {invoice.requests.toLocaleString()}
          </strong>
        </details>

        <details className="bp-details">
          <summary>2. Mathematical induction</summary>

          <p>The API billing formula is:</p>

          <div className="bp-equation">B(n) = F + r × max(0, n − I)</div>

          <p>F = Fixed monthly subscription fee</p>
          <p>r = Additional usage rate</p>
          <p>n = Total valid API requests</p>
          <p>I = Included API request allowance</p>

          <p>
            Base case: at the included allowance, the bill equals the monthly
            fee when considering API usage alone.
          </p>

          <div className="bp-equation">B(I) = F</div>

          <p>
            Once the included allowance is reached, each additional API request
            increases the bill by the overage rate.
          </p>

          <div className="bp-equation">B(k + 1) = B(k) + r, for k ≥ I</div>
        </details>

        <details className="bp-details">
          <summary>3. Multi-metric billing formula</summary>

          <p>
            Every enabled metric is calculated separately. The resulting usage
            charges are then added to the fixed subscription fee.
          </p>

          <div className="bp-equation">
            Total = Fixed fee + Σ Metric charges
          </div>

          <div className="bp-equation">
            Metric charge = Rate × max(0, Usage − Allowance)
          </div>
        </details>

        <details className="bp-details">
          <summary>4. Fundamental Counting Principle</summary>

          <p>
            Possible subscription configurations depend on the number of
            available plans, billing cycles, and payment methods.
          </p>

          <div className="bp-equation">
            N = Plans × Cycles × Payment methods
          </div>

          <div className="bp-equation">
            3 × 1 × 3 = 9 possible configurations
          </div>

          <p>
            Compatibility restrictions can reduce the number of valid
            combinations. Payment methods are demonstration options only.
          </p>
        </details>
      </Panel>

      {/* Audit trail */}

      <Panel
        title="Computation audit trail"
        description="Every record and its billing treatment."
      >
        <UsageTrace records={invoice.usageTrace} />
      </Panel>
    </div>
  );
}

// ==========================================
// PAGE 6: INTERACTIVE BILL SIMULATOR
// ==========================================

function BillSimulator({ customer, invoice }) {
  const [selectedPlan, setSelectedPlan] = useState(customer.plan);

  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(
      ["API requests", "Storage (GB)", "Transactions"].map((metric) => [
        metric,
        String(invoice.metricBreakdown?.[metric]?.quantity || 0),
      ]),
    ),
  );

  const currentPlan = plans[selectedPlan];

  const enabledMetrics = Object.entries(currentPlan.metrics).filter(
    ([, config]) => config.enabled,
  );

  const invalidInput = enabledMetrics.some(([metric]) => {
    const value = quantities[metric] ?? "0";
    const number = Number(value);

    return value.trim() === "" || !Number.isSafeInteger(number) || number < 0;
  });

  // Create temporary records for simulation only.

  const simulatedRecords = enabledMetrics.map(([metric], index) => ({
    id: `SIM-${index}`,
    eventId: `SIM-EVENT-${index}`,
    customerId: customer.id,
    metric,
    quantity: Number(quantities[metric] || 0),
  }));

  // Reuse the actual billing engine.

  const simulatedInvoice = invalidInput
    ? null
    : buildInvoice(
        {
          ...customer,
          plan: selectedPlan,
        },
        simulatedRecords,
      );

  function updateQuantity(metric, value) {
    setQuantities((previous) => ({
      ...previous,
      [metric]: value,
    }));
  }

  return (
    <div className="bp-stack">
      <Panel
        title="What-if Billing Simulator"
        description="Experiment with usage without changing your actual invoice."
      >
        <div className="bp-form">
          <label>
            Subscription plan
            <select
              value={selectedPlan}
              onChange={(event) => setSelectedPlan(event.target.value)}
            >
              {Object.keys(plans).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          {enabledMetrics.map(([name, config]) => (
            <label key={name}>
              Expected {name}
              <input
                type="number"
                min="0"
                step="1"
                max={Number.MAX_SAFE_INTEGER}
                value={quantities[name] ?? "0"}
                onChange={(event) => updateQuantity(name, event.target.value)}
              />
              <small>
                {config.included.toLocaleString()} included · ${config.rate} per
                additional unit
              </small>
            </label>
          ))}
        </div>

        {invalidInput && (
          <p className="bp-warning" role="alert">
            Enter valid non-negative whole-number quantities.
          </p>
        )}
      </Panel>

      {/* Simulation results */}

      {simulatedInvoice && (
        <>
          <div className="bp-stats">
            <PortalStat
              icon={Layers}
              label="Subscription fee"
              value={money(simulatedInvoice.subscription)}
              note={selectedPlan}
            />

            <PortalStat
              icon={Activity}
              label="Additional usage charges"
              value={money(simulatedInvoice.usageCharge)}
              note="Calculated overage"
            />

            <PortalStat
              icon={Calculator}
              label="Estimated total"
              value={money(simulatedInvoice.total)}
              note="Simulation only"
            />
          </div>

          <Panel
            title="Live computation"
            description="The calculation updates as you change your inputs."
          >
            <ComputationSteps invoice={simulatedInvoice} />
          </Panel>
        </>
      )}
    </div>
  );
}

// ==========================================
// MAIN CUSTOMER PORTAL
// ==========================================

export default function CustomerPortal({ customer, invoice, onLogout }) {
  const [page, setPage] = useState("Overview");

  if (!customer || !invoice) {
    return (
      <div className="bp-access">
        <div className="bp-access-card">
          <h2>Customer information unavailable</h2>

          <button className="bp-primary" onClick={onLogout}>
            Return to sign in
          </button>
        </div>
      </div>
    );
  }

  const initials = customer.name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  function renderPage() {
    switch (page) {
      case "Overview":
        return (
          <CustomerDashboard
            customer={customer}
            invoice={invoice}
            onNavigate={setPage}
          />
        );

      case "My Subscription":
        return <MySubscription customer={customer} onNavigate={setPage} />;

      case "My Usage":
        return <MyUsage invoice={invoice} />;

      case "My Invoices":
        return <MyInvoices invoice={invoice} onNavigate={setPage} />;

      case "Understand My Bill":
        return <UnderstandMyBill invoice={invoice} />;

      case "Bill Simulator":
        return <BillSimulator customer={customer} invoice={invoice} />;

      default:
        return <p>Page not found.</p>;
    }
  }

  return (
    <div className="bp-layout">
      {/* Customer sidebar */}

      <aside className="bp-sidebar">
        <button className="bp-brand" onClick={() => setPage("Overview")}>
          <img src="/bilyntra-icon.webp" alt="Bilyntra logo" />

          <div>
            <h2>Bilyntra</h2>
            <small>CUSTOMER PORTAL</small>
          </div>
        </button>

        <span className="bp-eyebrow">MY WORKSPACE</span>

        <nav aria-label="Customer navigation">
          {navigation.map(([label, Icon]) => (
            <button
              key={label}
              className={`bp-nav ${page === label ? "active" : ""}`}
              aria-current={page === label ? "page" : undefined}
              onClick={() => setPage(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Customer profile and logout */}

        <div className="bp-sidebar-footer">
          <div className="bp-profile">
            <span className="bp-avatar">{initials}</span>

            <div>
              <strong>{customer.name}</strong>
              <small>Customer account</small>
            </div>
          </div>

          <button className="bp-nav" onClick={onLogout}>
            <LogOut size={18} />
            Switch workspace
          </button>
        </div>
      </aside>

      {/* Main workspace */}

      <main className="bp-main">
        <header className="bp-topbar">
          <span>Customer workspace / {page}</span>

          <span className="bp-status good">{customer.plan} plan</span>
        </header>

        <section className="bp-content">
          <div className="bp-page-heading">
            <span className="bp-eyebrow">PERSONAL BILLING</span>

            <h1>
              {page === "Overview" ? `Good day, ${customer.name}.` : page}
            </h1>

            <p>
              Manage your subscription and understand your billing with
              confidence.
            </p>
          </div>

          {renderPage()}

          <footer className="bp-footer">
            Bilyntra · Intelligent Billing · Demo workspace
          </footer>
        </section>
      </main>
    </div>
  );
}
