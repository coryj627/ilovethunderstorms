"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const initialValues = {
  firstName: "",
  email: "",
  topic: "Story submission",
  message: ""
};

const topicOptions = ["Story submission", "Media request", "Sponsorship", "Product question"];

const validate = (values) => {
  const nextErrors = {};

  if (!values.firstName.trim()) {
    nextErrors.firstName = "Enter your first name.";
  }

  if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    nextErrors.email = "Enter a valid email address.";
  }

  if (!values.topic.trim()) {
    nextErrors.topic = "Select a topic.";
  }

  if (values.message.trim().length < 20) {
    nextErrors.message = "Message must be at least 20 characters.";
  }

  return nextErrors;
};

export default function StoryPitchModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const openButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const firstFieldRef = useRef(null);
  const summaryRef = useRef(null);
  const wasOpenRef = useRef(false);

  const errorEntries = useMemo(() => Object.entries(errors), [errors]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setErrors({});
        setValues(initialValues);
        setIsOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    requestAnimationFrame(() => firstFieldRef.current?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && wasOpenRef.current) {
      openButtonRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const closeModal = () => {
    setErrors({});
    setValues(initialValues);
    setSubmitted(false);
    setIsOpen(false);
  };

  const onTrapTab = (event) => {
    if (event.key !== "Tab" || !dialogRef.current) {
      return;
    }

    const focusables = dialogRef.current.querySelectorAll(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
    );

    if (!focusables.length) {
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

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

  return (
    <>
      <button type="button" className="button-link secondary" ref={openButtonRef} onClick={() => setIsOpen(true)}>
        Pitch a storm story
      </button>

      {isOpen ? (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && closeModal()}
        >
          <section
            className="modal-dialog panel card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="storyPitchTitle"
            aria-describedby="storyPitchHelp"
            ref={dialogRef}
            onKeyDown={onTrapTab}
          >
            <header className="modal-head">
              <h3 id="storyPitchTitle">Pitch a storm story</h3>
              <button type="button" className="button-link secondary" onClick={closeModal}>
                Close
              </button>
            </header>

            {submitted ? (
              <div aria-live="polite">
                <p>Pitch received. It was read by our algorithm, appreciated briefly, and vaporized in a precision lightning strike. That&apos;s the process. ⚡</p>
                <p className="hint">No data was stored or transmitted.</p>
                <div className="inline-actions">
                  <button type="button" className="secondary" onClick={closeModal}>Close</button>
                </div>
              </div>
            ) : (
            <>
            <p id="storyPitchHelp" className="hint">
              Share your idea in demo mode. No data is stored.
            </p>

            {errorEntries.length > 0 ? (
              <div className="error-summary" role="alert" tabIndex="-1" ref={summaryRef}>
                <h2>Please fix the following:</h2>
                <ul>
                  {errorEntries.map(([key, message]) => (
                    <li key={key}>
                      <a href={`#modal-${key}`}>{message}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <form noValidate onSubmit={onSubmit} className="stack">
              <div className="field">
                <label htmlFor="modal-firstName">First name</label>
                <input
                  id="modal-firstName"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  value={values.firstName}
                  onChange={(event) => updateValue("firstName", event.target.value)}
                  aria-invalid={errors.firstName ? "true" : undefined}
                  aria-describedby={errors.firstName ? "modal-firstName-error" : undefined}
                  ref={firstFieldRef}
                />
                {errors.firstName ? (
                  <p id="modal-firstName-error" className="error">
                    {errors.firstName}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="modal-email">Email</label>
                <input
                  id="modal-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(event) => updateValue("email", event.target.value)}
                  aria-invalid={errors.email ? "true" : undefined}
                  aria-describedby={errors.email ? "modal-email-error" : undefined}
                />
                {errors.email ? (
                  <p id="modal-email-error" className="error">
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="modal-topic">Topic</label>
                <select
                  id="modal-topic"
                  name="topic"
                  value={values.topic}
                  onChange={(event) => updateValue("topic", event.target.value)}
                  aria-invalid={errors.topic ? "true" : undefined}
                  aria-describedby={errors.topic ? "modal-topic-error" : undefined}
                >
                  {topicOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {errors.topic ? (
                  <p id="modal-topic-error" className="error">
                    {errors.topic}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="modal-message">Message</label>
                <textarea
                  id="modal-message"
                  name="message"
                  minLength={20}
                  value={values.message}
                  onChange={(event) => updateValue("message", event.target.value)}
                  aria-invalid={errors.message ? "true" : undefined}
                  aria-describedby={errors.message ? "modal-message-help modal-message-error" : "modal-message-help"}
                />
                <p id="modal-message-help" className="hint">
                  Minimum 20 characters.
                </p>
                {errors.message ? (
                  <p id="modal-message-error" className="error">
                    {errors.message}
                  </p>
                ) : null}
              </div>

              <div className="inline-actions">
                <button type="submit" className="primary">
                  Submit pitch
                </button>
                <button type="button" className="secondary" onClick={closeModal}>
                  Cancel
                </button>
              </div>
            </form>
            </>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
