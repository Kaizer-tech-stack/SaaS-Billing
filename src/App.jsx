import { useMemo, useState, useEffect, useRef } from "react";

import {
  Activity,
  BarChart3,
  CheckCircle2,
  CircleAlert,
  FileText,
  LayoutDashboard,
  Users,
  X,
  FlaskConical,
  LogOut,
} from "lucide-react";

// ==========================================
// DATA
// ==========================================

import { seedCustomers, seedUsage } from "./data/seedData";
import { plans } from "./data/plans";

// ==========================================
// SERVICES
// ==========================================

import {
  generateInvoices,
  findDuplicates,
  buildInvoice,
} from "./services/billingService";

// ==========================================
// UTILITIES
// ==========================================

import { money } from "./utils/formatters";

// ==========================================
// ADMIN LAYOUT
// ==========================================

import Sidebar from "./components/layout/Sidebar";
import Navbar from "./components/layout/Navbar";
import PageHeader from "./components/layout/PageHeader";

// ==========================================
// ADMIN PAGES
// ==========================================

import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import UsageRecords from "./pages/UsageRecords";
import Invoices from "./pages/Invoices";
import Reports from "./pages/Reports";
import AlgorithmLab from "./pages/AlgorithmLab";

// ==========================================
// CUSTOMER AND AUTHENTICATION PAGES
// ==========================================

import AuthPage from "./pages/auth/AuthPage";
import CustomerPortal from "./pages/customer/CustomerPortal";

// ==========================================
// MODALS
// ==========================================

import RecordModal from "./components/modals/RecordModal";

// ==========================================
// LOCAL STORAGE KEYS
// ==========================================

const CUSTOMERS_KEY = "bilyntra-customers";
const USAGE_KEY = "bilyntra-usage";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function loadStoredData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);

    if (!saved) {
      return fallback;
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : fallback;
  } catch (error) {
    console.warn("Unable to load saved data:", error);

    return fallback;
  }
}

function normalizeEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function normalizeEventId(eventId) {
  return String(eventId ?? "")
    .trim()
    .toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function generateCustomerId(customers) {
  const nextId =
    Math.max(
      1000,
      ...customers.map(
        (customer) => Number(String(customer.id).replace("CUS-", "")) || 0,
      ),
    ) + 1;

  return `CUS-${nextId}`;
}

function generateUsageId(records) {
  const nextId =
    Math.max(
      0,
      ...records.map(
        (record) => Number(String(record.id).replace("USG-", "")) || 0,
      ),
    ) + 1;

  return `USG-${String(nextId).padStart(4, "0")}`;
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  // ========================================
  // WORKSPACE STATE
  // ========================================

  const [workspace, setWorkspace] = useState(null);

  // ========================================
  // ADMIN APPLICATION STATE
  // ========================================

  const [page, setPage] = useState("Dashboard");

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // ========================================
  // PERSISTENT APPLICATION DATA
  // ========================================

  const [customers, setCustomers] = useState(() =>
    loadStoredData(CUSTOMERS_KEY, seedCustomers),
  );

  const [usage, setUsage] = useState(() =>
    loadStoredData(USAGE_KEY, seedUsage),
  );

  // ========================================
  // SEARCH AND FILTER STATE
  // ========================================

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [usageFilter, setUsageFilter] = useState("All");

  // ========================================
  // MODAL STATE
  // ========================================

  const [modal, setModal] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [selectedUsage, setSelectedUsage] = useState(null);

  // ========================================
  // TOAST NOTIFICATION STATE
  // ========================================

  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);

  // ========================================
  // SAVE CUSTOMERS
  // ========================================

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    } catch (error) {
      console.warn("Unable to save customers:", error);
    }
  }, [customers]);

  // ========================================
  // SAVE USAGE RECORDS
  // ========================================

  useEffect(() => {
    try {
      localStorage.setItem(USAGE_KEY, JSON.stringify(usage));
    } catch (error) {
      console.warn("Unable to save usage records:", error);
    }
  }, [usage]);

  // ========================================
  // CLEAN UP NOTIFICATION TIMER
  // ========================================

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  // ========================================
  // AUTOMATIC INVOICE GENERATION
  // ========================================

  const invoices = useMemo(
    () => generateInvoices(customers, usage),
    [customers, usage],
  );

  // ========================================
  // DUPLICATE DETECTION
  // ========================================

  const duplicates = useMemo(() => findDuplicates(usage), [usage]);

  // ========================================
  // TOTAL REVENUE
  // ========================================

  const revenue = invoices.reduce((sum, invoice) => sum + invoice.total, 0);

  // ========================================
  // NOTIFICATION HANDLER
  // ========================================

  const notify = (message, type = "success") => {
    window.clearTimeout(toastTimer.current);

    setToast({
      message,
      type,
    });

    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    setModal("");
    setSelectedCustomer(null);
    setSelectedUsage(null);
  };

  // ========================================
  // DEMO LOGIN
  // ========================================

  const handleLogin = (account) => {
    if (account.role === "admin") {
      setPage("Dashboard");
      setSearch("");
      setFilter("All");
      setUsageFilter("All");
      setWorkspace({ role: "admin" });
      return;
    }

    if (account.role === "customer") {
      const customerExists = customers.some(
        (customer) => customer.id === account.customerId,
      );

      if (!customerExists) {
        return;
      }

      setWorkspace({
        role: "customer",
        customerId: account.customerId,
      });
    }
  };

  // ========================================
  // LOGOUT / SWITCH WORKSPACE
  // ========================================

  const handleLogout = () => {
    closeModal();

    setWorkspace(null);
    setPage("Dashboard");
    setSearch("");
    setFilter("All");
    setUsageFilter("All");
    setIsMobileSidebarOpen(false);

    window.clearTimeout(toastTimer.current);
    setToast(null);
  };

  // ========================================
  // CUSTOMER SELF-REGISTRATION
  // ========================================

  const registerCustomer = (details) => {
    const name = String(details.name ?? "").trim();

    const email = normalizeEmail(details.email);

    const selectedPlan = details.plan;

    // Required field validation

    if (!name || !email) {
      return {
        success: false,
        message: "Please complete all required fields.",
      };
    }

    // Company name validation

    if (name.length > 100) {
      return {
        success: false,
        message: "Company name is too long.",
      };
    }

    // Email validation

    if (!isValidEmail(email) || email.length > 254) {
      return {
        success: false,
        message: "Please enter a valid email address.",
      };
    }

    // Subscription validation

    if (!Object.hasOwn(plans, selectedPlan)) {
      return {
        success: false,
        message: "Please select a valid subscription plan.",
      };
    }

    // Duplicate email validation

    const emailExists = customers.some(
      (customer) => normalizeEmail(customer.email) === email,
    );

    if (emailExists) {
      return {
        success: false,
        message: "An account with this email already exists.",
      };
    }

    // Generate new customer record

    const newCustomer = {
      id: generateCustomerId(customers),
      name,
      email,
      plan: selectedPlan,
      status: "Active",
    };

    // Add customer to the shared application data

    setCustomers((previous) => [...previous, newCustomer]);

    // Automatically access the customer workspace

    setWorkspace({
      role: "customer",
      customerId: newCustomer.id,
    });

    return {
      success: true,
      customer: newCustomer,
    };
  };

  // ========================================
  // ADMIN: ADD CUSTOMER
  // ========================================

  const addCustomer = (e) => {
    e.preventDefault();

    const data = new FormData(e.currentTarget);

    const name = String(data.get("name") ?? "").trim();

    const email = normalizeEmail(data.get("email"));

    const selectedPlan = data.get("plan");

    if (!name || !isValidEmail(email)) {
      notify("Please enter a valid company name and email.", "error");

      return;
    }

    if (!Object.hasOwn(plans, selectedPlan)) {
      notify("Please select a valid plan.", "error");

      return;
    }

    const emailExists = customers.some(
      (customer) => normalizeEmail(customer.email) === email,
    );

    if (emailExists) {
      notify("A customer with this email already exists.", "error");

      return;
    }

    setCustomers((previous) => [
      ...previous,
      {
        id: generateCustomerId(previous),
        name,
        email,
        plan: selectedPlan,
        status: "Active",
      },
    ]);

    closeModal();

    notify("Customer added successfully.");
  };

  // ========================================
  // ADMIN: OPEN CUSTOMER EDIT MODAL
  // ========================================

  const editCustomer = (customer) => {
    setSelectedCustomer(customer);
    setModal("customer");
  };

  // ========================================
  // ADMIN: UPDATE CUSTOMER
  // ========================================

  const updateCustomer = (e) => {
    e.preventDefault();

    if (!selectedCustomer) {
      return;
    }

    const data = new FormData(e.currentTarget);

    const name = String(data.get("name") ?? "").trim();

    const email = normalizeEmail(data.get("email"));

    const selectedPlan = data.get("plan");

    const status = data.get("status");

    if (!name || !isValidEmail(email)) {
      notify("Please enter a valid company name and email.", "error");

      return;
    }

    if (!Object.hasOwn(plans, selectedPlan)) {
      notify("Please select a valid plan.", "error");

      return;
    }

    if (!["Active", "Past due"].includes(status)) {
      notify("Invalid customer status.", "error");

      return;
    }

    const emailExists = customers.some(
      (customer) =>
        customer.id !== selectedCustomer.id &&
        normalizeEmail(customer.email) === email,
    );

    if (emailExists) {
      notify("This email is already used by another customer.", "error");

      return;
    }

    setCustomers((previous) =>
      previous.map((customer) =>
        customer.id === selectedCustomer.id
          ? {
              ...customer,
              name,
              email,
              plan: selectedPlan,
              status,
            }
          : customer,
      ),
    );

    closeModal();

    notify("Customer updated successfully.");
  };

  // ========================================
  // USAGE FORM VALIDATION
  // ========================================

  const validateUsage = (data, excludedId = null) => {
    const eventId = String(data.get("eventId") ?? "").trim();

    const customerId = data.get("customerId");

    const metric = data.get("metric");

    const rawQuantity = String(data.get("quantity") ?? "").trim();

    const quantity = Number(rawQuantity);

    const date = data.get("date");

    if (!eventId) {
      return {
        success: false,
        message: "Event ID is required.",
      };
    }

    if (!customers.some((customer) => customer.id === customerId)) {
      return {
        success: false,
        message: "Please select a valid customer.",
      };
    }

    if (!["API requests", "Storage (GB)", "Transactions"].includes(metric)) {
      return {
        success: false,
        message: "Please select a valid usage metric.",
      };
    }

    if (rawQuantity === "" || !Number.isSafeInteger(quantity) || quantity < 1) {
      return {
        success: false,
        message: "Quantity must be a positive whole number.",
      };
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return {
        success: false,
        message: "Please select a valid date.",
      };
    }

    const duplicate = usage.some(
      (record) =>
        record.id !== excludedId &&
        normalizeEventId(record.eventId) === normalizeEventId(eventId),
    );

    if (duplicate) {
      return {
        success: false,
        message: "Duplicate event ID. Use a unique event ID.",
      };
    }

    return {
      success: true,
      record: {
        eventId,
        customerId,
        metric,
        quantity,
        date,
      },
    };
  };

  // ========================================
  // ADMIN: ADD USAGE RECORD
  // ========================================

  const addUsage = (e) => {
    e.preventDefault();

    const data = new FormData(e.currentTarget);

    const result = validateUsage(data);

    if (!result.success) {
      notify(result.message, "error");

      return;
    }

    setUsage((previous) => [
      ...previous,
      {
        id: generateUsageId(previous),
        ...result.record,
      },
    ]);

    closeModal();

    notify("Usage record saved successfully.");
  };

  // ========================================
  // ADMIN: EDIT USAGE RECORD
  // ========================================

  const editUsage = (record) => {
    setSelectedUsage(record);
    setModal("usage");
  };

  // ========================================
  // ADMIN: VIEW USAGE RECORD
  // ========================================

  const viewUsage = (record) => {
    setSelectedUsage(record);
    setModal("viewUsage");
  };

  // ========================================
  // ADMIN: UPDATE USAGE RECORD
  // ========================================

  const updateUsage = (e) => {
    e.preventDefault();

    if (!selectedUsage) {
      return;
    }

    const data = new FormData(e.currentTarget);

    const result = validateUsage(data, selectedUsage.id);

    if (!result.success) {
      notify(result.message, "error");

      return;
    }

    setUsage((previous) =>
      previous.map((record) =>
        record.id === selectedUsage.id
          ? {
              ...record,
              ...result.record,
            }
          : record,
      ),
    );

    closeModal();

    notify("Usage record updated successfully.");
  };

  // ========================================
  // ADMIN NAVIGATION
  // ========================================

  const nav = [
    ["Dashboard", LayoutDashboard],
    ["Customers", Users],
    ["Usage Records", Activity],
    ["Invoices", FileText],
    ["Reports", BarChart3],
    ["Algorithm Lab", FlaskConical],
  ];

  const handleNavigation = (nextPage) => {
    setPage(nextPage);
    setSearch("");
    setFilter("All");
    setUsageFilter("All");
    setIsMobileSidebarOpen(false);
  };

  // ========================================
  // CUSTOMER FILTERING
  // ========================================

  const filteredCustomers = customers.filter(
    (customer) =>
      `${customer.name} ${customer.email} ${customer.id}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All" || customer.status === filter),
  );

  // ========================================
  // USAGE FILTERING
  // ========================================

  const filteredUsage = usage.filter((record) => {
    const customerName =
      customers.find((customer) => customer.id === record.customerId)?.name ||
      "";

    return `
      ${record.id}
      ${record.eventId}
      ${customerName}
      ${record.metric}
    `
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  const displayedUsage = filteredUsage.filter((record) => {
    if (usageFilter === "Duplicates") {
      return duplicates.some((duplicate) => duplicate.id === record.id);
    }

    return true;
  });

  // ========================================
  // ADMIN: VERIFY INVOICE
  // ========================================

  const verifyInvoice = (invoice) => {
    try {
      const recalculated = buildInvoice(invoice.customer, usage);

      const isValid = Math.abs(recalculated.total - invoice.total) < 0.000001;

      if (isValid) {
        notify(
          `${invoice.id}: verified total is ${money(recalculated.total)}.`,
        );
      } else {
        notify(`${invoice.id}: calculation mismatch detected.`, "error");
      }
    } catch (error) {
      notify(error.message || "Invoice verification failed.", "error");
    }
  };

  // ========================================
  // DASHBOARD CARD NAVIGATION
  // ========================================

  const handleDashboardCardClick = (destination) => {
    setSearch("");

    setFilter(destination === "Customers" ? "Active" : "All");

    setUsageFilter(destination === "Duplicates" ? "Duplicates" : "All");

    setPage(destination === "Duplicates" ? "Usage Records" : destination);

    setIsMobileSidebarOpen(false);
  };

  // ========================================
  // ADMIN PAGE RENDERING
  // ========================================

  const renderPage = () => {
    switch (page) {
      case "Dashboard":
        return (
          <Dashboard
            invoices={invoices}
            customers={customers}
            usage={usage}
            duplicates={duplicates}
            revenue={revenue}
            onVerify={verifyInvoice}
            onCardClick={handleDashboardCardClick}
          />
        );

      case "Customers":
        return (
          <Customers
            customers={filteredCustomers}
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            onEditCustomer={editCustomer}
          />
        );

      case "Usage Records":
        return (
          <UsageRecords
            usage={displayedUsage}
            customers={customers}
            duplicates={duplicates}
            search={search}
            setSearch={setSearch}
            usageFilter={usageFilter}
            setUsageFilter={setUsageFilter}
            onEditUsage={editUsage}
            onViewUsage={viewUsage}
          />
        );

      case "Invoices":
        return (
          <Invoices
            invoices={invoices.filter((invoice) =>
              `${invoice.id} ${invoice.customer.name}`
                .toLowerCase()
                .includes(search.toLowerCase()),
            )}
            search={search}
            setSearch={setSearch}
            onVerify={verifyInvoice}
          />
        );

      case "Reports":
        return (
          <Reports
            invoices={invoices}
            customers={customers}
            usage={usage}
            duplicates={duplicates}
            revenue={revenue}
          />
        );

      case "Algorithm Lab":
        return <AlgorithmLab customers={customers} usage={usage} />;

      default:
        return <div>Page not found.</div>;
    }
  };

  // ========================================
  // LOGIN AND REGISTRATION PAGE
  // ========================================

  if (!workspace) {
    return (
      <AuthPage
        customers={customers}
        onLogin={handleLogin}
        onRegister={registerCustomer}
      />
    );
  }

  // ========================================
  // CUSTOMER WORKSPACE
  // ========================================

  if (workspace.role === "customer") {
    const currentCustomer = customers.find(
      (customer) => customer.id === workspace.customerId,
    );

    const currentInvoice = invoices.find(
      (invoice) => invoice.customer.id === workspace.customerId,
    );

    return (
      <CustomerPortal
        key={workspace.customerId}
        customer={currentCustomer}
        invoice={currentInvoice}
        onLogout={handleLogout}
      />
    );
  }

  // ========================================
  // INVALID WORKSPACE
  // ========================================

  if (workspace.role !== "admin") {
    return (
      <div className="auth-layout">
        <section className="auth-card">
          <h2>Access denied</h2>

          <button type="button" className="auth-primary" onClick={handleLogout}>
            Return to sign in
          </button>
        </section>
      </div>
    );
  }

  // ========================================
  // ADMIN WORKSPACE
  // ========================================

  return (
    <div className="layout">
      <Sidebar
        page={page}
        setPage={handleNavigation}
        nav={nav}
        duplicates={duplicates}
        isMobileSidebarOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {isMobileSidebarOpen && (
        <button
          className="sidebar-overlay"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <main className="main">
        <Navbar
          page={page}
          duplicates={duplicates}
          onMenuClick={() => setIsMobileSidebarOpen((previous) => !previous)}
          isMobileSidebarOpen={isMobileSidebarOpen}
        />

        <section className="content">
          {/* Workspace switch */}

          <div className="bp-admin-switch">
            <button
              type="button"
              className="bp-switch-button"
              onClick={handleLogout}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <LogOut size={15} />
              Switch workspace
            </button>
          </div>

          {/* Admin page header */}

          <PageHeader
            page={page}
            onAddCustomer={() => {
              setSelectedCustomer(null);
              setModal("customer");
            }}
            onAddUsage={() => {
              setSelectedUsage(null);
              setModal("usage");
            }}
          />

          {/* Selected admin page */}

          {renderPage()}
        </section>
      </main>

      {/* Toast notification */}

      {toast && (
        <div
          className="toast"
          role={toast.type === "error" ? "alert" : "status"}
          style={
            toast.type === "error"
              ? {
                  background: "#512c2b",
                  borderColor: "#984d45",
                }
              : undefined
          }
        >
          {toast.type === "error" ? (
            <CircleAlert size={17} style={{ color: "#ffb4b4" }} />
          ) : (
            <CheckCircle2 size={17} />
          )}

          <span>{toast.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              window.clearTimeout(toastTimer.current);

              setToast(null);
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Customer and usage modal */}

      {modal && (
        <RecordModal
          modal={modal}
          customers={customers}
          selectedCustomer={selectedCustomer}
          selectedUsage={selectedUsage}
          onClose={closeModal}
          onAddCustomer={addCustomer}
          onUpdateCustomer={updateCustomer}
          onAddUsage={addUsage}
          onUpdateUsage={updateUsage}
        />
      )}
    </div>
  );
}

export default App;
