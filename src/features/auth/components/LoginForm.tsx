"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Field, IconButton, Input } from "@/components/ui/controls";
import { login } from "../actions";
import styles from "./login.module.css";

export function LoginForm({ onProgress }: { onProgress: (step: number) => void }) {
  const [state, formAction, pending] = useActionState(login, null);
  const [visible, setVisible] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (pending) {
      onProgress(3);
      return;
    }
    // Setelah gagal, React mengosongkan password; perahu mundur ke langkah yang sesuai isi form.
    const form = formRef.current;
    if (form) onProgress(filled(form));
    if (state?.error && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      form?.animate(
        [0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 420, easing: "ease-out" },
      );
    }
  }, [pending, state, onProgress]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className={styles.card}
      onInput={(event) => onProgress(filled(event.currentTarget))}
    >
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden="true">S</span>
        <div>
          <div className={styles.brandName}>SAMAQU</div>
          <div className="sub">Produksi</div>
        </div>
      </div>
      <h1 className={styles.title}>Masuk ke dashboard produksi</h1>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state?.email}
          required
        />
      </Field>
      <Field label="Password" htmlFor="password" error={state?.error}>
        <div className={styles.password}>
          <Input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <IconButton
            icon="eye"
            label={visible ? "Sembunyikan password" : "Tampilkan password"}
            aria-pressed={visible}
            className={styles.reveal}
            onClick={() => setVisible((value) => !value)}
          />
        </div>
      </Field>
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk"}
      </Button>
      <p className={styles.help}>Lupa password? Minta admin untuk reset.</p>
    </form>
  );
}

function filled(form: HTMLFormElement): number {
  const email = form.elements.namedItem("email") as HTMLInputElement;
  const password = form.elements.namedItem("password") as HTMLInputElement;
  return Number(email.value !== "" && email.validity.valid) + Number(password.value !== "");
}
