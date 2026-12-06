"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newsletter } from "@/data/site";
import { Reveal } from "@/components/site/reveal";
import { isValidEmail } from "./email";

type Status = "idle" | "submitting" | "success";

const ERROR_TEXT = "Вкажіть правильну адресу";
const SUBMITTING_LABEL = "Надсилаємо";
const SUCCESS_TEXT = "Дякуємо. Ви підписані на новини.";
const SIMULATED_DELAY_MS = 900;

// The address is checked and then dropped: nothing is stored or sent.
export function Newsletter() {
  const inputId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);

  // The form unmounts on success; hand focus to the confirmation.
  useEffect(() => {
    if (status === "success") statusRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (status !== "submitting") return;
    const timer = setTimeout(() => setStatus("success"), SIMULATED_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    if (!isValidEmail(email)) {
      // Render the error first so the field is read out as invalid with its message.
      flushSync(() => setInvalid(true));
      inputRef.current?.focus();
      return;
    }
    setInvalid(false);
    setStatus("submitting");
  }

  const submitting = status === "submitting";
  // The form reserves a 32 px line for the error text, so the bottom padding is 32 px shorter
  // than the top one: the air around the content then looks even.
  return (
    <section id="newsletter" className="mt-10 bg-surface pt-16 pb-8 md:mt-16 md:pt-24 md:pb-16">
      <div className="container-page grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <Reveal as="h2" className="font-display text-3xl leading-[1.05] tracking-[-0.03em] text-balance md:text-4xl">
          {newsletter.heading}
        </Reveal>
        <Reveal delay={50} className="flex min-h-[7rem] flex-col justify-center">
          {status === "success" ? null : (
            <form noValidate onSubmit={onSubmit}>
              <Label htmlFor={inputId} className="mb-3">
                {newsletter.label}
              </Label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  ref={inputRef}
                  id={inputId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  readOnly={submitting}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (invalid) setInvalid(false);
                  }}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? errorId : undefined}
                  className="h-12 flex-1 border-subtle px-4 aria-invalid:border-accent aria-invalid:text-accent"
                />
                <Button
                  type="submit"
                  size="lg"
                  aria-disabled={submitting || undefined}
                  className="aria-disabled:pointer-events-none aria-disabled:opacity-50 sm:min-w-40"
                >
                  {submitting ? SUBMITTING_LABEL : newsletter.button}
                </Button>
              </div>
              <p id={errorId} className="mt-3 min-h-5 text-sm text-accent">
                {invalid ? ERROR_TEXT : null}
              </p>
            </form>
          )}
          <p ref={statusRef} tabIndex={-1} role="status" className="text-lg font-medium">
            {status === "success" ? SUCCESS_TEXT : null}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
