import { useState } from "react";
import {
  ShieldCheck,
  UserRound,
  Mail,
  Building2,
  Layers,
  ArrowRight,
  CircleAlert,
} from "lucide-react";

import { plans } from "../../data/plans";
import { money } from "../../utils/formatters";

export default function AuthPage({ customers, onLogin, onRegister }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("Starter");
  const [error, setError] = useState("");

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  function handleLogin(event) {
    event.preventDefault();
    setError("");

    const matches = customers.filter(
      (customer) =>
        customer.email.trim().toLowerCase() === email.trim().toLowerCase(),
    );

    if (matches.length === 0) {
      setError("No account found. Please register first.");
      return;
    }

    if (matches.length > 1) {
      setError("Multiple accounts use this email. Contact the administrator.");
      return;
    }

    onLogin({
      role: "customer",
      customerId: matches[0].id,
    });
  }

  function handleRegister(event) {
    event.preventDefault();
    setError("");

    if (!name.trim() || !email.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    const result = onRegister({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      plan,
    });

    if (!result.success) {
      setError(result.message);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-card">
        {/* Branding */}

        <div className="auth-brand">
          <img src="/bilyntra-icon.webp" alt="Bilyntra logo" />

          <div>
            <h2>Bilyntra</h2>
            <small>INTELLIGENT BILLING</small>
          </div>
        </div>

        {/* Authentication tabs */}

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => changeMode("login")}
          >
            Sign in
          </button>

          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => changeMode("register")}
          >
            Create account
          </button>
        </div>

        {/* Page heading */}

        <div className="auth-heading">
          <span>CUSTOMER ACCESS</span>

          <h1>{mode === "login" ? "Welcome back." : "Create your account."}</h1>

          <p>
            {mode === "login"
              ? "Access your subscription, usage and billing information."
              : "Choose your subscription and start managing your billing."}
          </p>
        </div>

        {/* Error notification */}

        {error && (
          <div className="auth-error" role="alert">
            <CircleAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Authentication form */}

        <form
          className="auth-form"
          onSubmit={mode === "login" ? handleLogin : handleRegister}
        >
          {mode === "register" && (
            <label>
              Company name
              <div className="auth-input">
                <Building2 size={18} />

                <input
                  type="text"
                  placeholder="Enter your company name"
                  value={name}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
            </label>
          )}

          <label>
            Billing email
            <div className="auth-input">
              <Mail size={18} />

              <input
                type="email"
                placeholder="name@company.com"
                value={email}
                maxLength={254}
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
          </label>

          {/* Subscription selection */}

          {mode === "register" && (
            <>
              <label>
                Subscription plan
                <div className="auth-input">
                  <Layers size={18} />

                  <select
                    value={plan}
                    onChange={(event) => setPlan(event.target.value)}
                  >
                    {Object.entries(plans).map(([name, config]) => (
                      <option key={name} value={name}>
                        {name} — {money(config.fee)}/month
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              {/* Selected plan preview */}

              <div className="auth-plan-preview">
                <span>Selected subscription</span>

                <h3>{plan}</h3>

                <strong>
                  {money(plans[plan].fee)}
                  <small> / month</small>
                </strong>

                {Object.entries(plans[plan].metrics)
                  .filter(([, metric]) => metric.enabled)
                  .map(([name, metric]) => (
                    <p key={name}>
                      {name}: {metric.included.toLocaleString()} included
                    </p>
                  ))}
              </div>
            </>
          )}

          {/* Submit button */}

          <button type="submit" className="auth-primary">
            <UserRound size={18} />

            {mode === "login"
              ? "Access demo account"
              : "Create customer account"}

            <ArrowRight size={17} />
          </button>
        </form>

        {/* Switch authentication mode */}

        <div className="auth-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            type="button"
            onClick={() => changeMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Register now" : "Sign in"}
          </button>
        </div>

        {/* Administrator access */}

        <div className="auth-divider">
          <span>ADMINISTRATOR</span>
        </div>

        <button
          type="button"
          className="auth-admin"
          onClick={() => onLogin({ role: "admin" })}
        >
          <ShieldCheck size={19} />
          Enter admin demo workspace
        </button>

        <p className="auth-disclaimer">
          Demonstration mode only. Accounts are stored in this browser. Identity
          verification and real payment processing are not enabled. Use
          fictional account information only.
        </p>
      </section>
    </div>
  );
}
