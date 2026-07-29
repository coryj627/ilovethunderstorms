"use client";

import { useMemo, useRef, useState } from "react";

const initialValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  topic: "",
  state: "",
  message: "",
  consent: false
};

const topicOptions = ["Story submission", "Sponsorship", "Media request", "Product question"];

const validate = (values) => {
  const nextErrors = {};

  if (!values.firstName.trim()) {
    nextErrors.firstName = "Enter your first name.";
  }

  if (!values.lastName.trim()) {
    nextErrors.lastName = "Enter your last name.";
  }

  if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    nextErrors.email = "Enter a valid email address.";
  }

  if (!values.topic.trim()) {
    nextErrors.topic = "Select a topic.";
  }

  if (!/^[a-z]{2}$/i.test(values.state.trim())) {
    nextErrors.state = "Use a 2-letter U.S. state abbreviation.";
  }

  if (values.message.trim().length < 20) {
    nextErrors.message = "Message must be at least 20 characters.";
  }

  if (!values.consent) {
    nextErrors.consent = "Confirm that you understand this is a demo form.";
  }

  return nextErrors;
};

export default function OutreachForm() {
  const summaryRef = useRef(null);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errorEntries = useMemo(() => Object.entries(errors), [errors]);

  const updateValue = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }

      const nextErrors = { ...prev };
      delete nextErrors[field];
      return nextErrors;
    });
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    setSubmitted(true);
  };

  const onReset = () => {
    setValues(initialValues);
    setErrors({});
    setSubmitted(false);
  };

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Say hello</p>
        <h1>Outreach and contact form</h1>
        <p>
          Send us your favorite thunderstorm story, media inquiry, or partnership idea. Form submission is demo-only
          and redirects to a confirmation page without storing any data.
        </p>
      </header>

      {submitted ? (
        <section className="panel card" aria-live="polite">
          <h2>Message received ⚡</h2>
          <p>
            Our servers processed it for exactly 0.003 seconds before a precision lightning strike hit the data center
            and your words were returned to the atmosphere. Gone. Beautifully gone.
          </p>
          <p className="hint">No data was stored, transmitted, or harmed in the making of this confirmation.</p>
          <div className="inline-actions">
            <button type="button" className="secondary" onClick={onReset}>
              Send another
            </button>
          </div>
        </section>
      ) : (
      <section className="panel card" aria-labelledby="outreach-form-title">
        <h2 id="outreach-form-title">Contact details</h2>

        {errorEntries.length > 0 ? (
          <div className="error-summary" tabIndex="-1" ref={summaryRef}>
            <h2>Please fix the following:</h2>
            <ul>
              {errorEntries.map(([key, message]) => (
                <li key={key}>
                  <a href={`#${key}`}>{message}</a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form noValidate onSubmit={onSubmit} onReset={onReset}>
          <div className="grid grid-3">
            <div className="field">
              <label htmlFor="firstName">First name</label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                value={values.firstName}
                onChange={(event) => updateValue("firstName", event.target.value)}
                aria-invalid={errors.firstName ? "true" : undefined}
                aria-describedby={errors.firstName ? "firstNameError" : undefined}
              />
              {errors.firstName ? (
                <p id="firstNameError" className="error">
                  {errors.firstName}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                value={values.lastName}
                onChange={(event) => updateValue("lastName", event.target.value)}
                aria-invalid={errors.lastName ? "true" : undefined}
                aria-describedby={errors.lastName ? "lastNameError" : undefined}
              />
              {errors.lastName ? (
                <p id="lastNameError" className="error">
                  {errors.lastName}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={values.email}
                onChange={(event) => updateValue("email", event.target.value)}
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={errors.email ? "emailError" : undefined}
              />
              {errors.email ? (
                <p id="emailError" className="error">
                  {errors.email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-3">
            <div className="field">
              <label htmlFor="phone">Phone (optional)</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={values.phone}
                onChange={(event) => updateValue("phone", event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="topic">Topic</label>
              <select
                id="topic"
                name="topic"
                value={values.topic}
                onChange={(event) => updateValue("topic", event.target.value)}
                aria-invalid={errors.topic ? "true" : undefined}
                aria-describedby={errors.topic ? "topicError" : undefined}
              >
                <option value="">Select one</option>
                {topicOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.topic ? (
                <p id="topicError" className="error">
                  {errors.topic}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="state">State</label>
              <input
                id="state"
                name="state"
                type="text"
                maxLength={2}
                value={values.state}
                onChange={(event) => updateValue("state", event.target.value.toUpperCase())}
                aria-describedby={errors.state ? "stateHint stateError" : "stateHint"}
                aria-invalid={errors.state ? "true" : undefined}
              />
              <p id="stateHint" className="hint">
                Use 2-letter abbreviation, for example TX.
              </p>
              {errors.state ? (
                <p id="stateError" className="error">
                  {errors.state}
                </p>
              ) : null}
            </div>
          </div>

          <div className="field">
            <label htmlFor="message">Message</label>
            <textarea
              id="message"
              name="message"
              minLength={20}
              maxLength={1000}
              value={values.message}
              onChange={(event) => updateValue("message", event.target.value)}
              aria-describedby={errors.message ? "messageHint messageError" : "messageHint"}
              aria-invalid={errors.message ? "true" : undefined}
            />
            <p id="messageHint" className="hint">
              Minimum 20 characters so we can understand your request.
            </p>
            {errors.message ? (
              <p id="messageError" className="error">
                {errors.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="consent">
              <input
                id="consent"
                name="consent"
                type="checkbox"
                checked={values.consent}
                onChange={(event) => updateValue("consent", event.target.checked)}
                aria-describedby={errors.consent ? "consentError" : undefined}
                aria-invalid={errors.consent ? "true" : undefined}
              />
              I understand this is a demo form and no submitted data is stored.
            </label>
            {errors.consent ? (
              <p id="consentError" className="error">
                {errors.consent}
              </p>
            ) : null}
          </div>

          <div className="inline-actions">
            <button className="primary" type="submit">
              Submit outreach form
            </button>
            <button className="secondary" type="reset">
              Clear
            </button>
          </div>
        </form>
      </section>
      )}
    </>
  );
}
