"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newsletter } from "@/data/site";

type Status = "idle" | "submitting" | "success";

const ERROR_TEXT = "Вкажіть правильну адресу";
const SUBMITTING_LABEL = "Надсилаємо";
const SUCCESS_TEXT = "Дякуємо. Ви підписані на новини.";
const SIMULATED_DELAY_MS = 900;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The address is checked and then dropped: nothing is stored or sent.
export function Newsletter() {
  const inputId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status !== "submitting") return;
    const timer = setTimeout(() => setStatus("success"), SIMULATED_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    if (!EMAIL_PATTERN.test(email.trim())) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setStatus("submitting");
  }

  const submitting = status === "submitting";

  return (
    <section
      id="newsletter"
      className="border-y border-line bg-surface py-16 lg:py-20"
    >
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-8 px-6 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <h2 className="font-display text-3xl leading-[1.05] tracking-[-0.03em] text-balance md:text-4xl">
          {newsletter.heading}
        </h2>
        <div className="flex min-h-[7rem] flex-col justify-center">
          {status === "success" ? null : (
            <form noValidate onSubmit={onSubmit}>
              <Label htmlFor={inputId} className="mb-3">
                {newsletter.label}
              </Label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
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
                  className="h-12 flex-1 px-4 aria-invalid:text-accent"
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="sm:min-w-40"
                >
                  {submitting ? SUBMITTING_LABEL : newsletter.button}
                </Button>
              </div>
              <p id={errorId} className="mt-3 min-h-5 text-sm text-accent">
                {invalid ? ERROR_TEXT : null}
              </p>
            </form>
          )}
          <p role="status" className="text-lg font-medium">
            {status === "success" ? SUCCESS_TEXT : null}
          </p>
        </div>
      </div>
    </section>
  );
}
